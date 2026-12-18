// Revenue 03, Sponsorships: the stadium from the Solutions section (loadStadiumModel, its own copy), seen from the pitch
// at eye height, looking along the west touchline: the pitchside LED boards stand at the edge of the grass and run off
// into the distance, the stand rising behind them. The boards carry the sponsors' banners (public/revenue/sponsorship/
// board-*.jpg, cropped from the client's sheet; REVENUE.items[2] in content.js) side by side on one strip that scrolls
// along them on a loop. Everything is drawn in a blue duotone; the pointer reveals the real colours where it passes (a
// trailing mask, like the Loyalty fans). A depth of field from the depth buffer: sharp at the board in front of the
// camera, softer nearer and further (two blurred copies mixed by circle of confusion). Clicking a board sends green
// plus signs up from it (DOM, asked for by the client). Drawn by the shared renderer into its host's rectangle
// (offscreen, composited), faded with the revenue scene it sits in. No WebGL: the banners as a plain row (page.js).
import * as THREE from 'three';
import { loadStadiumModel } from './stadium.js';
import { theme } from '../ui/theme.js';

const BOARD_X = -0.994;                  // the west board's face (stadium units, 1 = about 37.6 m; boards y -0.105..-0.079, grass -0.112)
const BOARD_Y0 = -0.105, BOARD_Y1 = -0.0786;
const UV_ASPECT = 33.6;                  // one repeat of the boards' UVs is 33.6 x 1 (the ring is 11 repeats round, 1 m high)
const EYE = 0.063;                       // camera height above the boards' foot (about 1.7 m above the grass)
const CAM = [0.2, 0.3];                   // camera: distance out from the board, and along it (+z)
const CAM_NARROW = [0.24, 0.24];
const LOOK_Z = 0.02, LOOK_UP = 0.026;    // it looks at the board this far along, this high above its top (board low in frame)
const FOV = 34, FOV_NARROW = 44;
const SPEED = 3.2;                       // seconds per banner as they pass
const APERTURE = 0.55;                   // depth of field strength (circle of confusion per relative distance from focus)
const BLUR = 0.9;                        // blur step of the half-size copy (texels); the quarter-size copy uses the same
const RADIUS = 0.3, LINGER = 1.1;        // the reveal: brush radius (share of the host height, soft gaussian edge), seconds it lingers
const RIM = 0.12;                        // faint light blue glow in the reveal's soft edge
const SAT = 0.45;                        // the boards' colour saturation (1 = as the banners); everything else is blue
const OPACITY = 0.55;                    // the whole scene over the page (the reveal stays at this too)
const AWAY = 0.4;                        // opacity of the pitch and stand against the boards (drawn like Solutions' stadium)
const FAN_FWD = 0.009;                   // the stand fans stand this far in front of their seat (about 0.35 m)
const PAR = 0.035;                       // the pointer's turn (radians)
const SEATS = 0.35;                      // the empty seats (the fans removed): light grey, glowing this much so the rows read
const PLUS = 7;                          // dollar signs per click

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

const BLUR_FRAG = `uniform sampler2D tSrc; uniform vec2 uStep; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tSrc, vUv) * 0.2270270270;
    c += (texture2D(tSrc, vUv + uStep * 1.3846153846) + texture2D(tSrc, vUv - uStep * 1.3846153846)) * 0.3162162162;
    c += (texture2D(tSrc, vUv + uStep * 3.2307692308) + texture2D(tSrc, vUv - uStep * 3.2307692308)) * 0.0702702703;
    gl_FragColor = c;
  }`;

// the reveal mask: last frame's, faded, plus a soft brush along the pointer's path this frame
const MASK_FRAG = `uniform sampler2D tPrev; uniform vec2 uA, uB; uniform float uR, uDecay, uOn, uAspect; varying vec2 vUv;
  void main() {
    float prev = texture2D(tPrev, vUv).r * uDecay;
    vec2 p = vUv * vec2(uAspect, 1.0), a = uA * vec2(uAspect, 1.0), b = uB * vec2(uAspect, 1.0);
    vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    float d = length(p - a - ab * t);
    float s = exp(-d * d / (uR * uR) * 4.0) * uOn; // gaussian: full in the middle, fading out naturally to the edge
    gl_FragColor = vec4(max(prev, s), 0.0, 0.0, 1.0);
  }`;

