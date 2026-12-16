// Revenue 04, Merchandising: a sports merchandise display in 3D, public/revenue/merch/sports-display.glb: the user's Meshy
// "Low Poly Sports Display" (one mesh, ~10k faces, its own textures: colour 2048 px, normal and roughness/metal 1024 px,
// JPEG; ~1 MB), exported from a background copy of the .blend (never saved by us), in the middle of a row of three: on
// its left the Meshy "Ice Hockey Player" (hockey-player.glb, from ~2M faces and 8K textures down to ~30k faces and
// 2048/1024 px, ~1.5 MB), on its right the Meshy "Urban Runner" (urban-runner.glb, ~28k faces, ~1.3 MB; its head is painted
// black in the model). Each athlete is `figures[i].h` of the display's height (content.js) and tilts a little toward the
// pointer (`TILT`, eased like the eye); no zoom or spin. Hovering an item on the display (a shirt, boots, a ball...) shows a glass
// card like the Ticketing one with its price and garment details, and a soft frame round it: the display is one mesh with its
// items painted on, so the pointer is raycast onto it and its spot on the display's front face (fx across, fy up, 0..1) is matched
// against the items' boxes (`store.items[].box` in content.js). A soft light on each face (`FACE`), a short top fade. The camera
// frames the row from the front (`FIT`, from its bounding box); the pointer moves the eye a little
// (parallax), a slow sway when it is away. Unlike the other revenue scenes it keeps its real colours (not the blue duotone),
// lit with ambient lights: warm key and sky, a cool fill, Ngage Blue rim lights from behind, a soft light over the display. Drawn offscreen by the shared
// renderer and composited into its host's rectangle, faded with its scene. No WebGL: nothing (the copy alone).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { theme } from '../ui/theme.js';

const FOV = 28;                      // vertical field of view (degrees)
const FIT = 1.12;                    // margin round the display when framing it (1 = edge to edge)
const EYE_H = 0.56;                  // the eye's height, share of the display's height (a little above its middle)
const GAP = 0.14;                    // space between the display and each athlete (share of the display's width)
const TILT = [0.28, 0.06];           // the athletes' turn toward the pointer: yaw, lean (radians at the host's edge)
const FACE = 0.55;                   // the light on each athlete's face (from the camera's side, above)
const PAR = [0.45, 0.16];            // parallax: how far the eye moves with the pointer (scene units; the display is ~1.9 wide)
const EASE = 1.8;                    // how quickly the eye follows
const DRIFT = 0.45;                  // slow sway while the pointer is away (share of PAR)
const RADIUS = 0.3, LINGER = 1.1;    // the reveal: brush radius (share of the host height), seconds it lingers
const RIM = 0.12;                    // faint light blue glow in the reveal's soft edge
const SAT = 1.12;                    // saturation of the colours (the store keeps its own colours, a touch richer)
const OPACITY = 0.85;                // the whole scene over the page

const quad = (frag, uniforms) => {
  const m = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
  return { m, scene };
};

const MASK_FRAG = `uniform sampler2D tPrev; uniform vec2 uA, uB; uniform float uR, uDecay, uOn, uAspect; varying vec2 vUv;
  void main() {
    float prev = texture2D(tPrev, vUv).r * uDecay;
    vec2 p = vUv * vec2(uAspect, 1.0), a = uA * vec2(uAspect, 1.0), b = uB * vec2(uAspect, 1.0);
    vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float d = length(p - a - ab * t);
    gl_FragColor = vec4(max(prev, exp(-d * d / (uR * uR) * 4.0) * uOn), 0.0, 0.0, 1.0);
  }`;

const VIEW_FRAG = `uniform sampler2D tColor, tMask;
  uniform float uOpacity, uLight, uRim, uSat;
  uniform vec3 uNavy, uBlue, uWhite, uPale, uInk, uRimC;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tColor, vUv);
    vec3 real = c.rgb / max(c.a, 1e-4);
    float l = clamp(dot(real, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
    vec3 col = mix(vec3(l), real, uSat);   // the real colours, a touch richer
    float k = 1.0;
    // long soft fades on every side and an oval, so it melts into the page
    float v = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x) * smoothstep(1.0, 0.86, vUv.y) * smoothstep(0.0, 0.3, vUv.y);
    v *= smoothstep(1.05, 0.45, length((vUv - vec2(0.5, 0.5)) * vec2(1.7, 2.0)));
    float a = c.a * v * uOpacity * mix(0.75, 1.0, k);
    gl_FragColor = vec4(col * a, a);
    #include <colorspace_fragment>
  }`;

