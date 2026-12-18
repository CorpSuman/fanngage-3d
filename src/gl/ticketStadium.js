// Revenue 01, Ticket Booking System: the site's stadium in its ice hockey state (stadiumAsset.js, from Ice_hockey_stadium.blend; its bowls,
// seats, stair lights and railings split into price sections here at load), in the site
// palette. The camera sits up in the bowl and drifts slowly round it, so the stands fill the view; the edges fade into
// the page. Each seat section is a group named after its id (seat_vip_boxes, seat_lower_south, seat_upper_east...); the
// one under the pointer lifts and turns Ngage Blue, the others dim, and the page shows its name and price
// (src/ui/tickets.js). Drawn by the shared renderer into its host's rectangle (offscreen, composited), faded with the
// revenue scene it sits in (that scene's opacity).
import * as THREE from 'three';
import { loadStadium } from './stadiumAsset.js';

const UPPER_Y = 6.8;   // world height between the lower bowl (to ~6.5 m) and the upper one (from ~6.5 m), for seats and railings
const UPPER_SEAT = 10.8; // the upper bowl's seating starts here: below it is its front wall behind the hoardings (sponsor panels, LED fascia), not seats
const C = {
  led: 0x05070b, glass: 0x8fb4e8, goal: 0xc9d0dc,
  ground: 0x07090d, boards: 0x1c2433, ice: 0x13233a, lines: 0x007bff, marks: 0xc9d0dc, structure: 0x141a24,
  seat: 0x3a465c, seatDim: 0x161c26, hot: 0x007bff, chair: 0x4b5a74, rail: 0x2a3446,
};

// the ice: an IIHF rink (60 x 30 m, the model's own size) drawn on a canvas over the ice mesh's 0..1 UVs; dark ice in the
// site palette, blue lines in Ngage Blue, the red lines (centre, goal lines, circles) in light grey (no red in the site)
function rinkTexture() {
  const S = 40, W = 60 * S, H = 30 * S;        // 40 px per metre
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const X = (m) => W / 2 + m * S, Y = (m) => H / 2 + m * S;
  const ice = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.55);
  ice.addColorStop(0, '#1d3354'); ice.addColorStop(1, '#0f1d33');
  g.fillStyle = ice; g.fillRect(0, 0, W, H);
  const BLUE = '#2f8dff', GREY = '#c9d0dc', CREASE = 'rgba(47,141,255,0.35)';
  const line = (x, w, c) => { g.fillStyle = c; g.fillRect(X(x) - (w * S) / 2, 0, w * S, H); };
  const ring = (x, y, r, w, c) => { g.beginPath(); g.arc(X(x), Y(y), r * S, 0, Math.PI * 2); g.lineWidth = w * S; g.strokeStyle = c; g.stroke(); };
  const dot = (x, y, r, c) => { g.beginPath(); g.arc(X(x), Y(y), r * S, 0, Math.PI * 2); g.fillStyle = c; g.fill(); };
  // goal lines 4 m from the ends, blue lines 22.86 m from the ends, the centre line
  line(-26, 0.05 * 2, GREY); line(26, 0.05 * 2, GREY);
  line(-7.14, 0.3, BLUE); line(7.14, 0.3, BLUE);
  line(0, 0.3, GREY);
  // centre circle and spot, the referee's crease on the near boards
  ring(0, 0, 4.5, 0.05 * 2, BLUE); dot(0, 0, 0.15, BLUE);
  g.beginPath(); g.arc(X(0), H, 3 * S, Math.PI, 0); g.lineWidth = 0.1 * S; g.strokeStyle = GREY; g.stroke();
  // end zones: two face-off circles with hash marks and spots, the goal creases
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const cx = sx * 20, cy = sy * 7;
      ring(cx, cy, 4.5, 0.1, GREY); dot(cx, cy, 0.3, GREY);
      g.fillStyle = GREY;
      for (const hx of [-1, 1]) for (const hy of [-1, 1]) g.fillRect(X(cx + hx * 0.9) - 0.05 * S, Y(cy + hy * 4.5) - (hy > 0 ? 0 : 0.6 * S), 0.1 * S, 0.6 * S);
      dot(sx * 5.64, cy, 0.3, GREY);                                    // neutral-zone spots, 1.5 m in from the blue lines
    }
    g.beginPath(); g.moveTo(X(sx * 26), Y(-1.22)); g.arc(X(sx * 26), Y(0), 1.83 * S, sx > 0 ? Math.PI / 2 : -Math.PI / 2, sx > 0 ? -Math.PI / 2 : Math.PI / 2, sx > 0);
    g.closePath(); g.fillStyle = CREASE; g.fill(); g.lineWidth = 0.05 * S; g.strokeStyle = GREY; g.stroke();
    g.fillStyle = '#7a8496'; g.fillRect(X(sx * 26) - (sx > 0 ? 0 : 1.1 * S), Y(-0.915), 1.1 * S, 1.83 * S);  // the goal's footprint
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = false;
  // centre ice: a filled Ngage Blue disc with the FanNgage N in white (the mark's SVG, recoloured), once it loads
  g.beginPath(); g.arc(X(0), Y(0), 2.7 * S, 0, Math.PI * 2); g.fillStyle = '#007bff'; g.fill();
  fetch('/brand/fanngage-mark.svg').then((r) => r.text()).then((svg) => {
    const img = new Image();
    img.onload = () => { const w = 3.6 * S, h = (w * 60) / 108; g.drawImage(img, X(0) - w / 2 - 0.05 * S, Y(0) - h / 2, w, h); tex.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/#007BFF/gi, '#ffffff'));
  }).catch(() => {});
  return tex;
}