const VIEW_FRAG = `#include <packing>
  uniform sampler2D tSharp, tDepth, tHalf, tQuarter, tMask, tBoard;
  uniform float uNear, uFar, uFocus, uAperture, uOpacity, uLight, uRim, uSat, uAway;
  uniform vec3 uRimC, uSolNavy, uSolBlue, uSolWhite, uSolPale, uSolInk;
  varying vec2 vUv;
  void main() {
    // depth of field: how far this pixel is from the focus distance, relative to its own distance
    float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, uNear, uFar);
    float coc = clamp(abs(z - uFocus) / max(z, 1e-4) * uAperture, 0.0, 1.0);
    vec4 c = texture2D(tSharp, vUv);
    c = mix(c, texture2D(tHalf, vUv), smoothstep(0.08, 0.5, coc));
    c = mix(c, texture2D(tQuarter, vUv), smoothstep(0.5, 1.0, coc));
    vec3 real = c.rgb / max(c.a, 1e-3);
    float l = clamp(dot(real, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
    // everything but the boards: the Solutions stadium's blue duotone (stadium.js)
    float ls = pow(clamp(l * 1.25, 0.0, 1.0), 0.9);
    vec3 sol = mix(ls < 0.5 ? mix(uSolNavy, uSolBlue, ls * 2.0) : mix(uSolBlue, uSolWhite, ls * 2.0 - 1.0), mix(uSolPale, uSolInk, ls), uLight);
    // the boards (their own mask pass) keep their colours, less saturated
    float board = texture2D(tBoard, vUv).r;
    vec3 duo = mix(sol, mix(vec3(l), real, uSat), board);
    float m = texture2D(tMask, vUv).r;
    float k = smoothstep(0.0, 0.85, m);
    vec3 col = mix(duo, real, k) + uRimC * (k * (1.0 - k) * 4.0 * uRim);
    // the edges fade into the page: long soft fades on every side and an oval, so only the middle is at full strength
    float v = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x) * smoothstep(1.0, 0.35, vUv.y) * smoothstep(0.0, 0.42, vUv.y);
    v *= smoothstep(0.95, 0.35, length((vUv - vec2(0.5, 0.45)) * vec2(1.8, 2.1)));
    v *= mix(uAway, 1.0, max(board, k)); // the pitch and stand fainter than the boards (the reveal shows them in full)
    gl_FragColor = vec4(col * c.a, c.a) * v * uOpacity;
    #include <colorspace_fragment>
  }`;

// the banners side by side on one canvas (as wide as the GPU allows, up to 8192)
async function bannerStrip(urls, maxSize) {
  const imgs = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }));
  const W = Math.min(8192, maxSize);
  const bw = Math.floor(W / imgs.length);
  const aspect = imgs[0].naturalWidth / imgs[0].naturalHeight;
  const H = Math.round(bw / aspect);
  const c = document.createElement('canvas'); c.width = bw * imgs.length; c.height = H;
  const x = c.getContext('2d');
  imgs.forEach((im, i) => x.drawImage(im, i * bw, 0, bw, H));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false; // as the glTF board texture it replaces
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(UV_ASPECT / aspect / imgs.length, 1); // one repeat of the board's UVs holds UV_ASPECT / aspect banners
  return t;
}

// each fan's clothes turned to its own hue (aHue per instance); skin tones and greys are left alone
const HUE_VERT = ['attribute float aHue;\nvarying float vHue;\nvoid main() {', 'vHue = aHue;\n#include <begin_vertex>'];
const HUE_FRAG = `varying float vHue;
  vec3 fanHsv(vec3 c) {
    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
    float d = q.x - min(q.w, q.y);
    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
  }
  vec3 fanRgb(vec3 c) {
    vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
    return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
  }`;