// the FanNgage "N" mark and wordmark on a figure's chest (the mannequin's black vest): a canvas picture (the mark in
// Ngage Blue over the white wordmark) on a small plane laid on the torso. Raycast from in front at chest height to find
// the surface (its centre across the chest, its normal), so it follows the model's own shape; it is a child of the figure,
// so it tilts with it.
const CHEST = 0.7, DECAL_W = 0.5;      // chest height (share of the figure's height), decal width (share of the torso's)
const pic = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
async function jerseyDecal(grp) {
  const [mark, word] = await Promise.all([pic('/brand/fanngage-mark.svg'), pic('/brand/fanngage-logo-white.svg')]);
  const W = 512, H = 400, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const mw = 330, mh = mw * 60 / 108; g.drawImage(mark, (W - mw) / 2, 20, mw, mh);
  const ww = 440, wh = ww * 28 / 309; g.drawImage(word, (W - ww) / 2, 20 + mh + 38, ww, wh);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  grp.updateWorldMatrix(true, true);   // the parents too: the figure has just been placed in the row
  const box = new THREE.Box3().setFromObject(grp), top = box.max.y - box.min.y;
  const y = box.min.y + top * CHEST, near = box.max.z + 1;
  const ray = new THREE.Raycaster(), meshes = [];
  grp.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // rays across the chest at that height; keep the torso (the hits near the middle depth), not an arm swung forward
  const cx = (box.min.x + box.max.x) / 2, half = (box.max.x - box.min.x) / 2, all = [];
  for (let i = -24; i <= 24; i++) {
    ray.set(new THREE.Vector3(cx + (half * i) / 24, y, near), new THREE.Vector3(0, 0, -1));
    const h = ray.intersectObjects(meshes, false)[0];
    if (h) all.push(h);
  }
  if (all.length < 4) return;
  const zs = all.map((h) => h.point.z).sort((u, v) => u - v), zm = zs[zs.length >> 1];
  const torso = all.filter((h) => Math.abs(h.point.z - zm) < top * 0.06);
  const lo = Math.min(...torso.map((h) => h.point.x)), hi = Math.max(...torso.map((h) => h.point.x));
  const n = new THREE.Vector3();
  for (const h of torso) if (h.face) n.add(h.face.normal.clone().transformDirection(h.object.matrixWorld));
  const mid = (lo + hi) / 2;
  const hit = torso.reduce((m, h) => (Math.abs(h.point.x - mid) < Math.abs(m.point.x - mid) ? h : m));
  const k = grp.getWorldScale(new THREE.Vector3()).x;           // the figure's scale: the plane is its child, so it is sized in its own units
  const w = ((hi - lo) * DECAL_W) / k, h = w * H / W;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.7, metalness: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4,
  }));
  n.normalize(); if (n.lengthSq() < 0.5 || n.z < 0.2) n.set(0, 0, 1);   // facing the viewer (a flipped or sideways normal falls back to straight on)
  plane.position.copy(hit.point).addScaledVector(n, top * 0.012);
  plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  plane.renderOrder = 2;
  grp.worldToLocal(plane.position);
  plane.quaternion.premultiply(grp.getWorldQuaternion(new THREE.Quaternion()).invert());
  grp.add(plane);
}

