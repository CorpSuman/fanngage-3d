// Revenue 05, Digital Channels: the fantasy game in 3D, played on the Solutions stadium itself (`loadStadiumModel()`,
// shared, `ST_SCALE`): its own pitch is the fantasy pitch, shown in the Solutions duotone (`BG_OPACITY`, oval fade).
// Eleven 3D jerseys stand on it in a 4-3-3 (`SPOTS`) with name tags, each over a soft column of blue light; they drop in
// one by one when the scene comes in. The jerseys are made the way the Kit Room jersey maker makes them: its shirt outline
// (`SHIRT`, `TORSO`, in its 1920 px space) extruded, and its kit spec ({ body, pat, sleeve, pattern, scale }, `KITS`)
// painted like its `renderKit`: sleeves, then the body clipped to the torso with its pattern (`PAT`, a subset of its
// patterns), then soft shading. They are shown in the site's blue duotone; hovering one shows its real kit (no reds or
// pinks), it hops and spins once with a ripple on the turf, then floats; the colour lingers a moment after (`LINGER`).
// The pointer tilts stadium and players together (parallax). Drawn offscreen by the shared renderer and composited into
// its host with oval fades, faded with its scene. Reduced motion: no drop or hop (colour on hover kept). No WebGL: nothing.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadStadiumModel } from './stadium.js';
import { theme } from '../ui/theme.js';

const ST_SCALE = 3.0;                // stadium units to scene units (its pitch is x -1..1, z -1.46..1.46)
const ST_TURF = -0.112;              // the stadium's pitch surface, stadium y (set at scene y 0)
const IN_T = 0.3;                    // the first player drops this long after the scene comes in (s)
const ELEV = 40;                     // camera elevation (degrees above the pitch)
const DIST = 13.4;                   // camera distance on wide hosts
const FOV = 30;                      // vertical field of view
const PAR = [0.1, 0.05];             // parallax: scene yaw / pitch with the pointer (radians)
const EASE = 2.2;                    // how quickly the scene follows
const DROP = 0.9, STAGGER = 0.08;    // each player's drop-in (s) and the delay between players
const PS = 0.62;                     // the players' size (their whole group: jersey, light, tag, hit box), smaller and more elegant
const LIFT = 0.34;                   // how far a hovered jersey floats up
const HOP = 0.7;                     // a hovered jersey's hop and spin (s)
const LINGER = 0.9;                  // seconds its colour lingers after the pointer leaves
const BG_OPACITY = 0.9;              // how strongly the pitch shows (the stands round it fade, `EDGE`)
const EDGE = 0.22;                   // how much of the stadium shows at its edges (the centre lit, the stands faded)
const OPACITY = 0.95;                // the whole scene over the page

// 4-3-3, the keeper nearest the camera: x across, z along the pitch (+z toward the camera)
// (the stadium's pitch here is x -3..3, z -4.38..4.38)
const SPOTS = [
  [0, 3.2],
  [-2.2, 1.55], [-0.75, 1.72], [0.75, 1.72], [2.2, 1.55],
  [-1.6, -0.25], [0, 0.0], [1.6, -0.25],
  [-1.95, -2.15], [0, -2.5], [1.95, -2.15],
].map(([x, z]) => [x, z - 0.15]);
// the real kits, shown on hover, as Kit Room specs (its pattern keys): loud, saturated colours that jump out of the blue
// scene (red, pink, magenta, yellow, orange, cyan, neon greens, violet). Red and pink here were asked for by the client
const KITS = [
  { body: '#39ff14', pat: '#ffffff', sleeve: '#ffffff', pattern: 'sidepanels', scale: 1 },
  { body: '#ff2a2a', pat: '#ffffff', sleeve: '#ff2a2a', pattern: 'stripes', scale: 1 },
  { body: '#ff3fa4', pat: '#ffffff', sleeve: '#ff3fa4', pattern: 'chestband', scale: 1 },
  { body: '#ffe11a', pat: '#ff2a2a', sleeve: '#ffe11a', pattern: 'sash', scale: 1 },
  { body: '#ff7a00', pat: '#ffffff', sleeve: '#ff7a00', pattern: 'hoops', scale: 1 },
  { body: '#00e5ff', pat: '#ffffff', sleeve: '#00e5ff', pattern: 'chevron', scale: 1 },
  { body: '#b6ff00', pat: '#ff3fa4', sleeve: '#b6ff00', pattern: 'pinstripes', scale: 1 },
  { body: '#ff00d4', pat: '#ffe11a', sleeve: '#ff00d4', pattern: 'thickthin', scale: 1 },
  { body: '#ff5e00', pat: '#ffe11a', sleeve: '#ffe11a', pattern: 'halves', scale: 1 },
  { body: '#e6ff00', pat: '#ff2a2a', sleeve: '#ff2a2a', pattern: 'checker', scale: 0.8 },
  { body: '#b44dff', pat: '#00ffa3', sleeve: '#b44dff', pattern: 'yoke', scale: 1 },
];

