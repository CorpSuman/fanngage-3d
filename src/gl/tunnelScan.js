// The Why FanNgage tunnel, drawn live: the low-poly tunnel modelled in Blender (`public/why/tunnel/tunnel.glb`, ~1.25k triangles, 25 KB:
// a round-topped arched shell, ribs (not drawn now) and a portal cap), shaded as a dark navy shape (a little lighter in the arch, a soft
// sheen down the floor) with only a few low-opacity perspective lines (`LINES`) down its length (floor edges, the arch's springs, the
// crown) and nothing across it (the arch outlines were removed on request). Lines are hairlines of a fixed on-screen width (`hair()`), so they never break up.
// The model's UVs are in grid units (one cell = 0.8 m): u round the profile (walls 0..2 and 11..13, arch 2..11, floor 13..19).
// The scan pulse follows the scroll: while the page moves a soft ring of light (a faint white core, a wide blue glow round it and a long
// smeared tail, its motion blur) runs down the tunnel, one ring for each step's worth of scroll; when the scroll stops it fades away.
// At rest nothing pulses. The camera walks down the tunnel with the scroll (`frame(walk)`: 0..1 is the tunnel, past 1 is out through
// the far end of the light), so it zooms toward you slower than the content in front of it (the parallax); the pointer turns the view a little.
// Own canvas and context (decoration only).
import * as THREE from 'three';

const LINES = '#5a5468', SCAN = '#7dd3fc';
const LEN = 88;              // the model's length (m); drawn `TILES` times end to end, so there is no end: the lines run on to the vanishing point
const TILES = 4;
const RUNG = 3.2;            // m between the lines across the floor (the path)
const Z0 = 2, Z1 = 76;       // the camera's walk: from near the mouth to just short of the far end; then out through the portal
const EYE = 1.7;
const PULSE_CORE = 0.45, PULSE_W = 0.7, PULSE_HALO = 7.5, PULSE_TAIL = 15;   // intensity of the ring; m: the ring, the glow round it, the smear behind
const PAR = 0.3;             // pointer turn (m of eye offset)

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vW; varying float vD;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`;
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vW; varying float vD;
uniform vec3 uLine, uScan; uniform float uPulseZ, uPulseI, uMode, uW, uHalo, uTail, uCore, uNear;
// a hairline about px pixels wide on screen at x = c, whatever the distance, so it never breaks up
float hair(float x, float c, float px){ float d = abs(x - c) / max(fwidth(x), 1e-5); return 1.0 - smoothstep(px * 0.5, px * 0.5 + 1.0, d); }
// the same, repeated every p (lines across the floor); they thin out where they crowd together in the distance
float hairs(float x, float p, float px){ float w = max(fwidth(x), 1e-5); float d = abs(fract(x / p + 0.5) - 0.5) * p / w; return (1.0 - smoothstep(px * 0.5, px * 0.5 + 1.0, d)) * (1.0 - smoothstep(0.08, 0.3, w / p)); }
uniform float uRung;
void main(){
  float fade = 1.0 - smoothstep(4.0, 110.0, vD);
  if (uMode > 1.5) {                                   // the far end: a faint blue haze, no white light
    float d = length((vW.xy - vec2(0.0, 2.0)) / vec2(2.6, 2.2));
    gl_FragColor = vec4(uScan * 0.16 * exp(-d * d * 1.4) * (0.4 + 0.6 * uNear), 1.0);
    return;
  }
  if (uMode > 0.5) discard;                            // no ribs: the shape alone
  float u = vUv.x, v = vUv.y;
  // the tunnel's shape, shaded: dark navy walls, a little lighter up in the arch, the floor darkest with a soft sheen down its middle
  float arch = smoothstep(2.0, 6.5, u) * (1.0 - smoothstep(6.5, 11.0, u));
  float isFloor = step(13.0, u);
  float sheen = isFloor * exp(-pow((u - 16.0) / 1.6, 2.0));
  vec3 wall = mix(vec3(0.022, 0.030, 0.055), vec3(0.045, 0.060, 0.105), arch);
  wall = mix(wall, vec3(0.008, 0.011, 0.022) + vec3(0.030, 0.045, 0.085) * sheen, isFloor);
  wall *= 0.92;   // even down its length (no pools of light at each arch: they read as rings)
  vec3 col = wall * (0.35 + 0.65 * fade);
  // a few perspective lines down the tunnel: the floor edges, the springs of the arch, the crown, two faint ones between
  float ln = 0.0;
  ln = max(ln, hair(u, 13.0, 1.2) * 0.9); ln = max(ln, hair(u, 19.0, 1.2) * 0.9); ln = max(ln, hair(u, 0.0, 1.2) * 0.9);
  ln = max(ln, hair(u, 2.0, 1.0) * 0.55); ln = max(ln, hair(u, 11.0, 1.0) * 0.55);
  ln = max(ln, hair(u, 6.5, 1.0) * 0.45);
  ln = max(ln, hair(u, 4.2, 0.8) * 0.22); ln = max(ln, hair(u, 8.8, 0.8) * 0.22);
  // (no arch outlines across the tunnel: only the lines down its length, asked for) and lines across the floor, like a path
  float flo = step(13.0, u) * (1.0 - smoothstep(18.7, 19.0, u)) * smoothstep(13.0, 13.3, u);
  ln = max(ln, hairs(vW.z, uRung, 1.0) * 0.65 * flo);
  // the pulse: a ring at uPulseZ running away from us, a wide glow round it and a smeared tail behind
  float behind = uPulseZ - vW.z;
  float core = exp(-pow(behind / uW, 2.0)) * uCore;
  float halo = exp(-pow(behind / uHalo, 2.0));
  float smear = step(0.0, behind) * exp(-behind / uTail) * 0.4;
  float glow = (halo * 0.9 + smear) * uPulseI;
  float lit = (core + halo * 0.35 + smear * 0.8) * uPulseI;
  col += uScan * 0.10 * glow * (0.6 + 0.4 * arch);
  col += uLine * ln * 0.95 * mix(0.25, 1.0, fade);                 // low-opacity lines
  col += uScan * ln * lit * 0.9;
  col += vec3(0.8, 0.93, 1.0) * core * uPulseI * 0.12;
  col *= 1.0 - smoothstep(30.0, 230.0, vD) * 0.8;                    // dimmer in the distance, the lines kept all the way to where they meet
  gl_FragColor = vec4(col, 1.0);
}`;