export function createMerchStore(stage, { reduced, store }) {
  const host = document.querySelector('[data-gl="merch"]');
  if (!host || !store) return null;
  const root = host.closest('.merch');
  const scene3 = host.closest('.rscene');
  const { renderer } = stage;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
  // dim ambient light: a faint warm sky and a deep blue ground, a soft warm key from the front right, Ngage Blue rim lights from behind on
  // each side (they edge the shirts and helmets), and a soft white light over the display
  scene.add(new THREE.HemisphereLight(0xffe9d2, 0x1c2540, 0.32));
  const key = new THREE.DirectionalLight(0xffe2c0, 0.8); key.position.set(2, 3, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0x9db8ff, 0.18); fill.position.set(-3, 1.5, 2.5); scene.add(fill);
  const rimL = new THREE.DirectionalLight(0x3d8bff, 0.9); rimL.position.set(-3, 2, -3); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0x5aa2ff, 0.65); rimR.position.set(3, 2, -3); scene.add(rimR);
  const top = new THREE.SpotLight(0xffe6c8, 16, 0, 0.8, 0.9, 1.5); top.position.set(0, 4, 1.2); top.target.position.set(0, 0.4, 0); scene.add(top, top.target);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const target = new THREE.Vector3(), dims = new THREE.Vector3(1.9, 1.08, 0.66);
  const figures = [];                  // the athletes' pivots (they tilt toward the pointer)
  let displayGrp = null, displaySize = null;   // the display, for picking items on it
  const spots = store.items || [];
  const pop = root?.querySelector('.merch__pop'), frame = root?.querySelector('.merch__hit');
  const popName = pop?.querySelector('.tiers__pop-name'), popPrice = pop?.querySelector('.tiers__pop-price'), popFrom = pop?.querySelector('.tiers__pop-from'), popDetail = pop?.querySelector('.merch__detail');
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let lastHit = null, picked = -1;

  let ready = false, loading = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const figs = store.figures || [];
      const [gd, ...gf] = await Promise.all([loader.loadAsync(store.model), ...figs.map((f) => loader.loadAsync(f.model))]);
      // each centred on x/z in its own group, standing on y 0
      const seat = (g) => {
        g.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g.scene), c = box.getCenter(new THREE.Vector3());
        g.scene.position.set(-c.x, -box.min.y, -c.z);
        g.scene.traverse((o) => { if (o.isMesh && o.material.map) o.material.map.anisotropy = 8; });
        const grp = new THREE.Group(); grp.add(g.scene);
        return { grp, size: box.getSize(new THREE.Vector3()) };
      };
      const d = seat(gd);
      displayGrp = d.grp; displaySize = d.size;
      // a row: the display, then the athlete on its right; each athlete `h` of the display's height
      const items = gf.map((g, i) => {
        const r = seat(g), k = (d.size.y * (figs[i].h || 0.9)) / r.size.y;
        const pivot = new THREE.Group(); pivot.add(r.grp); pivot.scale.setScalar(k);
        return { pivot, w: r.size.x * k, h: r.size.y * k, z: r.size.z * k, grp: r.grp, jersey: figs[i].jersey };
      });
      const gap = d.size.x * GAP;
      const row = [{ pivot: d.grp, w: d.size.x, h: d.size.y, z: d.size.z, display: true }, ...items];
      const total = row.reduce((sum, it) => sum + it.w, 0) + gap * (row.length - 1);
      let x = -total / 2;
      for (const it of row) {
        it.pivot.position.x = x + it.w / 2; x += it.w + gap;
        scene.add(it.pivot);
        if (it.display) continue;
        figures.push(it.pivot);
        // a soft warm light on the face, from in front and above
        const face = new THREE.PointLight(0xfff4e6, FACE, d.size.y * 3, 1.5);
        face.position.set(it.pivot.position.x, it.h * 1.05, it.z * 1.6);
        scene.add(face);
      }
      for (const it of row) if (it.jersey) await jerseyDecal(it.grp);
      dims.set(total, Math.max(...row.map((it) => it.h)), Math.max(...row.map((it) => it.z)));
      ready = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('merch store', e);
      host.classList.add('is-failed');
    }
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(host);

  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const rtM = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }));
  const mask = quad(MASK_FRAG, {
    tPrev: { value: null }, uA: { value: new THREE.Vector2(-9, -9) }, uB: { value: new THREE.Vector2(-9, -9) },
    uR: { value: RADIUS }, uDecay: { value: 1 }, uOn: { value: 0 }, uAspect: { value: 1 },
  });
  const view = quad(VIEW_FRAG, {
    tColor: { value: rt.texture }, tMask: { value: rtM[0].texture },
    uOpacity: { value: 0 }, uLight: { value: 0 }, uRim: { value: RIM }, uSat: { value: SAT },
    // the Solutions stadium's duotone (stadium.js)
    uNavy: { value: new THREE.Color(0x030a1f) }, uBlue: { value: new THREE.Color(0x007aff) }, uWhite: { value: new THREE.Color(0xd9edff) },
    uPale: { value: new THREE.Color(0x8cadd9) }, uInk: { value: new THREE.Color(0x0061d9) }, uRimC: { value: new THREE.Color(0x66b3ff) },
  });
  view.m.transparent = true; view.m.premultipliedAlpha = true;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const ptr = { nx: 0, ny: 0, u: -9, v: -9, pu: -9, pv: -9, inside: false, seen: false }, eye = { x: 0, y: 0 };
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    ptr.nx = (x / r.width) * 2 - 1; ptr.ny = (y / r.height) * 2 - 1;
    ptr.u = x / r.width; ptr.v = 1 - y / r.height; ptr.inside = true; ptr.cx = e.clientX; ptr.cy = e.clientY;
    if (!ptr.seen) { ptr.seen = true; root?.classList.add('is-touched'); }
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.inside = false; });

  // ---- items on the display: raycast the pointer onto it, find the item whose box holds the spot
  const spotAt = () => {
    if (!displayGrp || !ptr.inside) return -1;
    camera.updateMatrixWorld(); displayGrp.updateWorldMatrix(true, true);
    ndc.set(ptr.nx, -ptr.ny); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(displayGrp, true)[0];
    if (!h) { lastHit = null; return -1; }
    const p = displayGrp.worldToLocal(h.point.clone());
    lastHit = { fx: p.x / displaySize.x + 0.5, fy: p.y / displaySize.y, z: p.z };
    let best = -1, area = 1e9;
    spots.forEach((s, i) => { const [x0, y0, x1, y1] = s.box; if (lastHit.fx >= x0 && lastHit.fx <= x1 && lastHit.fy >= y0 && lastHit.fy <= y1 && (x1 - x0) * (y1 - y0) < area) { best = i; area = (x1 - x0) * (y1 - y0); } });
    return best;
  };
  // a point on the display's front (fx, fy) in css px inside the host
  const screenOf = (fx, fy, z) => {
    const v = displayGrp.localToWorld(new THREE.Vector3((fx - 0.5) * displaySize.x, fy * displaySize.y, z)).project(camera);
    return { x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height };
  };
  const showSpot = (i) => {
    if (i === picked) return;
    picked = i;
    host.style.cursor = i >= 0 ? 'pointer' : '';
    if (!pop) return;
    if (i < 0) { pop.classList.remove('is-on'); frame?.classList.remove('is-on'); return; }
    const s = spots[i];
    popName.textContent = s.name; popPrice.textContent = s.price; popFrom.textContent = s.kind;
    popDetail.textContent = s.detail;
    pop.classList.add('is-on'); frame?.classList.add('is-on');
    pop.classList.remove('is-shine'); void pop.offsetWidth; pop.classList.add('is-shine');   // the glass shine each time
  };
  if (import.meta.env.DEV) {
    // calibration helpers: window.__merchGrid(true) draws a 0..1 grid on the display's front; __merchFrac(x, y) the spot under a screen point
    window.__merchFrac = () => lastHit;
    window.__merchAt = (cx, cy) => {   // the spot on the display under a point (css px inside the host), with the camera as it is
      camera.updateMatrixWorld(); displayGrp.updateWorldMatrix(true, true);
      ndc.set((cx / rect.width) * 2 - 1, -((cy / rect.height) * 2 - 1)); ray.setFromCamera(ndc, camera);
      const h = ray.intersectObject(displayGrp, true)[0]; if (!h) return null;
      const q = displayGrp.worldToLocal(h.point.clone()); return [+(q.x / displaySize.x + 0.5).toFixed(3), +(q.y / displaySize.y).toFixed(3)];
    };
    window.__merchGrid = (on) => {
      document.querySelectorAll('.merch__dbg').forEach((n) => n.remove());
      if (!on || !displayGrp) return;
      for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) {
        const s = screenOf(a / 10, b / 10, lastHit ? lastHit.z : 0), n = document.createElement('i');
        n.className = 'merch__dbg'; n.textContent = (a / 10).toFixed(1) + ',' + (b / 10).toFixed(1);
        n.style.cssText = 'position:absolute;left:' + s.x + 'px;top:' + (host.getBoundingClientRect().top - root.getBoundingClientRect().top + s.y) + 'px;font:9px monospace;color:#ff0;pointer-events:none;z-index:9;transform:translate(-50%,-50%)';
        root.appendChild(n);
      }
    };
  }

  let rect = null, visible = false, fade = 0, t = 0;
  return {
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = ready && rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (!visible) return;
      t += dt;
      fade += (1 - fade) * Math.min(1, dt * 3);
      const u = view.m.uniforms;
      u.uOpacity.value = op * fade * OPACITY;
      u.uLight.value = theme.light;
      // the eye: toward the pointer, or a slow sway when it is away
      const tx = ptr.inside ? ptr.nx : (reduced ? 0 : Math.sin(t * 0.21) * DRIFT);
      const ty = ptr.inside ? ptr.ny : (reduced ? 0 : Math.sin(t * 0.13 + 1.3) * DRIFT * 0.6);
      const k = 1 - Math.exp(-dt * (reduced ? 60 : EASE));
      eye.x += (tx - eye.x) * k; eye.y += (ty - eye.y) * k;
      // frame the whole display: far enough back that both its width and its height fit, with a margin
      const ha = rect.width / rect.height;
      const tv = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const d = Math.max((dims.x / 2) / (tv * ha), (dims.y / 2) / tv) * FIT + dims.z / 2;
      camera.aspect = ha; camera.fov = FOV;
      camera.position.set(eye.x * PAR[0], dims.y * EYE_H - eye.y * PAR[1], d);
      camera.lookAt(target.set(0, dims.y * 0.56, 0));
      // the athletes turn a touch toward the pointer (the eased eye, so it never snaps)
      for (const f of figures) f.rotation.set(eye.y * TILT[1], eye.x * TILT[0], 0);
      camera.updateProjectionMatrix();
      // the item under the pointer: its card (above the pointer) and its frame (the item's box on the display)
      showSpot(spotAt());
      if (picked >= 0 && pop) {
        const rr = root.getBoundingClientRect(), offY = rect.top - rr.top, offX = rect.left - rr.left;
        pop.style.setProperty('--rx', ptr.nx.toFixed(3)); pop.style.setProperty('--ry', ptr.ny.toFixed(3));
        if (lastHit) {
          const [x0, y0, x1, y1] = spots[picked].box, a = screenOf(x0, y1, lastHit.z), b = screenOf(x1, y0, lastHit.z);
          if (frame) {
            frame.style.left = (offX + a.x).toFixed(1) + 'px'; frame.style.top = (offY + a.y).toFixed(1) + 'px';
            frame.style.width = (b.x - a.x).toFixed(1) + 'px'; frame.style.height = (b.y - a.y).toFixed(1) + 'px';
          }
          // the card sits just above the item's frame, centred on it
          pop.style.transform = `translate(${(offX + (a.x + b.x) / 2).toFixed(1)}px, ${(offY + a.y).toFixed(1)}px) translate(-50%, calc(-100% - 14px))`;
        }
      }
      // the reveal brush
      const mu = mask.m.uniforms;
      mu.uDecay.value = Math.exp(-dt / (LINGER * 0.45));
      mu.uOn.value = ptr.inside ? 1 : 0;
      mu.uA.value.set(ptr.pu < -1 ? ptr.u : ptr.pu, ptr.pv < -1 ? ptr.v : ptr.pv);
      mu.uB.value.set(ptr.u, ptr.v);
      ptr.pu = ptr.u; ptr.pv = ptr.v;
      mu.uAspect.value = ha;
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(2, Math.round(w * size.dpr)), ph = Math.max(2, Math.round(h * size.dpr));
      if (rt.width !== pw || rt.height !== ph) rt.setSize(pw, ph);
      const hw = Math.max(2, Math.round(pw / 2)), hh = Math.max(2, Math.round(ph / 2));
      if (rtM[0].width !== hw || rtM[0].height !== hh) rtM.forEach((tt) => tt.setSize(hw, hh));
      r.setClearColor(0x000000, 0);
      r.setRenderTarget(rt); r.clear(); r.render(scene, camera);
      mask.m.uniforms.tPrev.value = rtM[0].texture;
      r.setRenderTarget(rtM[1]); r.render(mask.scene, ortho);
      rtM.reverse();
      view.m.uniforms.tMask.value = rtM[0].texture;
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(view.scene, ortho);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