// the Kit Room shirt, in its 1920 px space (y down, torso centre x 928): the right half of the outline (collar, shoulder,
// sleeve, cuff, armpit, side, hem) and of the torso (neckline, raglan seam, side, hem); the left halves are mirrored
const N = 1920, CX = 928;
const SHIRT_R = [[928, 160], [1168, 128], [1205, 151], [1290, 192], [1386, 233], [1449, 262], [1485, 282], [1517, 312],
  [1545, 353], [1562, 389], [1577, 440], [1600, 530], [1625, 611], [1647, 676], [1660, 728], [1550, 765], [1408, 800],
  [1394, 780], [1380, 745], [1368, 712], [1360, 757], [1350, 850], [1340, 950], [1333, 1040], [1325, 1150],
  [1320, 1280], [1320, 1350], [1325, 1415], [1335, 1510], [1345, 1600], [1355, 1700], [1365, 1800], [1360, 1840],
  [1300, 1852], [1148, 1855], [928, 1860]];
const TORSO_R = [[928, 295], [1040, 278], [1141, 211], [1200, 239], [1266, 273], [1316, 308], [1353, 347], [1382, 395],
  [1398, 441], [1405, 490], [1404, 533], [1398, 575], [1390, 613], [1380, 651], [1369, 698], ...SHIRT_R.slice(20)];
const mirror = (half) => [...half, ...half.slice(0, -1).reverse().slice(0, -1).map(([x, y]) => [2 * CX - x, y])];
const SHIRT = mirror(SHIRT_R), TORSO = mirror(TORSO_R);

