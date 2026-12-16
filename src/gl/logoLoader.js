// The opening: a calm 3D logo reveal on the shared renderer. A blue sports ball turns and warps through the sports
// (football, baseball, rugby, basketball, hockey puck) on springy warps; the puck stands up, flips like a coin and the N
// swings out of the flip (elastic), one solid piece. The N settles, turns gently, then moves into its place in the wordmark as F-A-N and G-A-G-E
// ease out from behind it. The logo then stays, floating, with a scroll cue; scrolling (or a swipe, click or key) opens
// an ink wash from the logo that reveals the home section. Clicking during the animation skips to the logo.
// Palette: blue, white, black only.
import * as THREE from 'three';
import { inkWashOut } from '../ui/inkWash.js';
import { buildLogo3D, LOGO } from './logo3d.js';
import { createWireBall } from './wireBall.js';
import { createParticleBall } from './particleBall.js';

// timeline, seconds. First a ball shape-warps through the sports (football, baseball, rugby, basketball, hockey puck);
// the puck stands up and flips like a coin, and at edge-on the N takes its place and swings out of the flip. The logo
// timeline (T) runs after it, offset by OFF.
const SPORTS = ['football', 'baseball', 'rugby', 'basketball', 'puck'];
const SLOT = 0.56; // seconds per sport: each one is held clearly, then springs into the next
const MORPH = { lead: 0.2, dur: 0.45 }; // each warp starts `lead` before the next slot and springs over `dur`
// how each ball lies: the rugby ball on its side (long axis across), the others upright; the tilt springs with the warp
const TILT = { football: 0.2, baseball: 0.2, rugby: Math.PI / 2 - 0.3, basketball: 0.2, puck: 0.2 };
const FLIP = 0.62;                                // the coin toss: the standing puck hops and spins for FLIP seconds...
const OFF = SPORTS.length * SLOT + FLIP - 0.08;
const SWAP = OFF - 0.02;                          // ...landing edge-on at SWAP, where the N takes over
const TOSS_TURN = Math.PI * 2.5;                  // one and a quarter turns: it lands edge-on
// the logo timeline: the N swings out of the flip (elastic), settles, then slides into the wordmark
const T = { grow: 0.7, slide: 1.35, letters: 1.5, fade: 2.35, end: 2.95 };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
// a spring that overshoots ~12% and settles: 0 at p <= 0, 1 at p >= 1
const elastic = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(p * Math.PI * 3.4));
// a damped wobble after time tau (jelly squash-and-stretch on each warp)
const jiggle = (tau) => (tau <= 0 ? 0 : Math.exp(-6 * tau) * Math.sin(tau * 24));
const expoOut = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
const quint = (p) => { const x = clamp01(p); return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2; };
const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const rand = (() => { let a = 33; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();

const C = { dark: new THREE.Color('#07080f'), light: new THREE.Color('#e9ecf4'), blue: new THREE.Color('#007BFF'), white: new THREE.Color('#ffffff'), navy: new THREE.Color('#0a1430'), grey: new THREE.Color('#c9d0dc'), neon: new THREE.Color('#050b18') };

// ---- the sports ball: one sphere whose vertices warp between shapes, with a painted pattern per sport
function sportShape(name, x, y, z) {
  if (name === 'baseball') return [x * 0.78, y * 0.78, z * 0.78];
  if (name === 'basketball') return [x * 1.12, y * 1.12, z * 1.12];
  if (name === 'rugby') { const k = 0.64 * (1 - 0.18 * y * y); return [x * k, y * 1.5, z * k]; } // long axis y
  if (name === 'puck') { // a ray from the centre to a flat cylinder: radius 1.15, half height 0.36
    const rxz = Math.hypot(x, z) || 1e-6, t = Math.min(1.15 / rxz, 0.36 / (Math.abs(y) || 1e-6));
    return [x * t, y * t, z * t];
  }
  return [x, y, z];
}
function sportTexture(name) {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const line = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; };
  // every sport in blues only (base, deep navy marks, light blue seams)
  if (name === 'football') {
    // a real football: the truncated icosahedron (12 navy pentagons, 20 blue hexagons) worked out per pixel on the
    // sphere, so the panels keep their shape everywhere (no stretching at the poles, no seam at the wrap)
    const P = (1 + Math.sqrt(5)) / 2, Q = 1 / P, cs = [];
    const add = (w, ...v) => { const l = Math.hypot(...v); cs.push([v[0] / l, v[1] / l, v[2] / l, w]); };
    // face planes: hit first = the face (pentagon inradius 2.4776, hexagon 2.2706 for edge 1)
    for (const a of [-1, 1]) for (const b of [-P, P]) { add(1 / 2.4776, 0, a, b); add(1 / 2.4776, a, b, 0); add(1 / 2.4776, b, 0, a); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) add(1 / 2.2706, a, b, c);
    for (const a of [-P, P]) for (const b of [-Q, Q]) { add(1 / 2.2706, 0, a, b); add(1 / 2.2706, a, b, 0); add(1 / 2.2706, b, 0, a); }
    const img = g.createImageData(W, H), d = img.data;
    const PENT = [0, 48, 110], HEX = [0, 123, 255], SEAM = [0, 70, 160];
    for (let py = 0; py < H; py++) {
      const th = ((py + 0.5) / H) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let px = 0; px < W; px++) {
        const ph = ((px + 0.5) / W) * Math.PI * 2, x = -Math.cos(ph) * st, z = Math.sin(ph) * st;
        let s1 = -9, s2 = -9, k1 = 0;
        for (let k = 0; k < cs.length; k++) {
          const c = cs[k], s = (x * c[0] + ct * c[1] + z * c[2]) * c[3];
          if (s > s1) { s2 = s1; s1 = s; k1 = k; } else if (s > s2) s2 = s;
        }
        const face = k1 < 12 ? PENT : HEX;
        const seam = clamp01(1 - (s1 - s2) / 0.0028); // a thin stitched seam where two panels meet
        const o = (py * W + px) * 4;
        for (let i = 0; i < 3; i++) d[o + i] = lerp(face[i], SEAM[i], seam);
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  } else if (name === 'baseball') {
    // a real baseball: white leather, one continuous seam (the figure-of-eight curve where the two halves meet) with a
    // row of V stitches across it, worked out per pixel on the sphere so the seam keeps its shape all round.
    // Stitches in Ngage Blue (the palette has no red)
    const b = 0.28, a = 1 - b, r2 = 2 * Math.sqrt(a * b), N = 768, C = 16;
    const pts = new Float32Array(N * 3), arc = new Float32Array(N);
    for (let i = 0; i < N; i++) { // the curve lies on the unit sphere: x² + y² + z² = a² + b² + 2ab = 1
      const t = (i / N) * Math.PI * 2;
      pts.set([a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), r2 * Math.sin(2 * t)], i * 3);
      if (i) arc[i] = arc[i - 1] + Math.hypot(pts[i * 3] - pts[i * 3 - 3], pts[i * 3 + 1] - pts[i * 3 - 2], pts[i * 3 + 2] - pts[i * 3 - 1]);
    }
    const L = arc[N - 1] + Math.hypot(pts[0] - pts[N * 3 - 3], pts[1] - pts[N * 3 - 2], pts[2] - pts[N * 3 - 1]);
    const PITCH = L / 64;                        // stitch spacing along the seam
    const GROOVE = 0.013, REACH = 0.12, SW = 0.017; // seam groove half width, how far the stitches reach, stitch half width
    const LEATHER = [240, 244, 250], GROOVE_C = [196, 206, 222], STITCH = [0, 104, 235], STITCH_DK = [0, 52, 150];
    const img = g.createImageData(W, H), d = img.data;
    for (let py = 0; py < H; py++) {
      const th = ((py + 0.5) / H) * Math.PI, st = Math.sin(th), y = Math.cos(th);
      for (let px = 0; px < W; px++) {
        const ph = ((px + 0.5) / W) * Math.PI * 2, x = -Math.cos(ph) * st, z = Math.sin(ph) * st;
        // nearest point of the seam: coarse pass, then refine around it
        let best = -2, bi = 0;
        for (let i = 0; i < N; i += C) { const k = i * 3, s = x * pts[k] + y * pts[k + 1] + z * pts[k + 2]; if (s > best) { best = s; bi = i; } }
        for (let o = -C; o <= C; o++) { const i = (bi + o + N) % N, k = i * 3, s = x * pts[k] + y * pts[k + 1] + z * pts[k + 2]; if (s > best) { best = s; bi = i; } }
        const o3 = (py * W + px) * 4;
        let col = LEATHER;
        const dist = Math.sqrt(Math.max(0, 2 - 2 * best));
        if (dist < REACH + 0.02) {
          const k = bi * 3, kn = ((bi + 1) % N) * 3, kp = ((bi - 1 + N) % N) * 3;
          const tx = pts[kn] - pts[kp], ty = pts[kn + 1] - pts[kp + 1], tz = pts[kn + 2] - pts[kp + 2], tl = Math.hypot(tx, ty, tz);
          const s = arc[bi] + ((x - pts[k]) * tx + (y - pts[k + 1]) * ty + (z - pts[k + 2]) * tz) / tl; // position along the seam
          // V stitches: on both sides they slant back from the seam, so each pair meets at the seam in a V
          const q = (s - dist * 0.95) / PITCH, f = Math.abs(q - Math.round(q)) * PITCH;
          const on = dist > GROOVE * 0.6 && dist < REACH ? clamp01((SW - f) / 0.003) * clamp01((REACH - dist) / 0.01) : 0;
          const groove = clamp01((GROOVE - dist) / 0.005);
          const base = LEATHER.map((v, i) => lerp(v, GROOVE_C[i], groove));
          const stitch = STITCH.map((v, i) => lerp(v, STITCH_DK[i], clamp01(f / SW))); // rounded thread: darker at its edges
          col = base.map((v, i) => lerp(v, stitch[i], on));
        }
        d[o3] = col[0]; d[o3 + 1] = col[1]; d[o3 + 2] = col[2]; d[o3 + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  } else if (name === 'rugby') {
    // a real match rugby ball: white leather with a pimpled grip, four panels seamed tip to tip, a printed wave band
    // round the middle and a ring near each tip (printed in the palette blues). v runs tip to tip, u around the ball
    g.fillStyle = '#f3f6fb'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dfe5ee'; // the grip: offset rows of small raised dots (left off near the tips, where they would crowd)
    for (let r = 0, v = H * 0.12; v < H * 0.88; v += 8, r++) for (let u = (r % 2) * 5; u < W; u += 10) { g.beginPath(); g.arc(u, v, 1.7, 0, Math.PI * 2); g.fill(); }
    // the printed wave band round the middle: a broad Ngage Blue swoosh with a navy edge
    const wave = (u, off) => H * 0.5 + off + Math.sin((u / W) * Math.PI * 4) * H * 0.07;
    g.beginPath(); for (let u = 0; u <= W; u += 4) g.lineTo(u, wave(u, -26)); for (let u = W; u >= 0; u -= 4) g.lineTo(u, wave(u, 26)); g.closePath();
    g.fillStyle = '#007BFF'; g.fill();
    line(5, '#00306e'); g.beginPath(); for (let u = 0; u <= W; u += 4) g.lineTo(u, wave(u, 32)); g.stroke();
    // a ring near each tip
    g.fillStyle = '#007BFF'; g.fillRect(0, H * 0.16, W, 14); g.fillRect(0, H * 0.84 - 14, W, 14);
    g.fillStyle = '#00306e'; g.fillRect(0, H * 0.16 + 18, W, 4); g.fillRect(0, H * 0.84 - 22, W, 4);
    // the four seams, tip to tip
    line(3, '#b9c3d1'); [0, 0.25, 0.5, 0.75].forEach((u) => { g.beginPath(); g.moveTo(u * W, 0); g.lineTo(u * W, H); g.stroke(); });
  } else if (name === 'basketball') {
    g.fillStyle = '#1a7cff'; g.fillRect(0, 0, W, H);
    line(7, '#00245a');
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    [0.25, 0.75].forEach((u) => { g.beginPath(); g.moveTo(u * W, 0); g.lineTo(u * W, H); g.stroke(); });
    [0, 0.5].forEach((u0) => { g.beginPath(); for (let v = 0; v <= H; v += 4) { const u = (u0 + 0.12 * Math.sin((v / H) * Math.PI)) * W; v ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); });
  } else {
    g.fillStyle = '#0050b8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#00306e'; for (let u = 0; u < W; u += 10) g.fillRect(u, H * 0.42, 5, H * 0.16); // knurled edge
    g.fillStyle = '#5fb0ff'; g.fillRect(0, 0, W, H * 0.06); g.fillRect(0, H * 0.94, W, H * 0.06);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// style: 'solid' (painted balls), 'wire' (blue wireframe balls, src/gl/wireBall.js) or 'particles' (blue dots that burst
// and re-form on each sport change, src/gl/particleBall.js)
export async function playLogoLoader(stage, { onReveal, style = 'solid' } = {}) {
  const wireStyle = style === 'wire', dotStyle = style === 'particles', lineOrDots = wireStyle || dotStyle;
  // the 3D logo (src/gl/logo3d.js): root at the N's centre, the N and the letters
  const { root, nMat, letters, maxDist } = await buildLogo3D();
  const { NX, CX: LOGO_CX } = LOGO;

  const { renderer } = stage;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 2000);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(40, 60, 120); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d9bff, 2.4); rim.position.set(-80, 20, -60); scene.add(rim);

  scene.add(root);
  // the sports ball
  const ballGeo = new THREE.SphereGeometry(1, 72, 48);
  const base = ballGeo.attributes.position.array.slice();
  const shapes = SPORTS.map((n) => { const a = new Float32Array(base.length); for (let i = 0; i < base.length; i += 3) a.set(sportShape(n, base[i], base[i + 1], base[i + 2]), i); return a; });
  const deltas = shapes.slice(1).map((B, k) => B.map((v, i) => v - shapes[k][i])); // one warp per sport change
  const textures = lineOrDots ? [] : SPORTS.map(sportTexture);
  const ballMat = new THREE.MeshStandardMaterial({ map: textures[0], metalness: 0.15, roughness: 0.45, emissive: 0x0a4cc0, emissiveIntensity: 0.35 });
  // the patterns cross-fade during a warp (map = the sport it leaves, uMap2 = the one it becomes), never snap
  const texMix = { uMap2: { value: textures[0] }, uMix: { value: 0 } };
  ballMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texMix);
    sh.fragmentShader = 'uniform sampler2D uMap2;\nuniform float uMix;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n  diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uMap2, vMapUv), uMix);\n#endif');
  };
  // the wire style: the ball only hides the wireframe's far side (depth, no colour); the wireframe rides on it
  // the particle style: the ball itself is not drawn at all, only the dots riding on it
  const ball = new THREE.Mesh(ballGeo, wireStyle ? new THREE.MeshBasicMaterial({ colorWrite: false })
    : dotStyle ? new THREE.MeshBasicMaterial({ visible: false }) : ballMat);
  const wire = wireStyle ? createWireBall({ sports: SPORTS, sportShape }) : null;
  if (wire) { wire.group.scale.setScalar(1.012); ball.add(wire.group); }
  const dots = dotStyle ? createParticleBall({ sports: SPORTS, sportShape }) : null;
  if (dots) ball.add(dots.group);
  const BLOW = 0.8; // the particle style: the dots blow away over BLOW seconds as the N takes over
  ball.rotation.order = 'XZY'; // spin about the ball's own long axis first (the rugby ball rolls, never tumbles end over end)
  const pivot = new THREE.Group(); // turns the standing puck edge-on (the coin flip) about the screen's vertical
  pivot.add(ball);
  scene.add(pivot);
  // a soft blue glow behind the ball (additive sprite)
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'), gr = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(40,140,255,0.95)'); gr.addColorStop(0.35, 'rgba(0,123,255,0.55)'); gr.addColorStop(0.7, 'rgba(0,90,220,0.15)'); gr.addColorStop(1, 'rgba(0,60,180,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
  const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }));
  glow.renderOrder = -1;
  scene.add(glow);
  const ballPos = ballGeo.attributes.position;

  // a faint drifting grid behind, coloured with the beat
  const gridPts = [];
  for (let i = -5; i <= 5; i++) gridPts.push(i * 40, -200, 0, i * 40, 200, 0);
  for (let j = -4; j <= 4; j++) gridPts.push(-260, j * 40, 0, 260, j * 40, 0);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x8aa0d0, transparent: true, opacity: 0.08 }));
  grid.position.z = -80;
  scene.add(grid);

  // the scroll cue (real HTML, above the canvas)
  const cue = document.createElement('button');
  cue.type = 'button';
  cue.className = 'intro-cue';
  cue.innerHTML = '<span class="intro-cue__mouse" aria-hidden="true"><i></i></span><span>Scroll to enter</span>';
  document.body.appendChild(cue);

  const canvas = renderer.domElement;
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  canvas.classList.add('is-intro');
  let clock = 0, done = false, revealed = false; // clock: since the start; the logo timeline runs at clock - OFF
  const HOLD = T.fade + OFF; // the timeline stops at the lockup and the logo floats there
  let idle = 0, held = 0, wash = -1; // idle: float time; held: time at the hold; wash: 0 = exit asked (-1 = not yet)
  const go = () => { if (wash < 0 && clock >= HOLD && held > 0.5) { wash = 0; cue.classList.remove('is-on'); } };
  const skip = () => { if (clock < HOLD) clock = HOLD; else go(); };
  const onKey = (e) => { if (['ArrowDown', 'PageDown', ' ', 'Enter', 'End'].includes(e.key)) { e.preventDefault(); clock < HOLD ? skip() : go(); } else if (clock < HOLD) skip(); };
  const onWheel = (e) => { if (e.deltaY > 0) clock < HOLD ? skip() : go(); };
  let ty = null;
  const onTouchStart = (e) => { ty = e.touches[0].clientY; };
  const onTouchMove = (e) => { if (ty !== null && ty - e.touches[0].clientY > 30) { ty = null; clock < HOLD ? skip() : go(); } };
  window.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  return new Promise((resolve) => {
    const layer = {
      render(r, { dt, size }) {
        const step = Math.min(dt, 1 / 30);
        const speed = import.meta.env.DEV ? (+localStorage.loaderSpeed || 1) : 1; // dev: localStorage.loaderSpeed = 0.1 slows it all down
        clock = Math.min(HOLD, clock + step * speed);
        if (import.meta.env.DEV && typeof window.__loaderAt === "number") clock = Math.min(HOLD, window.__loaderAt); // dev: freeze at a time
        idle += step;
        if (clock >= HOLD) { held += step; if (held > 0.35 && wash < 0) cue.classList.add('is-on'); }
        const t = clock - OFF;
        // ---- the sports ball: each warp is a spring (overshoots its shape and settles, jelly-like), the springs
        // overlap, and the ball wobbles (squash and stretch) as each one lands
        const slot = Math.min(SPORTS.length - 1, Math.floor(clock / SLOT));
        const local = clock - slot * SLOT;
        const arr = ballPos.array;
        arr.set(shapes[0]);
        let pat = 0, squash = 0, tilt = TILT[SPORTS[0]], burst = 0;
        const es = [];
        deltas.forEach((D, k) => {
          const s0 = (k + 1) * SLOT - MORPH.lead, e = elastic((clock - s0) / MORPH.dur);
          es.push(e);
          const bp = (clock - s0 + 0.04) / 0.38; // the particle burst: out and back early in the warp, so each sport holds
          if (bp > 0 && bp < 1) burst += Math.pow(Math.sin(Math.PI * bp), 1.6);
          if (e !== 0) for (let i = 0; i < arr.length; i++) arr[i] += D[i] * e;
          tilt += (TILT[SPORTS[k + 1]] - TILT[SPORTS[k]]) * e;   // the lie springs with the shape
          pat += quint((clock - s0) / (MORPH.dur * 0.55));        // the pattern cross-fades in the first half of the warp
          squash += jiggle(clock - s0) * 0.07;
        });
        ballPos.needsUpdate = true;
        ballGeo.computeVertexNormals();
        const from = Math.min(SPORTS.length - 1, Math.floor(pat));
        ballMat.map = textures[from];
        texMix.uMap2.value = textures[Math.min(SPORTS.length - 1, from + 1)];
        texMix.uMix.value = pat - from;
        const glowOf = (i) => (SPORTS[i] === 'baseball' || SPORTS[i] === 'rugby' ? 0.04 : 0.35); // white leather stays white, not tinted blue
        ballMat.emissiveIntensity = lerp(glowOf(from), glowOf(Math.min(SPORTS.length - 1, from + 1)), pat - from);
        camera.aspect = size.w / size.h;
        // size: the hero N fills ~32% of the height; the lockup logo ~58% of the width (capped by height)
        const visH = 2 * 100 * Math.tan(THREE.MathUtils.degToRad(17.5)), visW = visH * camera.aspect;
        const sHero = Math.min((visH * 0.32) / 28, (visW * 0.62) / 50), // capped by width on portrait phones (the N is ~50 units wide)
          sLock = Math.min((visW * 0.58) / 309, (visH * 0.12) / 28);
        // the ball is as tall as the N will be (the puck's 2.3 diameter = the N's height), so the swap keeps its size
        const BALL = Math.min(visH * 0.15, (sHero * 28 * 1.08) / 2.3);
        const bs = BALL * lerp(0.6, 1, elastic(clock / 0.7));
        const swapped = clock >= SWAP;
        ball.visible = dots ? clock < SWAP + BLOW : !swapped; // the dots stay a moment to blow away
        ball.scale.set(bs * (1 + squash), bs * (1 - squash), bs * (1 + squash));
        ball.rotation.set(0.3 + Math.sin(clock * 1.2) * 0.08, clock * 1.6, tilt); // spins about its own axis; the rugby ball lies on its side
        if (slot === SPORTS.length - 1) { // the puck stands up to face the camera...
          const f = quint(local / (SLOT * 0.8));
          ball.rotation.set(lerp(ball.rotation.x, Math.PI / 2, f), lerp(ball.rotation.y, Math.round(ball.rotation.y / Math.PI) * Math.PI, f), lerp(0.2, 0, f));
        }
        // ...then flips like a coin, speeding up, until it is edge-on at SWAP
        // ...then is tossed like a coin: a small crouch, a hop up and down, spinning ever faster through one and a quarter
        // turns so it comes down edge-on at SWAP still spinning (the N carries that spin on)
        const fp = clamp01((clock - (SWAP - FLIP)) / FLIP);
        pivot.rotation.y = Math.pow(fp, 1.7) * TOSS_TURN;
        const hop = Math.sin(Math.PI * fp), crouch = Math.sin(Math.PI * clamp01((clock - (SWAP - FLIP - 0.12)) / 0.16)) * (fp < 0.2 ? 1 : 0);
        pivot.position.y = hop * BALL * 0.55 - crouch * BALL * 0.06;
        pivot.scale.set(1 + crouch * 0.06, 1 - crouch * 0.08 + hop * 0.04, 1);
        const gFade = clamp01((clock - SWAP) / 0.5);
        glow.visible = gFade < 1;
        const gs = BALL * (3.4 + Math.sin(clock * 2.5) * 0.08 + squash * 2); // breathes, swells on each warp
        glow.scale.set(gs, gs, 1);
        glow.material.opacity = (wireStyle ? 0.22 : dotStyle ? 0.3 : 0.9) * (1 - gFade); // the wireframe keeps only a faint halo, so its lines read

        // ---- background: stays dark, fading out at the end
        const fadeP = clamp01((t - T.fade) / (T.end - T.fade));
        r.setClearColor(C.dark, 1 - fadeP);
        grid.material.color.set(0x8aa0d0);
        grid.material.opacity = 0.07 * (1 - fadeP);
        grid.position.x = Math.sin(clock * 0.4) * 4;

        // ---- whole mark: swings out of the coin flip (from edge-on, same turning direction) on a spring that
        // overshoots and settles, then slides into the wordmark. It starts at the puck's size, so the swap is seamless
        const eN = elastic((clock - SWAP) / 1.0);
        let scale = lerp(1.08, 1, eN) * sHero, x = 0, y = 0;
        const rotY = -Math.PI / 2 * (1 - eN);
        const slideP = quint((t - T.slide) / 0.6);
        if (t >= T.slide) { scale = lerp(sHero, sLock, slideP); x = lerp(0, (NX - LOGO_CX) * sLock, slideP); } // the N sits left of the logo centre
        scale *= 1 + 0.03 * fadeP;
        root.scale.set(scale, -scale, scale);
        // the hold: the logo floats up and down and sways a little
        const fl = clamp01(held / 0.8);
        y += fl * Math.sin(held * 1.4) * visH * 0.02;
        root.position.set(x, y, 0);
        root.rotation.set(fl * Math.sin(held * 1.1) * 0.08, rotY + fl * Math.sin(held * 0.8) * 0.12, 0);

        // ---- the N: one solid blue mark, there from the moment the edge-on puck hands over (no cross-fade)
        nMat.opacity = (swapped ? 1 : 0) * (1 - fadeP);

        // ---- letters ease out from behind the N into the wordmark
        letters.forEach((l) => {
          const d = l.dist / maxDist;
          const p = expoOut((t - T.letters - d * 0.18) / 0.7);
          l.mesh.position.set(-(l.cx - NX) * (1 - p), 0, -8 * (1 - p));
          l.mesh.rotation.set(0, l.side * (1 - p) * 0.35, 0);
          l.mesh.scale.setScalar(lerp(0.7, 1, p));
          l.mesh.material.opacity = clamp01(p * 1.6) * (1 - fadeP);
        });

        // ---- camera: steady, easing in a touch as the logo forms
        const z = 1 + 0.06 * (1 - expoOut((t - T.slide) / 0.9)) * (t >= T.slide ? 1 : 0);
        camera.position.set(0, 0, 100 / z);
        camera.rotation.set(0, 0, 0);
        camera.updateProjectionMatrix();

        if (wire && ball.visible) wire.update(es, pat, size, camera); // after the ball and camera have moved (its far side dims by facing)
        if (dots && ball.visible) dots.update({ es, pat, burst, explode: Math.pow(clamp01((clock - SWAP) / BLOW), 0.6), time: idle,
          ballPx: (BALL * size.h) / visH, dpr: r.getPixelRatio() });
        r.clear();
        r.render(scene, camera);

        // exit: snapshot this frame (same task, so the drawing buffer is still there), give the canvas back to the
        // page, and wash the snapshot away over the live page
        if (!done && wash >= 0) {
          const snap = document.createElement('canvas');
          snap.width = window.innerWidth; snap.height = window.innerHeight;
          snap.getContext('2d').drawImage(canvas, 0, 0, snap.width, snap.height);
          finish();
          // the page reveals under the wash, but the loader resolves (and page scroll unlocks) only once the wash is
          // done and the scroll gesture that opened it has died away, so the page lands at the top of the hero
          let last = performance.now();
          const quiet = () => { last = performance.now(); };
          window.addEventListener('wheel', quiet, { passive: true });
          window.addEventListener('touchmove', quiet, { passive: true });
          const washed = inkWashOut(snap, { duration: 1.5 / (import.meta.env.DEV ? (+localStorage.loaderSpeed || 1) : 1) });
          revealed = true; onReveal?.();
          washed.then(() => new Promise((ok) => {
            const t0 = performance.now();
            const check = () => { const now = performance.now(); if (now - last > 350 || now - t0 > 2000) ok(); else setTimeout(check, 80); };
            check();
          })).then(() => {
            window.removeEventListener('wheel', quiet);
            window.removeEventListener('touchmove', quiet);
            resolve();
          });
        }
      },
    };
    function finish() {
      done = true;
      stage.exclusive = null;
      canvas.classList.remove('is-intro');
      renderer.setClearColor(prevClear, prevAlpha);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      cue.remove();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      textures.forEach((x) => x.dispose()); glowTex.dispose(); wire?.dispose(); dots?.dispose(); ballMat.dispose();
    }
    stage.exclusive = layer;
  });
}