function hueShift(material) {
  const m = material.clone();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', HUE_VERT[0]).replace('#include <begin_vertex>', HUE_VERT[1]);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${HUE_FRAG}\nvoid main() {`).replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 hsv = fanHsv(diffuseColor.rgb);
        float skin = step(0.015, hsv.x) * step(hsv.x, 0.12) * step(hsv.y, 0.62);
        float w = smoothstep(0.2, 0.42, hsv.y) * (1.0 - skin);
        hsv.x = 0.07 + fract(hsv.x + vHue) * 0.76; // orange round to violet: no reds or pinks (the palette rule)
        diffuseColor.rgb = mix(diffuseColor.rgb, fanRgb(hsv), w);
      }`);
  };
  m.customProgramCacheKey = () => 'fanHue';
  return m;
}

// the fans in the stand: the Loyalty fans (public/revenue/sponsorship/stand-fans.glb, built in Blender at three levels of
// detail: near = full models and 1024 px textures, mid, far) instanced on the seats the camera sees (stand-fans.bin: x, y,
// z, yaw, scale, variant, lod per fan; names in stand-fans.json, meshes named <lod>_<variant>). Each fan gets its own
// clothing hue so the repeated models read as different people
// seats: the new stadium's seat positions (in the stadium group's space): each fan is moved onto the nearest free one, as
// they were placed on the old model's rows
async function standFans(seats, floorAt) {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const base = '/revenue/sponsorship/stand-fans';
  const [gltf, meta, bin] = await Promise.all([
    new GLTFLoader().loadAsync(`${base}.glb`),
    fetch(`${base}.json`).then((r) => r.json()),
    fetch(`${base}.bin`).then((r) => r.arrayBuffer()),
  ]);
  const d = new Float32Array(bin), st = meta.stride;
  if (seats?.length) {
    const used = new Uint8Array(seats.length);
    for (let i = 0; i < meta.count; i++) {
      const k = i * st, x = d[k], y = d[k + 1], z = d[k + 2];
      let best = -1, bd = Infinity;
      for (let j = 0; j < seats.length; j++) {
        if (used[j]) continue;
        const sp = seats[j], dd = (sp.x - x) ** 2 + (sp.z - z) ** 2 + 0.5 * (sp.y - y) ** 2;
        if (dd < bd) { bd = dd; best = j; }
      }
      if (best < 0) continue;
      used[best] = 1;
      // standing on the tread just in front of the chair (towards the pitch, +x in the west stand), on its real floor
      const fx = seats[best].x + FAN_FWD, fz = seats[best].z;
      d[k] = fx; d[k + 2] = fz; d[k + 1] = floorAt?.(fx, seats[best].y, fz) ?? seats[best].y;
    }
  }
  const group = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const lods = meta.lods || ['near'];
  const mats = new Map();
  lods.forEach((lod, li) => meta.variants.forEach((variant, vi) => {
    const name = meta.lods ? `${lod}_${variant}` : variant;
    let mesh = null;
    gltf.scene.traverse((o) => { if (!mesh && o.isMesh && (o.name === name || o.parent?.name === name)) mesh = o; });
    if (!mesh) return;
    const idx = [];
    for (let i = 0; i < meta.count; i++) {
      if (Math.round(d[i * st + 5]) === vi && (st < 7 || Math.round(d[i * st + 6]) === li)) idx.push(i);
    }
    if (!idx.length) return;
    if (!mats.has(mesh.material)) mats.set(mesh.material, hueShift(mesh.material));
    const hue = new Float32Array(idx.length);
    idx.forEach((i, j) => { hue[j] = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1; }); // its own colour, fixed
    mesh.geometry.setAttribute('aHue', new THREE.InstancedBufferAttribute(hue, 1));
    const inst = new THREE.InstancedMesh(mesh.geometry, mats.get(mesh.material), idx.length);
    idx.forEach((i, j) => {
      const k = i * st;
      p.set(d[k], d[k + 1], d[k + 2]);
      q.setFromAxisAngle(up, d[k + 3]);
      s.setScalar(d[k + 4]);
      inst.setMatrixAt(j, m.compose(p, q, s));
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }));
  return group;
}

export function createSponsorBoards(stage, { reduced, boards }) {
  const host = document.querySelector('[data-gl="sponsors"]');
  if (!host || !boards?.length) return null;
  const root = host.closest('.spons');
  const scene3 = host.closest('.rscene');
  const { renderer } = stage;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb8d4ff, 0x0a1020, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(2, 6, 3); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 12);
  let strip = null, ready = false, loading = false;
  const boardMeshes = [];
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const [st, tex] = await Promise.all([
        loadStadiumModel(),   // its own audience: the previous hand-placed stand fans (asked for), not the .blend's crowd; no players
        bannerStrip(boards.map((b) => b.src), renderer.capabilities.maxTextureSize),
      ]);
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      // its own board material (the copy shares the others' materials): the banner strip, lit from within
      let led = null;
      st.traverse((o) => {
        if (!o.isMesh || o.name !== 'SM_LED_Boards_Rinkside') return;   // the pitchside LED boards (one ring)
        if (!led) { led = o.material.clone(); led.map = tex; led.emissiveMap = tex; led.emissive?.set(0xffffff); led.emissiveIntensity = 0.7; led.needsUpdate = true; }
        o.material = led;
        o.layers.enable(1);
        boardMeshes.push(o);
      });
      // the audience: the previous stand fans (fan_1..fan_4 and the Spanish fan, only in the part of the west stand this view
      // sees), moved onto the new stadium's seats there
      try {
        st.updateMatrixWorld(true);
        const seats = [], mm = new THREE.Matrix4(), v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(st.matrixWorld).invert();
        st.traverse((o) => {
          if (!o.isInstancedMesh || o.name !== 'Seats_Instanced') return;
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, mm); v.setFromMatrixPosition(mm).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
            if (v.x < 0) seats.push(v.clone());   // the west stands only
          }
        });
        // the floor under a spot: a ray down from a little above it onto the bowl's treads
        const bowl = [], ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), o3 = new THREE.Vector3();
        st.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && /^SM_(Bowl|AisleSteps|Parapet)/.test(o.name)) bowl.push(o); });
        const floorAt = (x, y, z) => {
          ray.set(o3.set(x, y + 0.03, z), dn); ray.far = 0.08;
          const hit = ray.intersectObjects(bowl, false).find((h) => !h.face || h.face.normal.y > -0.5);
          return hit ? hit.point.y : null;
        };
        st.add(await standFans(seats, floorAt));
      } catch (e) { if (import.meta.env.DEV) console.warn('stand fans', e); }
      // the seats lighter (their own copy of the material) so the rows read in the blue
      let seats = null;
      st.traverse((o) => {
        if (!o.isMesh) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        const i = ms.findIndex((mm) => mm?.name === 'M_Seat');
        if (i < 0) return;
        if (!seats) {
          seats = ms[i].clone();
          seats.color?.set(0x9aa6b8);
          seats.emissive?.set(0x9aa6b8).multiplyScalar(SEATS);        }
        if (Array.isArray(o.material)) o.material[i] = seats; else o.material = seats;
      });
      strip = tex;
      scene.add(st);
      ready = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('sponsor boards', e);
      root?.classList.remove('is-live');
    }
  };
  root?.classList.add('is-live'); // the plain row of banners hides while the stadium draws them
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(host);

  const rtSharp = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  rtSharp.depthTexture = new THREE.DepthTexture(2, 2);
  const rtH = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }));
  const rtQ = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }));
  const rtM = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }));
  const blur = quad(BLUR_FRAG, { tSrc: { value: null }, uStep: { value: new THREE.Vector2() } });
  const mask = quad(MASK_FRAG, {
    tPrev: { value: null }, uA: { value: new THREE.Vector2(-9, -9) }, uB: { value: new THREE.Vector2(-9, -9) },
    uR: { value: RADIUS }, uDecay: { value: 1 }, uOn: { value: 0 }, uAspect: { value: 1 },
  });
  const view = quad(VIEW_FRAG, {
    tSharp: { value: rtSharp.texture }, tDepth: { value: rtSharp.depthTexture }, tHalf: { value: rtH[0].texture },
    tQuarter: { value: rtQ[0].texture }, tMask: { value: rtM[0].texture },
    uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 0.4 }, uAperture: { value: APERTURE },
    tBoard: { value: null },
    uOpacity: { value: 0 }, uLight: { value: 0 }, uRim: { value: RIM }, uSat: { value: SAT }, uAway: { value: AWAY },
    // the Solutions stadium's duotone (stadium.js)
    uSolNavy: { value: new THREE.Color(0x030a1f) }, uSolBlue: { value: new THREE.Color(0x007aff) }, uSolWhite: { value: new THREE.Color(0xd9edff) },
    uSolPale: { value: new THREE.Color(0x8cadd9) }, uSolInk: { value: new THREE.Color(0x0061d9) },
    uRimC: { value: new THREE.Color(0x66b3ff) },
  });
  // the boards' mask: the board meshes alone (layer 1), white, at half size
  const rtB = new THREE.WebGLRenderTarget(2, 2);
  view.m.uniforms.tBoard.value = rtB.texture;
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  view.m.transparent = true; view.m.premultipliedAlpha = true;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // pointer: the reveal brush, the turn, and clicks on the boards
  const ptr = { nx: 0, ny: 0, u: -9, v: -9, pu: -9, pv: -9, inside: false, seen: false }, par = { x: 0, y: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const toLocal = (e) => {
    const r = host.getBoundingClientRect();
    return { r, x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onBoard = (x, y, r) => {
    if (!ready) return false;
    ndc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(boardMeshes, false).length > 0;
  };
  host.addEventListener('pointermove', (e) => {
    const { r, x, y } = toLocal(e);
    ptr.nx = (x / r.width) * 2 - 1; ptr.ny = (y / r.height) * 2 - 1;
    ptr.u = x / r.width; ptr.v = 1 - y / r.height; ptr.inside = true;
    if (!ptr.seen) { ptr.seen = true; root?.classList.add('is-touched'); }
    host.style.cursor = e.pointerType === 'mouse' && onBoard(x, y, r) ? 'pointer' : '';
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.nx = ptr.ny = 0; ptr.inside = false; host.style.cursor = ''; });
  host.addEventListener('pointerdown', (e) => {
    const { r, x, y } = toLocal(e);
    ptr.u = x / r.width; ptr.v = 1 - y / r.height; ptr.pu = ptr.u; ptr.pv = ptr.v; ptr.inside = true;
    if (!onBoard(x, y, r)) return;
    // green plus signs rise from the click
    for (let i = 0; i < (reduced ? 1 : PLUS); i++) {
      const s = document.createElement('span');
      s.className = 'spons__plus';
      s.textContent = '$';
      s.style.left = `${x + (Math.random() - 0.5) * 50}px`;
      s.style.top = `${y + (Math.random() - 0.5) * 16}px`;
      s.style.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
      s.style.setProperty('--rise', `${90 + Math.random() * 110}px`);
      s.style.setProperty('--s', (0.7 + Math.random() * 0.8).toFixed(2));
      s.style.animationDelay = `${i * 60}ms`;
      s.addEventListener('animationend', () => s.remove());
      host.appendChild(s);
    }
  });

  let rect = null, visible = false, fade = 0;
  const target = new THREE.Vector3();
  return {
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = ready && rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (!visible) return;
      fade += (1 - fade) * Math.min(1, dt * 3);
      view.m.uniforms.uOpacity.value = op * fade * OPACITY;
      view.m.uniforms.uLight.value = theme.light;
      // the banners pass along the boards
      if (!reduced) strip.offset.x = (strip.offset.x + dt / (SPEED * boards.length)) % 1;
      // the reveal brush: from last frame's pointer to this one's
      const mu = mask.m.uniforms;
      mu.uDecay.value = Math.exp(-dt / (LINGER * 0.45));
      mu.uOn.value = ptr.inside ? 1 : 0;
      mu.uA.value.set(ptr.pu < -1 ? ptr.u : ptr.pu, ptr.pv < -1 ? ptr.v : ptr.pv);
      mu.uB.value.set(ptr.u, ptr.v);
      ptr.pu = ptr.u; ptr.pv = ptr.v;
      mu.uAspect.value = rect.width / rect.height;
      // the pointer turns the view a touch (smoothly)
      const k = 1 - Math.exp(-dt * (reduced ? 60 : 1.6));
      par.x += (ptr.nx - par.x) * k; par.y += (ptr.ny - par.y) * k;
      // camera: on the grass at eye height, out from the board and along it, looking back along the board line
      const narrow = rect.width < 600;
      const [cx, cz] = narrow ? CAM_NARROW : CAM;
      camera.fov = narrow ? FOV_NARROW : FOV;
      camera.aspect = rect.width / rect.height;
      camera.position.set(BOARD_X + cx, BOARD_Y0 + EYE, cz);
      target.set(BOARD_X, BOARD_Y1 + LOOK_UP, LOOK_Z);
      camera.lookAt(target);
      camera.rotateY(-par.x * PAR);
      camera.rotateX(-par.y * PAR * 0.5);
      camera.updateProjectionMatrix();
      // focus on the board straight ahead (where the view meets it)
      view.m.uniforms.uFocus.value = camera.position.distanceTo(target);
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(1, Math.round(w * size.dpr)), ph = Math.max(1, Math.round(h * size.dpr));
      if (rtSharp.width !== pw || rtSharp.height !== ph) rtSharp.setSize(pw, ph);
      const hw = Math.max(2, Math.round(pw / 2)), hh = Math.max(2, Math.round(ph / 2));
      const qw = Math.max(2, Math.round(pw / 4)), qh = Math.max(2, Math.round(ph / 4));
      if (rtH[0].width !== hw || rtH[0].height !== hh) { rtH.forEach((t) => t.setSize(hw, hh)); rtM.forEach((t) => t.setSize(hw, hh)); }
      if (rtQ[0].width !== qw || rtQ[0].height !== qh) rtQ.forEach((t) => t.setSize(qw, qh));
      r.setClearColor(0x000000, 0);
      r.setRenderTarget(rtSharp); r.clear(); r.render(scene, camera);
      // the boards' mask: only layer 1 (the boards), plain white
      if (rtB.width !== hw || rtB.height !== hh) rtB.setSize(hw, hh);
      camera.layers.set(1); scene.overrideMaterial = white;
      r.setRenderTarget(rtB); r.clear(); r.render(scene, camera);
      camera.layers.set(0); scene.overrideMaterial = null;
      // two blurred copies: half size, then quarter size from that
      const b = blur.m.uniforms;
      const pass = (src, dst, sx, sy) => { b.tSrc.value = src.texture; b.uStep.value.set(sx, sy); r.setRenderTarget(dst); r.render(blur.scene, ortho); };
      pass(rtSharp, rtH[1], BLUR / pw, 0); pass(rtH[1], rtH[0], 0, BLUR / hh);
      pass(rtH[0], rtQ[1], BLUR * 2 / hw, 0); pass(rtQ[1], rtQ[0], 0, BLUR * 2 / qh);
      pass(rtQ[0], rtQ[1], BLUR * 2 / qw, 0); pass(rtQ[1], rtQ[0], 0, BLUR * 2 / qh);
      // the reveal mask (ping-pong)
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
