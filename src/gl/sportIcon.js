// The Multi-sport display in the Why FanNgage tunnel: one glossy 3D icon that morphs its shape from sport to sport
// (football > rugby > ice hockey puck > basketball > baseball). One sphere mesh carries two more shapes, the rugby ball (a long
// ellipsoid, `aRug`/`aRugN`) and the puck (a rounded cylinder, `aPuck`/`aPuckN`), worked out per vertex here; the shader blends between them while each sport's surface (panels,
// seams, stitches, all procedural from the sphere direction) crossfades with it; it squashes a little and spins half a turn
// on each change, then turns slowly while it holds. Lit like a 3D icon: a soft key light, a blue rim, a gloss highlight.
// The list beside it (`.hm__item`, `.hm__mark`) follows. Own small canvas `.hm__3d`, drawn only while its step shows.
import * as THREE from 'three';

const HOLD = 2.2, MOVE = 1.0;     // s: each sport holds, then morphs into the next
const PUCK_R = 1.18, PUCK_H = 0.4, PUCK_N = 8;   // the puck: radius, half height, roundness of its edge (higher = sharper)
const RUG_A = 1.45, RUG_B = 0.86;  // the rugby ball: half length, half width
const SHAPE = [0, 1, 2, 0, 0];     // each sport's shape: 0 ball, 1 rugby, 2 puck
const TILT = 0.42;                // seen a little from above, so the puck's top face shows

const VERT = /* glsl */ `
attribute vec3 aPuck, aPuckN, aRug, aRugN;
uniform vec2 uWf, uWt; uniform float uMix, uSquash;      // shape weights (rugby, puck) of the sport we leave and the one we morph to
varying vec3 vDir, vN, vV;
void main(){
  vec3 d = normalize(position);
  vec2 w = mix(uWf, uWt, uMix);
  vec3 pos = (d * (1.0 - w.x - w.y) + aRug * w.x + aPuck * w.y) * (1.0 - uSquash);
  vec3 n = normalize(d * (1.0 - w.x - w.y) + aRugN * w.x + aPuckN * w.y);
  vDir = d; vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0); vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
precision highp float;
varying vec3 vDir, vN, vV;
uniform float uFrom, uTo, uMix;
uniform vec3 uC[32];
float line(float x, float w){ float f = fwidth(x); return 1.0 - smoothstep(w - f, w + f, abs(x)); }
// each sport's surface: rgb + gloss (a)
vec4 sport(float i, vec3 d){
  if (i < 0.5) {                                        // football: dark pentagons, white hexagons, fine seams
    float b1 = -2.0, b2 = -2.0; int k1 = 0;
    for (int k = 0; k < 32; k++) { float t = dot(d, uC[k]) + (k < 12 ? 0.0 : 0.012); if (t > b1) { b2 = b1; b1 = t; k1 = k; } else if (t > b2) b2 = t; }
    vec3 c = k1 < 12 ? vec3(0.05, 0.12, 0.26) : vec3(0.93, 0.95, 0.98);
    c = mix(c, vec3(0.35, 0.40, 0.48), line(b1 - b2, 0.008));
    return vec4(c, 0.8);
  }
  if (i < 1.5) {                                        // rugby: white, four long panels, a blue band near each end, laces on top
    float a = atan(d.z, d.y);
    vec3 c = vec3(0.95, 0.96, 0.98);
    c = mix(c, vec3(0.62, 0.67, 0.75), line(sin(2.0 * a) * sqrt(max(0.0, 1.0 - d.x * d.x)), 0.012));
    c = mix(c, vec3(0.0, 0.45, 1.0), smoothstep(0.03, 0.0, abs(abs(d.x) - 0.62) - 0.05));
    float lace = step(abs(d.x), 0.3) * step(0.0, d.y) * line(a, 0.05) * step(fract(d.x * 14.0), 0.5);
    c = mix(c, vec3(0.06, 0.12, 0.25), lace);
    return vec4(c, 0.7);
  }
  if (i < 2.5) {                                        // puck: black rubber, a thin blue ring round its top and bottom faces
    vec3 c = vec3(0.035, 0.04, 0.05);
    c = mix(c, vec3(0.0, 0.48, 1.0), line(abs(d.y) - 0.45, 0.02));
    return vec4(c, 1.0);
  }
  if (i < 3.5) {                                        // basketball: orange, dark seams
    float s = min(min(abs(d.x), abs(d.y)), abs(abs(d.z) - 0.6 - 0.32 * d.y * d.y));
    vec3 c = mix(vec3(0.96, 0.44, 0.08), vec3(0.10, 0.04, 0.02), line(s, 0.02));
    return vec4(c, 0.55);
  }
  // baseball: white, a saddle-shaped seam with blue stitches either side of it
  float g = d.z - 0.9 * (d.x * d.x - d.y * d.y);
  float ang = atan(d.y, d.x) + atan(d.z, length(d.xy));
  float st = step(fract(ang * 9.0), 0.45);
  vec3 c = vec3(0.95, 0.96, 0.98);
  c = mix(c, vec3(0.70, 0.74, 0.80), line(g, 0.012));
  c = mix(c, vec3(0.0, 0.45, 1.0), st * (line(g - 0.06, 0.016) + line(g + 0.06, 0.016)));
  return vec4(c, 0.7);
}
void main(){
  vec4 s = mix(sport(uFrom, vDir), sport(uTo, vDir), smoothstep(0.25, 0.75, uMix));
  vec3 N = normalize(vN), V = normalize(vV);
  vec3 L = normalize(vec3(-0.5, 0.8, 0.6)), R = normalize(vec3(0.7, 0.1, -0.7));
  float dif = max(dot(N, L), 0.0), wrap = max(dot(N, L) * 0.5 + 0.5, 0.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 70.0) * s.a;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 col = s.rgb * (0.22 + 0.55 * dif + 0.25 * wrap) + vec3(0.02, 0.05, 0.12);
  col += vec3(1.0) * spec * 0.9;
  col += vec3(0.2, 0.55, 1.0) * (fres * 0.65 + pow(max(dot(N, R), 0.0), 3.0) * 0.4);
  gl_FragColor = vec4(col, 1.0);
}`;