export function createTicketStadium(stage, { reduced, colors = {} }) {
  const host = document.querySelector('[data-gl="tiers"]');
  if (!host) return null;
  const scene3 = host.closest('.rscene'); // its opacity fades the stadium with the scene
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 1, 1000);
  scene.add(new THREE.AmbientLight(0x9fb8e0, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 80, 50); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d9bff, 1.8); rim.position.set(-60, 30, -60); scene.add(rim);

  const model = new THREE.Group();
  scene.add(model);
  const tiers = new Map(); // id -> { group, mats, hot, dim, centre, tone }
  const picks = [];        // the meshes the pointer can hit (each section's bowl and aisle pieces)
  let ready = false, loading = false;
  // which price section a point belongs to (three's axes: x along the rink, z across it, north = -z): beyond the rink's
  // sides = north / south, beyond its ends = east / west, split diagonally from the rink corners; the whole lower north
  // tier is the VIP boxes
  const section = (x, z, upper) => {
    const y = -z;
    if (Math.abs(y) - 15 > Math.abs(x) - 30) {
      if (!upper && y > 0) return 'seat_vip_boxes';
      return (upper ? 'seat_upper_' : 'seat_lower_') + (y > 0 ? 'north' : 'south');
    }
    return (upper ? 'seat_upper_' : 'seat_lower_') + (x > 0 ? 'east' : 'west');
  };
  const tierOf = (id) => {
    let t = tiers.get(id);
    if (!t) {
      const group = new THREE.Group(); group.name = id; model.add(group);
      const mat = new THREE.MeshStandardMaterial({ color: C.seat, roughness: 0.85, metalness: 0.05, flatShading: true });
      const seatMat = new THREE.MeshStandardMaterial({ color: C.chair, roughness: 0.7, metalness: 0.05, flatShading: true });
      t = { group, mats: [mat, seatMat], hot: 0, dim: 0, sum: new THREE.Vector3(), n: 0, top: -Infinity, centre: new THREE.Vector3(),
        tone: new THREE.Color(colors[id] || C.hot).multiplyScalar(0.7) };   // tone: its own colour (a little deeper, not glaring), shown when it is hovered
      tiers.set(id, t);
    }
    return t;
  };
  // split a mesh's triangles into its sections (by each triangle's centre, in world space); the pieces share its vertex
  // buffers, each with its own index, and go into their section's group (so they lift and colour with it)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  // upperOf(y): true = upper tier, false = lower, null = not seating (stays put in the still material)
  const split = (o, upperOf, mat, pick, measure, still) => {
    o.updateWorldMatrix(true, false);
    const g = o.geometry, pos = g.attributes.position, idx = g.index, mw = o.matrixWorld;
    const n = idx ? idx.count : pos.count, at = (i) => (idx ? idx.getX(i) : i);
    const out = new Map();
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(pos, at(i)).applyMatrix4(mw); b.fromBufferAttribute(pos, at(i + 1)).applyMatrix4(mw); c.fromBufferAttribute(pos, at(i + 2)).applyMatrix4(mw);
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
      const up = upperOf(cy), id = up === null ? '' : section(cx, cz, up);
      let l = out.get(id); if (!l) out.set(id, (l = []));
      l.push(at(i), at(i + 1), at(i + 2));
      if (measure && id) { const t = tierOf(id); t.sum.x += cx; t.sum.z += cz; t.n++; t.top = Math.max(t.top, a.y, b.y, c.y); }
    }
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); mw.decompose(p, q, sc);
    out.forEach((list, id) => {
      const t = id ? tierOf(id) : null;
      const geo = new THREE.BufferGeometry();
      for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]);
      geo.setIndex(list);
      const m = new THREE.Mesh(geo, t ? mat(t) : still); m.name = id || o.name;
      m.position.copy(p); m.quaternion.copy(q); m.scale.copy(sc);
      if (!t) { model.add(m); return; }
      t.group.add(m);
      if (pick) { m.userData.tier = id; picks.push(m); }
    });
  };
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const gltf = { scene: await loadStadium('hockey') };   // the site's stadium in its ice hockey state (stadiumAsset.js), no fans or players
      gltf.scene.updateMatrixWorld(true);
      const meshes = [];
      gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
      const lit = (color, k) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.8, flatShading: true });
      const steel = new THREE.MeshStandardMaterial({ color: C.rail, roughness: 0.5, metalness: 0.4, flatShading: true });
      const stairs = lit(C.lines, 0.9);
      const wall = new THREE.MeshStandardMaterial({ color: C.structure, roughness: 0.85, metalness: 0.05, flatShading: true });
      for (const o of meshes) {
        const n = o.name;
        // the seating: both bowls and their aisle steps split into the price sections (pickable); the seats, stair lights and
        // railings on them follow their section
        if (/^SM_(Bowl|AisleSteps)_(Lower|Upper)$/.test(n)) { const up = n.endsWith('Upper'); split(o, (y) => (up ? (y < UPPER_SEAT ? null : true) : false), (t) => t.mats[0], true, n.startsWith('SM_Bowl'), wall); o.removeFromParent(); continue; }
        if (/^SM_StairLights_/.test(n)) { const up = n.endsWith('Upper'); split(o, (y) => (up ? (y < UPPER_SEAT ? null : true) : false), () => stairs, false, false, stairs); o.removeFromParent(); continue; }
        if (n === 'SM_Railings') { split(o, (y) => (y > UPPER_SEAT ? true : y < UPPER_Y ? false : null), () => steel, false, false, steel); o.removeFromParent(); continue; }
        if (o.isInstancedMesh) {   // the seats (one instanced chair): an instanced mesh per section
          const by = new Map(), m4 = new THREE.Matrix4();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld);
            a.setFromMatrixPosition(m4);
            const id = section(a.x, a.z, a.y > UPPER_Y);
            let l = by.get(id); if (!l) by.set(id, (l = [])); l.push(m4.clone());
          }
          by.forEach((list, id) => {
            const t = tierOf(id);
            const im = new THREE.InstancedMesh(o.geometry, t.mats[1], list.length);
            list.forEach((m, i) => im.setMatrixAt(i, m));
            t.group.add(im);
          });
          o.removeFromParent(); continue;
        }
        if (n === 'IceHockey_CenterIce_Logo') { o.visible = false; continue; }   // the canvas ice has its own centre mark
        const role = n === 'IceHockey_Rink_Ice' ? 'ice' : n === 'IceHockey_Rink_Boards' ? 'boards' : /Goal/.test(n) ? 'goal'
          : n === 'SM_Glass_Barriers' || n === 'IceHockey_Rink_Glass_Fence' ? 'glass' : n === 'SM_LED_Accent_Blue' || /Emblem/.test(n) ? 'accent'
          : /LED|Sponsor/.test(n) ? 'led' : /Concourse_Mid|Walkway|Floor_Rinkside/.test(n) ? 'ground' : 'structure';
        const color = { ice: 0xffffff, boards: C.boards, goal: C.goal, glass: C.glass, accent: C.lines, led: C.led, ground: C.ground, structure: C.structure }[role];
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: role !== 'ice' });
        if (role === 'ice') { const t = rinkTexture(); mat.map = t; mat.emissiveMap = t; mat.emissive.set(0xffffff); mat.emissiveIntensity = 0.5; mat.roughness = 0.95; mat.metalness = 0; }   // matte: no glare from the lights
        if (role === 'led' || role === 'accent') { mat.emissive.set(C.lines); mat.emissiveIntensity = role === 'accent' ? 0.8 : 0.18; }
        if (role === 'glass') { mat.transparent = true; mat.opacity = role === 'glass' && /Fence/.test(n) ? 0.08 : 0.12; mat.depthWrite = false; }
        o.material = mat;
      }
      tiers.forEach((t) => t.centre.set(t.sum.x / Math.max(1, t.n), t.top, t.sum.z / Math.max(1, t.n)));
      model.add(gltf.scene);
      if (import.meta.env.DEV) window.__arena = () => [...tiers].map(([id, t]) => [id, t.n, t.group.children.length]);
      ready = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('ticket stadium', e);
      host.classList.add('is-failed');
    }
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(host);

  // hover: the pointer over the host picks a section (raycast); the page can also set one (its buttons)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false, cx: 0, cy: 0 };
  let picked = null, forced = null;
  const listeners = new Set();
  const emit = () => { const id = forced ?? picked; listeners.forEach((f) => f(id, forced ? null : { x: ptr.cx, y: ptr.cy })); };
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    ptr.inside = true; ptr.cx = e.clientX; ptr.cy = e.clientY;
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
  });
  host.addEventListener('pointerleave', () => { ptr.inside = false; ptr.tx = ptr.ty = 0; if (picked) { picked = null; emit(); } });

  let rect = null, visible = false, time = 0, fade = 0;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const outMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture }, uOpacity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uOpacity; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uTex, vUv);
        vec2 q = (vUv - 0.5) * 2.0;
        float v = 1.0 - smoothstep(0.55, 1.0, length(q * vec2(0.82, 1.0)));        // an oval vignette: the edges melt away
        float e = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.82, vUv.y);       // and the top and bottom fade softly
        gl_FragColor = c;
        #include <colorspace_fragment>
        gl_FragColor *= v * e * uOpacity; // premultiplied: colour and alpha fade together
      }`,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
  });
  const outScene = new THREE.Scene();
  outScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), outMat));
  const outCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const hot = new THREE.Color(C.hot), chair = new THREE.Color(C.chair), seat = new THREE.Color(C.seat), seatDim = new THREE.Color(C.seatDim);

  return {
    // the page's side: listen to the picked section; set one from a button (null = back to the pointer)
    onPick(f) { listeners.add(f); },
    force(id) { forced = id; emit(); },
    // a section's top centre on screen (CSS px), for the price pill when it is picked from a button
    project(id) {
      const t = tiers.get(id);
      if (!t || !rect) return null;
      const v = t.group.localToWorld(t.centre.clone()).project(camera);
      return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
    },
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = ready && rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (!visible) return;
      fade += (1 - fade) * Math.min(1, dt * 3);
      outMat.uniforms.uOpacity.value = op * fade;
      time += dt;
      const k = 1 - Math.exp(-dt * (reduced ? 60 : 5));
      ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k;
      // the view: from high in the south stand, looking across the ice to the far stands, drifting slowly round the
      // bowl (and a little with the pointer); further back on narrow hosts so the rink stays whole
      camera.aspect = rect.width / rect.height;
      // portrait hosts look down the rink from an end stand, higher and wider, so it still fills the frame
      const tall = camera.aspect < 1.2;
      const fit = Math.max(1, (tall ? 0.9 : 1.9) / camera.aspect);
      camera.fov = tall ? Math.min(66, 50 * fit) : 42;
      const ang = (tall ? Math.PI / 2 : 0.18) + (reduced ? 0 : Math.sin(time * 0.07) * (tall ? 0.22 : 0.42)) + ptr.x * 0.12;
      const dist = tall ? 64 : 52 * fit, high = (tall ? 34 : 26 * Math.sqrt(fit)) - ptr.y * 2;
      camera.position.set(Math.sin(ang) * dist, high, Math.cos(ang) * dist);
      camera.lookAt(tall ? -6 : 0, tall ? -2 : 1.5 - 2 * (fit - 1), tall ? 0 : -6);
      camera.updateProjectionMatrix();
      // pick
      if (ptr.inside) {
        ndc.set(ptr.tx, ptr.ty);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(picks, false)[0];
        const id = hit ? hit.object.userData.tier : null;
        if (id !== picked) { picked = id; host.style.cursor = id ? 'pointer' : ''; emit(); }
      }
      const on = forced ?? picked;
      tiers.forEach((t, id) => {
        const target = id === on ? 1 : 0;
        t.hot += (target - t.hot) * Math.min(1, dt * 9);
        t.dim += ((on && id !== on ? 1 : 0) - t.dim) * Math.min(1, dt * 6);
        t.group.position.y = t.hot * 0.9;
        // the usual grey-blue at rest, dimmer when another is picked; the hovered one lifts and turns its own colour
        t.mats[0].color.copy(seat).lerp(seatDim, t.dim).lerp(t.tone, t.hot);
        t.mats[0].emissive.copy(t.tone); t.mats[0].emissiveIntensity = t.hot * 0.16;
        t.mats[1].color.copy(chair).lerp(seatDim, t.dim).lerp(t.tone, t.hot); t.mats[1].emissive.copy(t.tone); t.mats[1].emissiveIntensity = t.hot * 0.3;
      });
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(1, Math.round(w * size.dpr)), ph = Math.max(1, Math.round(h * size.dpr));
      if (rt.width !== pw || rt.height !== ph) rt.setSize(pw, ph);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, camera);
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(outScene, outCam);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
