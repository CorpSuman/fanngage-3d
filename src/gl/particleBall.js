// The particle sports ball for the loader's "particles" style (src/gl/logoLoader.js): a shell of soft Ngage Blue dots
// plus brighter dots along each sport's seams (the same seam lines as the wireframe style, src/gl/wireBall.js). Every
// dot morphs with the same elastic shape springs as the solid ball; on each sport change the dots burst outward and
// swirl, then pull back into the new shape, and that sport's seams light up. When the puck lands edge-on and the N
// takes over, the dots blow away and fade. The far side shows faintly (dimmed by facing). One draw call (THREE.Points),
// the morph runs on the GPU.
import * as THREE from 'three';
import { SEAM_LINES } from './wireBall.js';

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const rand = (() => { let a = 77; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();

// an even shell of dots on the unit sphere
function fibonacci(n) {
  const out = [], g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), t = g * i; out.push([r * Math.cos(t), y, r * Math.sin(t)]); }
  return out;
}
// dots spaced evenly along polylines
function along(lines, step) {
  const out = [];
  for (const l of lines) {
    let s = 0;
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i], b = l[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (; s < len; s += step) { const f = s / len; out.push(unit([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f])); }
      s -= len;
    }
  }
  return out;
}

const vertexShader = /* glsl */ `
  uniform float uE[4];      // each warp's spring value
  uniform float uBurst;     // 0..~1: how far the dots fly out during a sport change
  uniform float uExplode;   // 0..1: the dots blow away at the hand-over to the N
  uniform float uPat;       // pattern position (0 = football .. 4 = puck): which seams are lit
  uniform float uTime, uSize, uFade;
  attribute vec3 aS1, aS2, aS3, aS4;
  attribute vec4 aSeed;     // xyz: a random direction, w: how far this dot flies (0.3..1)
  attribute vec2 aInfo;     // x: seam set (-1 = the shell), y: a random phase
  varying float vA, vHot;
  void main() {
    vec3 p = position + (aS1 - position) * uE[0] + (aS2 - aS1) * uE[1] + (aS3 - aS2) * uE[2] + (aS4 - aS3) * uE[3];
    float b = uBurst * aSeed.w;
    // swirl round the ball's own axis, and fly out along a scattered direction
    float a = b * 1.8 * aSeed.x, c = cos(a), s = sin(a);
    p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
    vec3 dir = normalize(normalize(p + 1e-5) * 1.3 + aSeed.xyz);
    p += dir * (b * 0.75 + uExplode * (1.2 + 2.6 * aSeed.w));
    p += aSeed.xyz * 0.012 * sin(uTime * 2.3 + aInfo.y); // a faint shimmer at rest
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec3 ctr = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float face = dot(normalize(wp.xyz - ctr), normalize(cameraPosition - wp.xyz));
    bool shell = aInfo.x < 0.0;
    float w = shell ? 0.6 : max(0.0, 1.0 - abs(uPat - aInfo.x));
    vA = w * mix(0.16, 1.0, smoothstep(-0.15, 0.25, face)) * uFade * (1.0 - uExplode);
    vHot = clamp(b * 1.6 + uExplode, 0.0, 1.0);
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = vA < 0.004 ? 0.0 : uSize * (shell ? 1.0 : 1.45) * (1.0 + 0.5 * vHot) * (100.0 / -mv.z);
  }`;
const fragmentShader = /* glsl */ `
  uniform vec3 uColor, uHot;
  varying float vA, vHot;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float k = 1.0 - r; k *= k;
    gl_FragColor = vec4(mix(uColor, uHot, vHot * 0.55 + (1.0 - r) * 0.2), k * vA * 1.6);
  }`;

export function createParticleBall({ sports, sportShape }) {
  // the dots: the shell, then each sport's seams
  const dots = fibonacci(3400).map((p) => [p, -1]);
  SEAM_LINES.forEach((f, i) => along(f(), 0.032).forEach((p) => dots.push([p, i])));
  const n = dots.length;
  const geo = new THREE.BufferGeometry();
  const shapes = sports.map(() => new Float32Array(n * 3));
  const seed = new Float32Array(n * 4), info = new Float32Array(n * 2);
  dots.forEach(([p, set], i) => {
    sports.forEach((name, k) => shapes[k].set(sportShape(name, p[0], p[1], p[2]), i * 3));
    const d = unit([rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1]);
    seed.set([d[0], d[1], d[2], 0.3 + 0.7 * rand()], i * 4);
    info.set([set, rand() * 6.283], i * 2);
  });
  geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  shapes.slice(1).forEach((s, k) => geo.setAttribute(`aS${k + 1}`, new THREE.BufferAttribute(s, 3)));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 2));
  const mat = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: {
      uE: { value: [0, 0, 0, 0] }, uBurst: { value: 0 }, uExplode: { value: 0 }, uPat: { value: 0 }, uTime: { value: 0 },
      uSize: { value: 3 }, uFade: { value: 1 },
      // the shader writes these to the screen as they are (no colour-space step), so they hold the sRGB values:
      uColor: { value: new THREE.Color().setRGB(0, 123 / 255, 1) },        // the exact Ngage Blue
      uHot: { value: new THREE.Color().setRGB(109 / 255, 180 / 255, 1) }, // the lighter blue the dots flare to as they fly
    },
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;

  return {
    group: points,
    // es: the warp springs; pat: pattern position; burst: the sport-change scatter; explode: 0..1 at the hand-over;
    // ballPx: the ball's radius on screen in CSS px (dot size follows it); dpr: the pixel ratio
    update({ es, pat, burst, explode, time, ballPx, dpr, fade = 1 }) {
      const u = mat.uniforms;
      for (let k = 0; k < 4; k++) u.uE.value[k] = es[k] || 0;
      u.uBurst.value = burst; u.uExplode.value = explode; u.uPat.value = pat; u.uTime.value = time; u.uFade.value = fade;
      // dot size in device px at the camera distance (100): ~2.4 px on a ball 110 px across, smaller on a small ball
      u.uSize.value = 2.4 * dpr * Math.min(1.25, Math.max(0.6, ballPx / 110));
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