export function initSportIcon(reduced) {
  const cv = document.querySelector('.hm__3d'); if (!cv) return;
  const svg = cv.parentElement.querySelector('svg');
  const items = [...svg.querySelectorAll('.hm__item')], mark = svg.querySelector('.hm__mark');
  const step = cv.closest('.tstep');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  cam.position.set(0, 0.06, 8.6);

  // the sphere, and for every vertex its place and normal on the puck (a superellipsoid cylinder: (r/R)^n + (y/H)^n = 1)
  const geo = new THREE.SphereGeometry(1, 128, 96);
  const P = geo.attributes.position, n = P.count, puck = new Float32Array(n * 3), puckN = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const r = Math.hypot(v.x, v.z), f = Math.pow(Math.pow(r / PUCK_R, PUCK_N) + Math.pow(Math.abs(v.y) / PUCK_H, PUCK_N), 1 / PUCK_N);
    const x = v.x / f, y = v.y / f, z = v.z / f, rr = Math.max(1e-6, Math.hypot(x, z));
    puck.set([x, y, z], i * 3);
    const gr = Math.pow(rr / PUCK_R, PUCK_N - 1) / PUCK_R, gy = Math.pow(Math.abs(y) / PUCK_H, PUCK_N - 1) / PUCK_H * Math.sign(y);
    const nn = new THREE.Vector3(gr * x / rr, gy, gr * z / rr).normalize();
    puckN.set([nn.x, nn.y, nn.z], i * 3);
  }
  const rug = new Float32Array(n * 3), rugN = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).normalize();
    rug.set([v.x * RUG_A, v.y * RUG_B, v.z * RUG_B], i * 3);
    const nn = new THREE.Vector3(v.x / RUG_A, v.y / RUG_B, v.z / RUG_B).normalize();
    rugN.set([nn.x, nn.y, nn.z], i * 3);
  }
  geo.setAttribute('aRug', new THREE.BufferAttribute(rug, 3));
  geo.setAttribute('aRugN', new THREE.BufferAttribute(rugN, 3));
  geo.setAttribute('aPuck', new THREE.BufferAttribute(puck, 3));
  geo.setAttribute('aPuckN', new THREE.BufferAttribute(puckN, 3));

  // the football's 32 panel centres: 12 pentagons (icosahedron vertices) then 20 hexagons (dodecahedron vertices)
  const ph = (1 + Math.sqrt(5)) / 2, C = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) C.push([0, a, b * ph], [a, b * ph, 0], [b * ph, 0, a]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) C.push([a, b, c]); C.push([0, a * ph, b / ph], [a / ph, 0, b * ph], [a * ph, b / ph, 0]); }
  const un = { uFrom: { value: 0 }, uTo: { value: 1 }, uMix: { value: 0 }, uWf: { value: new THREE.Vector2() }, uWt: { value: new THREE.Vector2() }, uSquash: { value: 0 },
    uC: { value: C.map((c) => new THREE.Vector3(...c).normalize()) } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: un }));
  mesh.rotation.x = TILT; scene.add(mesh);

  let W = 0, raf = 0, shown = false, cur = -1;
  const t0 = performance.now();
  const size = () => {
    W = cv.offsetWidth; const h = cv.offsetHeight; if (!W || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, h, false);
    cam.aspect = W / h; cam.updateProjectionMatrix();
  };
  const ease = (e) => (e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2);
  const setItem = (s) => {
    if (s === cur) return; cur = s;
    items.forEach((g, i) => g.classList.toggle('is-on', i === s));
    if (mark) mark.style.transform = `translateY(${s * 30}px)`;
  };
  const draw = (now) => {
    raf = 0;
    const again = () => { if (shown && !reduced) raf = requestAnimationFrame(draw); };
    if (step && step.style.visibility === 'hidden') return again();
    if (!W) size(); if (!W) return again();
    const t = reduced ? HOLD * 0.4 : (now - t0) / 1000, cyc = HOLD + MOVE;
    const k = Math.floor(t / cyc), u = t - k * cyc, from = k % 5, to = (k + 1) % 5;
    const m = u < HOLD ? 0 : ease((u - HOLD) / MOVE);
    un.uFrom.value = from; un.uTo.value = to; un.uMix.value = m;
    const wt = (i) => [SHAPE[i] === 1 ? 1 : 0, SHAPE[i] === 2 ? 1 : 0];
    un.uWf.value.set(...wt(from)); un.uWt.value.set(...wt(to));
    un.uSquash.value = 0.12 * Math.sin(Math.PI * m);
    setItem(m > 0.5 ? to : from);
    mesh.rotation.y = t * 0.5 + (k + m) * Math.PI;     // turns slowly; half a turn more on each change
    mesh.rotation.z = Math.sin(t * 0.8) * 0.06;
    renderer.render(scene, cam);
    again();
  };
  new IntersectionObserver(([en]) => { shown = en.isIntersecting; if (shown && !raf) raf = requestAnimationFrame(draw); }).observe(step || cv);
  window.addEventListener('resize', () => { W = 0; if (!raf) raf = requestAnimationFrame(draw); });
}