// Kit Room's patterns (the ones used here), drawn inside the torso clip, mirrored about CX
const vs = (l, c, w, g) => { l.fillStyle = c; const q = w + g; for (let i = -16; i <= 16; i++) l.fillRect(CX - w / 2 + i * q, 0, w, N); };
const polyFill = (l, c, pts) => { l.fillStyle = c; l.beginPath(); pts.forEach(([x, y], i) => (i ? l.lineTo(x, y) : l.moveTo(x, y))); l.closePath(); l.fill(); };
const PAT = {
  plain: () => {},
  stripes: (l, c, s) => vs(l, c, 84 * s, 84 * s),
  pinstripes: (l, c, s) => vs(l, c, 12 * s, 58 * s),
  thickthin: (l, c, s) => { l.fillStyle = c; const q = 200 * s; for (let i = -12; i <= 12; i++) { l.fillRect(CX + i * q - 32 * s, 0, 64 * s, N); l.fillRect(CX + i * q + q / 2 - 10 * s, 0, 20 * s, N); } },
  halves: (l, c) => { l.fillStyle = c; l.fillRect(CX, 0, N, N); },
  hoops: (l, c, s) => { l.fillStyle = c; const h = 100 * s; for (let y = 230; y < N; y += 2 * h) l.fillRect(0, y, N, h); },
  chestband: (l, c, s) => { l.fillStyle = c; l.fillRect(0, 620 - 85 * s, N, 170 * s); },
  yoke: (l, c, s) => polyFill(l, c, [[0, 0], [N, 0], [N, 480 * s], [CX, 340 * s], [0, 480 * s]]),
  sash: (l, c, s) => { l.save(); l.translate(CX, 930); l.rotate(0.88); l.fillStyle = c; l.fillRect(-2600, -120 * s, 5200, 240 * s); l.restore(); },
  chevron: (l, c, s) => { const t = 190 * s, y = 470; polyFill(l, c, [[CX, y], [CX + 900, y + 800], [CX + 900, y + 800 + t], [CX, y + t], [CX - 900, y + 800 + t], [CX - 900, y + 800]]); },
  checker: (l, c, s) => { l.fillStyle = c; const q = 170 * s; for (let i = -8; i < 8; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2 === 0) l.fillRect(CX + i * q, 190 + j * q, q, q); },
  sidepanels: (l, c, s) => { l.fillStyle = c; l.fillRect(400, 0, 160 + 70 * s, N); l.fillRect(1456 - 160 - 70 * s, 0, 160 + 70 * s, N); },
};

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
// a kit, painted like Kit Room's renderKit on a canvas in its 1920 space: sleeves, the body clipped to the torso with its
// pattern, the inside of the neck, then soft shading (its template photo's folds are not used here)
function kitTexture(spec) {
  return canvasTex(512, 512, (g, W) => {
    g.scale(W / N, W / N);
    g.fillStyle = spec.sleeve; g.fillRect(0, 0, N, N);              // sleeves (and the extrusion's sides)
    path(g, TORSO); g.fillStyle = spec.body; g.fill();
    g.save(); path(g, TORSO); g.clip(); PAT[spec.pattern](g, spec.pat, spec.scale); g.restore();
    // the inside of the back of the neck, and the collar band
    g.beginPath(); g.moveTo(718, 209); g.quadraticCurveTo(CX, 175, 1141, 211); g.quadraticCurveTo(CX, 350, 718, 209);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fill();
    g.beginPath(); g.moveTo(718, 209); g.quadraticCurveTo(CX, 350, 1141, 211);
    g.lineWidth = 34; g.strokeStyle = spec.pat === spec.body ? spec.sleeve : spec.pat; g.stroke();
    // cuffs and hem
    g.lineWidth = 26; g.strokeStyle = spec.pat;
    for (const sx of [1, -1]) { g.beginPath(); g.moveTo(CX + sx * 732, 728); g.lineTo(CX + sx * 622, 765); g.lineTo(CX + sx * 480, 800); g.stroke(); }
    // shading: round across the body, darker at the sides and under the arms, a few soft folds
    const sh = g.createLinearGradient(440, 0, 1416, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.32)'); sh.addColorStop(0.3, 'rgba(255,255,255,0.05)'); sh.addColorStop(0.55, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(0,0,0,0.34)');
    g.fillStyle = sh; g.fillRect(0, 0, N, N);
    for (const [x, y, r, a] of [[520, 760, 160, 0.3], [1336, 760, 160, 0.3], [760, 1300, 240, 0.08], [1090, 1500, 260, 0.08]]) {
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
}

// a jersey's material: its kit texture, shown in the blue duotone and blended to the real colours by uReal
function kitMaterial(kit) {
  const uni = {
    uReal: { value: 0 },
    uNavy: { value: new THREE.Color(0x0a1a3e) }, uBlue: { value: new THREE.Color(0x1a7dff) }, uWhite: { value: new THREE.Color(0xdcecff) },
  };
  const m = new THREE.MeshStandardMaterial({ map: kitTexture(kit), roughness: 0.62, metalness: 0.05 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReal; uniform vec3 uNavy, uBlue, uWhite;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float kl = pow(clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.3, 0.0, 1.0), 0.7);
        vec3 kduo = kl < 0.5 ? mix(uNavy, uBlue, kl * 2.0) : mix(uBlue, uWhite, kl * 2.0 - 1.0);
        diffuseColor.rgb = mix(kduo, diffuseColor.rgb, uReal);`)
      // the real kit glows a little, so its colours read at full strength in the dark scene
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uReal * 0.45;');
  };
  m.customProgramCacheKey = () => 'fantasyKit';
  m.userData.uni = uni;
  return m;
}

// the Kit Room outline as a three.js shape: 1 unit = 1700 px, centred on the torso, y up
const SHIRT_K = 1 / 1700, SHIRT_CY = 990;
function shirtShape() {
  return new THREE.Shape(SHIRT.map(([x, y]) => new THREE.Vector2((x - CX) * SHIRT_K, (SHIRT_CY - y) * SHIRT_K)));
}
// uv back from the shape's x/y into the kit canvas (its 1920 space), so the painted kit sits where Kit Room puts it
const shirtUV = (geo) => {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / SHIRT_K + CX) / N, 1 - (SHIRT_CY - p.getY(i) / SHIRT_K) / N);
  uv.needsUpdate = true;
  return geo;
};

function nameTag(name) {
  const tex = canvasTex(512, 128, (g, W, H) => {
    g.font = '700 54px Inter, system-ui, sans-serif';
    const tw = Math.min(W - 20, g.measureText(name).width + 70);
    g.fillStyle = 'rgba(4,8,20,0.92)'; g.beginPath(); g.roundRect((W - tw) / 2, 14, tw, H - 28, 18); g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, W / 2, H / 2 + 2);
  });
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const s = new THREE.Sprite(m); s.scale.set(1.15, 0.29, 1); s.renderOrder = 10;   // always readable, over the jerseys behind
  return s;
}

// the stadium in the Solutions duotone, faded in an oval; the players over it
const VIEW_FRAG = `uniform sampler2D tColor, tBg; uniform float uOpacity, uBg, uLightTheme, uEdge;
  uniform vec3 uNavy, uBlue, uWhite, uPale, uInk; varying vec2 vUv;
  void main() {
    vec4 b = texture2D(tBg, vUv);
    float l = pow(clamp(dot(b.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.3 / max(b.a, 1e-3), 0.0, 1.0), 1.2);
    vec3 dark = l < 0.5 ? mix(uNavy, uBlue, l * 2.0) : mix(uBlue, uWhite, l * 2.0 - 1.0);
    vec3 bc = mix(dark, mix(uPale, uInk, l), uLightTheme);
    float r = length((vUv - vec2(0.5, 0.5)) * vec2(1.0, 1.25));
    float vb = 1.0 - smoothstep(0.42, 0.75, r);                 // gone at the host's edges
    float core = 1.0 - smoothstep(0.12, 0.4, r);               // the pitch lit, the stands round it faded
    bc *= 1.0 + core * 0.35;
    float ba = b.a * uBg * vb * mix(uEdge, 1.0, core);
    vec4 c = texture2D(tColor, vUv);
    float v = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * smoothstep(1.0, 0.9, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
    vec3 col = c.rgb * v + bc * ba * (1.0 - c.a * v);
    float a = c.a * v + ba * (1.0 - c.a * v);
    gl_FragColor = vec4(col * uOpacity, a * uOpacity);
    #include <colorspace_fragment>
  }`;

export function createFantasyPitch(stage, { reduced, fantasy }) {
  const host = document.querySelector('[data-gl="fantasy"]');
  if (!host || !fantasy) return null;
  const root = host.closest('.fantasy');
  const scene3 = host.closest('.rscene');
  const { renderer } = stage;

  // the pitch and players
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x0a1430, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d95ff, 2.2); rim.position.set(4, 3, -7); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);
  const board = new THREE.Group(); scene.add(board);

  // the stadium behind, in its own scene (tinted in the composite)
  const bgScene = new THREE.Scene();
  bgScene.add(new THREE.HemisphereLight(0xb8d4ff, 0x0a1020, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 6, 3); bgScene.add(sun);
  const bgBoard = new THREE.Group(); bgScene.add(bgBoard);
  let stadiumReady = false, stLoading = false;
  const loadStadium = async () => {
    if (stLoading) return;
    stLoading = true;
    try {
      const st = await loadStadiumModel();
      st.scale.setScalar(ST_SCALE);
      st.position.y = -ST_TURF * ST_SCALE;          // its turf at y 0
      bgBoard.add(st);
      stadiumReady = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('fantasy stadium', e);
    }
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) loadStadium(); }, { rootMargin: '150% 0px' }).observe(host);

  const surface = 0.005;               // the stadium's turf

  // the players
  const shirtGeo = shirtUV(new THREE.ExtrudeGeometry(shirtShape(), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.05, bevelSegments: 4 }));
  shirtGeo.translate(0, 0, -0.05);
  const glowTex = canvasTex(64, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, H, 0, 0);
    gr.addColorStop(0, 'rgba(60,150,255,0.95)'); gr.addColorStop(0.35, 'rgba(30,120,255,0.35)'); gr.addColorStop(1, 'rgba(0,80,255,0)');
    const sx = g.createLinearGradient(0, 0, W, 0);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    sx.addColorStop(0, 'rgba(0,0,0,1)'); sx.addColorStop(0.5, 'rgba(0,0,0,0)'); sx.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = sx; g.fillRect(0, 0, W, H);
  });
  const blobTex = canvasTex(128, 128, (g, W) => {
    const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
    gr.addColorStop(0, 'rgba(0,4,16,0.8)'); gr.addColorStop(1, 'rgba(0,4,16,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
  });
  const ringGeo = new THREE.RingGeometry(0.42, 0.5, 48);
  const hitGeo = new THREE.BoxGeometry(0.92, 1.12, 0.5), hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const names = fantasy.players || [];
  const players = SPOTS.map(([x, z], i) => {
    const kit = KITS[i % KITS.length];
    const g = new THREE.Group(); g.position.set(x, surface, z); g.scale.setScalar(PS); board.add(g);
    const mat = kitMaterial(kit);
    const shirt = new THREE.Mesh(shirtGeo, mat);
    shirt.scale.setScalar(0.85); shirt.position.y = 0.6; shirt.rotation.x = -0.28;   // leaning back a little toward the camera
    const pivot = new THREE.Group(); pivot.add(shirt); g.add(pivot);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(0, 0.6, -0.16); g.add(glow);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; g.add(blob);
    // the ripple on the pitch when it is hovered, in its kit's colour
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(kit.body), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; g.add(ring);
    const tag = nameTag(names[i] || ''); tag.position.set(0, 0.14, 0.22); tag.scale.multiplyScalar(0.95); g.add(tag);   // (keeps the sprite's 4:1 shape)
    // what the pointer hits: a fixed box where the shirt rests, so a lifted shirt stays hovered (no flicker)
    const hit = new THREE.Mesh(hitGeo, hitMat); hit.position.y = 0.6; hit.userData.i = i; g.add(hit);
    return { g, pivot, shirt, hit, uni: mat.userData.uni, glow, ring, tag, lift: 0, real: 0, hot: false, hopAt: -9, seed: Math.random() * 6 };
  });

  const opts = { samples: 4, type: THREE.HalfFloatType };
  const rt = new THREE.WebGLRenderTarget(2, 2, opts);
  const rtBg = new THREE.WebGLRenderTarget(2, 2, opts);
  const vm = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: rt.texture }, tBg: { value: rtBg.texture }, uOpacity: { value: 0 }, uBg: { value: 0 }, uLightTheme: { value: 0 }, uEdge: { value: EDGE },
      // the Solutions stadium's duotone, darker (as behind the Loyalty fans)
      uNavy: { value: new THREE.Color(0x02081c) }, uBlue: { value: new THREE.Color(0x007bff) }, uWhite: { value: new THREE.Color(0xd9edff) },
      uPale: { value: new THREE.Color(0x8cadd9) }, uInk: { value: new THREE.Color(0x0061d9) },
    },
    depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: VIEW_FRAG,
  });
  const view = new THREE.Scene(); view.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vm));
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // the hovered player's card and the line out to it (DOM, over the canvas)
  const labels = fantasy.statLabels || [], stats = fantasy.stats || [];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'fantasy__line');
  const line = document.createElementNS(svg.namespaceURI, 'line'), dot = document.createElementNS(svg.namespaceURI, 'circle');
  dot.setAttribute('r', '3.5'); svg.append(line, dot); host.append(svg);
  const card = document.createElement('div'); card.className = 'fantasy__card'; host.append(card);
  let cardFor = -1, cardSide = 1;
  const fillCard = (i) => {
    const st = stats[i] || [];
    card.innerHTML = '';
    const b = document.createElement('b'); b.textContent = names[i] || '';
    const sm = document.createElement('small'); sm.textContent = st[0] || '';
    const dl = document.createElement('dl');
    labels.forEach((l, k) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = l; dd.textContent = st[k + 1] || ''; dl.append(dt, dd); });
    card.append(b, sm, dl);
  };
  const tmp = new THREE.Vector3();

  const ptr = { nx: 0, ny: 0, inside: false, seen: false }, tilt = { x: 0, y: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    ptr.nx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ny = ((e.clientY - r.top) / r.height) * 2 - 1; ptr.inside = true;
    if (!ptr.seen) { ptr.seen = true; root?.classList.add('is-touched'); }
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.inside = false; });

  let rect = null, visible = false, fade = 0, t = 0, since = -1, hover = -1;
  const hits = players.map((p) => p.hit);
  const backOut = (k, c = 1.6) => 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  return {
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (op < 0.05) since = -1;                       // left the scene: the players drop in again next time
      if (!visible) return;
      t += dt;
      if (since < 0 && op > 0.4) since = 0;
      if (since >= 0) since += dt;
      fade += (1 - fade) * Math.min(1, dt * 3);
      const u = vm.uniforms;
      u.uOpacity.value = op * fade * OPACITY;
      u.uBg.value = stadiumReady ? BG_OPACITY : 0;
      u.uLightTheme.value = theme.light;

      // camera: fixed elevation, pulled back on narrow hosts so the pitch fits across
      const ha = rect.width / rect.height;
      const d = DIST * Math.max(1, 1.55 / ha);
      const el = THREE.MathUtils.degToRad(ELEV);
      camera.aspect = ha; camera.fov = FOV;
      camera.position.set(0, Math.sin(el) * d, Math.cos(el) * d + 0.4);
      camera.lookAt(0, 0.1, -0.35);
      camera.updateProjectionMatrix();

      // tilt toward the pointer (or a slow sway): the stadium and the players together
      const tx = ptr.inside ? ptr.nx : (reduced ? 0 : Math.sin(t * 0.25) * 0.5);
      const ty = ptr.inside ? ptr.ny : (reduced ? 0 : Math.sin(t * 0.17 + 1) * 0.4);
      const k = 1 - Math.exp(-dt * (reduced ? 60 : EASE));
      tilt.x += (tx - tilt.x) * k; tilt.y += (ty - tilt.y) * k;
      board.rotation.set(tilt.y * PAR[1], tilt.x * PAR[0], 0);
      bgBoard.rotation.copy(board.rotation);

      const sp = since < 0 ? 0 : since;
      board.updateMatrixWorld();

      // which jersey is under the pointer
      hover = -1;
      if (ptr.inside) {
        ray.setFromCamera(ndc.set(ptr.nx, -ptr.ny), camera);
        const hit = ray.intersectObjects(hits, false)[0];
        if (hit) hover = hit.object.userData.i;
      }
      host.style.cursor = hover >= 0 ? 'pointer' : '';
      if (hover >= 0 && hover !== cardFor) { cardFor = hover; fillCard(hover); }
      card.classList.toggle('is-on', hover >= 0);
      host.classList.toggle('is-card', hover >= 0);

      players.forEach((p, i) => {
        // drop in, one by one
        const s = reduced ? 1 : THREE.MathUtils.clamp((sp - IN_T - i * STAGGER) / DROP, 0, 1);
        const drop = reduced ? 0 : (1 - backOut(s)) * 2.4;
        const on = i === hover;
        if (on && !p.hot) p.hopAt = t;                 // hovered now: hop and spin once
        p.hot = on;
        p.lift += ((on ? 1 : 0) - p.lift) * Math.min(1, dt * 7);
        // its real colours: in fast, out after a moment
        p.real = on ? Math.min(1, p.real + dt * 4) : Math.max(0, p.real - dt / LINGER);
        p.uni.uReal.value = p.real * p.real * (3 - 2 * p.real);
        const hk = reduced ? 1 : THREE.MathUtils.clamp((t - p.hopAt) / HOP, 0, 1);
        const hop = hk < 1 ? Math.sin(Math.PI * hk) * 0.32 : 0;
        const spin = hk < 1 ? Math.PI * 2 * (1 - Math.pow(1 - hk, 3)) : 0;
        const bob = reduced ? 0 : Math.sin(t * 1.4 + p.seed) * 0.03;
        p.pivot.position.y = drop + bob + p.lift * LIFT + hop;
        p.pivot.rotation.y = spin + (reduced ? 0 : Math.sin(t * 0.6 + p.seed) * 0.08 * (1 - p.lift));
        p.pivot.scale.setScalar(s < 0.02 && !reduced ? 0.001 : 1 + p.lift * 0.08);
        // the ripple from its feet
        const rk = THREE.MathUtils.clamp((t - p.hopAt) / 0.9, 0, 1);
        p.ring.visible = rk < 1 && !reduced;
        p.ring.scale.setScalar(0.4 + rk * 2.2);
        p.ring.material.opacity = (1 - rk) * 0.85;
        p.glow.material.opacity = (0.32 + p.lift * 0.5) * Math.min(1, s * 1.5);
        p.tag.material.opacity = Math.min(1, Math.max(0, s * 2 - 0.6));
        p.tag.material.color.setRGB(1 - p.lift * 0.6, 1 - p.lift * 0.25, 1);
        p.tag.position.y = 0.14 + p.lift * 0.06;
        // the card: beside the jersey, on the side with more room, the line from the shirt's shoulder to it
        if (i === cardFor) {
          p.shirt.getWorldPosition(tmp); tmp.y += 0.3; tmp.project(camera);
          const sx = (tmp.x * 0.5 + 0.5) * rect.width, sy = (0.5 - tmp.y * 0.5) * rect.height;
          // outward, past the pitch's edge over the faded stands, so it never covers the other players
          if (!card.classList.contains('is-on') || hover === i) cardSide = sx < rect.width * 0.5 ? -1 : 1;
          const cw = card.offsetWidth, ch = card.offsetHeight;
          const edge = rect.width * (rect.width > 700 ? 0.17 : 0.04);        // the pitch spans about the middle third
          let cx = cardSide > 0 ? rect.width - edge - cw * (rect.width > 700 ? 0.5 : 1) : edge - cw * (rect.width > 700 ? 0.5 : 0);
          const vw = Math.min(rect.width, innerWidth - rect.left), vl = Math.max(0, -rect.left);   // the part of the host on screen
          cx = Math.max(vl + 8, Math.min(vw - cw - 8, cx));
          const cy = Math.max(8, Math.min(rect.height - ch - 8, sy - ch * 0.75));
          card.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
          const ex = cardSide > 0 ? cx : cx + cw, ey = cy + ch / 2;
          line.setAttribute('x1', sx.toFixed(1)); line.setAttribute('y1', sy.toFixed(1)); line.setAttribute('x2', ex.toFixed(1)); line.setAttribute('y2', ey.toFixed(1));
          dot.setAttribute('cx', sx.toFixed(1)); dot.setAttribute('cy', sy.toFixed(1));
        }
      });
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(2, Math.round(w * size.dpr)), ph = Math.max(2, Math.round(h * size.dpr));
      if (rt.width !== pw || rt.height !== ph) { rt.setSize(pw, ph); rtBg.setSize(pw, ph); }
      r.setClearColor(0x000000, 0);
      r.setRenderTarget(rtBg); r.clear(); if (stadiumReady) r.render(bgScene, camera);
      r.setRenderTarget(rt); r.clear(); r.render(scene, camera);
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(view, ortho);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