export function initTunnelGL(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(64, 1, 0.1, LEN * TILES + 20);
  const un = { uLine: { value: new THREE.Color(LINES) }, uScan: { value: new THREE.Color(SCAN) }, uPulseZ: { value: -50 }, uPulseI: { value: 0 },
    uW: { value: PULSE_W }, uHalo: { value: PULSE_HALO }, uTail: { value: PULSE_TAIL }, uCore: { value: PULSE_CORE }, uNear: { value: 0 }, uRung: { value: RUNG } };
  const mk = (mode) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...un, uMode: { value: mode } } });
  const mats = { tunnel: mk(0), ribs: mk(1), cap: mk(2) };
  let ready = false, cap = null;
  (async () => {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    new GLTFLoader().load('/why/tunnel/tunnel.glb', (g) => {
      g.scene.traverse((o) => { if (o.isMesh) { const n = o.name.startsWith('ribs') ? 'ribs' : o.name.startsWith('cap') ? 'cap' : 'tunnel'; o.material = mats[n]; if (n === 'cap') cap = o; } });
      if (cap) cap.visible = false;                    // no end door: the tunnel runs on (copies end to end) into the haze
      scene.add(g.scene);
      for (let k = 1; k < TILES; k++) { const c = g.scene.clone(); c.position.z += LEN * k; c.traverse((o) => { if (o.isMesh && o.name.startsWith('cap')) o.visible = false; }); scene.add(c); }
      ready = true;
    });
  })();

  let W = 0, H = 0, ex = 0, ey = 0, tx = 0, ty = 0, prev = -1, speed = 0, travel = 0, pI = 0;
  window.addEventListener('pointermove', (e) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; }, { passive: true });
  const api = {
    resize(w, h) {
      W = w; H = h; const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    },
    // walk: 0..1 along the tunnel, past 1 out through the portal; t seconds; dt seconds; still: no pulse, no pointer (reduced motion);
    // steps: the scroll position in whole steps (only how far it moves matters: that is what drives the pulse)
    frame(walk, t, dt, still, steps = 0) {
      if (!ready || !W) return;
      const k = 1 - Math.exp(-dt / 0.18); ex += ((still ? 0 : tx) - ex) * k; ey += ((still ? 0 : ty) - ey) * k;
      const z = walk <= 1 ? Z0 + (Z1 - Z0) * Math.max(0, walk) : Z1 + Math.pow(Math.min(1, walk - 1), 1.5) * 70;
      // the pulse follows the scroll: its speed is the scroll's speed; it rises while the page moves and fades away when it stops
      const dp = prev < 0 ? 0 : Math.abs(steps - prev); prev = steps;
      if (dt > 0) speed += ((dp / dt) - speed) * (1 - Math.exp(-dt / 0.09));
      const target = still ? 0 : Math.min(1, Math.max(0, (speed - 0.05) / 0.5));
      pI += (target - pI) * (1 - Math.exp(-dt / (target > pI ? 0.08 : 0.3)));
      travel += dp;
      const q = travel - Math.floor(travel);
      un.uPulseZ.value = z + Math.pow(q, 0.85) * (LEN + 14 - z);
      un.uPulseI.value = pI * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.96 + 0.02)), 0.5);
      un.uNear.value = Math.min(1, Math.max(0, (z - 40) / 36));
      cam.position.set(ex * PAR, EYE - ey * PAR * 0.5, z);
      cam.lookAt(ex * PAR * 0.15, EYE + 0.3 - ey * 0.1, z + 12);
      renderer.render(scene, cam);
    },
    dispose() { renderer.dispose(); },
  };
  return api;
}
