// The grid room behind the Challenges (after React Bits' GridScan, plain three.js, no React). A box room of fine grid
// lines seen from its open front: the walls, floor and ceiling run back in perspective, the far wall closes it, and the
// floor faintly reflects the room. The eye follows the pointer on a spring, so the room shifts in depth (parallax), and
// where the pointer looks the lines warm to Ngage Blue. No scan pulse, pings, sparks or haze: it is background only,
// very faint, so the cards and text in front stay clear. Drawn straight onto the canvas with the challenges' opacity.
import * as THREE from 'three';
import { pointer } from '../ui/cursor.js';
import { theme } from '../ui/theme.js';
import { groundState } from './hero.js';

const S = {
  opacity: 0.22,     // the whole room (dark theme); the light theme gets lightOpacity
  lightOpacity: 0.16,
  cells: 8,          // rows of cells on the far wall's height
  depth: 3,          // how deep the room is (in screen heights)
  thickness: 1,      // line width in CSS px
  depthFade: 0.6,
  reflection: 0.3,
  shading: 0.6,
  parallax: 1,
  eyeDistance: 1.25,
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uAspect, uPixel, uDepth, uThick, uFade, uReflect, uShade, uLight, uOpacity;
uniform vec3 uEye, uCell, uLineColor, uHoverColor;
uniform vec4 uHover;

// anti-aliased grid line coverage across one axis (fades to its mean where lines get denser than pixels)
float lines(float across, float period, float fa) {
  float u = across / period;
  float du = fa / period;
  float d = abs(fract(u + 0.5) - 0.5) / max(du, 1e-5);
  float cov = clamp(uThick + 0.5 - d, 0.0, 1.0);
  float mean = min(1.0, 2.0 * uThick * du);
  return mix(cov, mean, smoothstep(0.1, 0.4, du));
}
float depthFade(float z) {
  float n = clamp(z / uDepth, 0.0, 1.0);
  return mix(1.0, (exp(-3.0 * n) - 0.0497871) / 0.9502129, uFade);
}
vec3 project(vec3 eye, vec3 o, int face, float plane) {
  vec3 d = o - eye;
  float t = face == 0 ? (plane - o.x) / d.x : (face == 1 ? (plane - o.y) / d.y : (plane - o.z) / d.z);
  return o + d * t;
}
// the ray from o along d meets a side wall (0), the floor or ceiling (1) or the far wall (2)
void trace(vec3 o, vec3 d, out int face, out float plane, out vec3 h) {
  float sx = d.x > 0.0 ? 0.5 * uAspect : -0.5 * uAspect;
  float sy = d.y > 0.0 ? 0.5 : -0.5;
  float tx = abs(d.x) > 1e-6 ? (sx - o.x) / d.x : 1e9;
  float ty = abs(d.y) > 1e-6 ? (sy - o.y) / d.y : 1e9;
  float t = (uDepth - o.z) / d.z;
  face = 2; plane = uDepth;
  if (tx < t) { face = 0; plane = sx; t = tx; }
  if (ty < t) { face = 1; plane = sy; t = ty; }
  h = o + d * t;
}
vec2 faceUv(vec3 h, int face) {
  if (face == 0) return vec2(h.z, h.y + 0.5);
  if (face == 1) return vec2(h.x + 0.5 * uAspect, h.z);
  return vec2(h.x + 0.5 * uAspect, h.y + 0.5);
}
// grid strength at a hit: minor lines and every fourth line a little stronger
float grid(int face, vec2 uv, vec2 foot, float blur) {
  vec2 cell = face == 0 ? uCell.zy : (face == 1 ? uCell.xz : uCell.xy);
  vec2 f = foot * blur;
  float minor = max(lines(uv.x, cell.x, f.x), lines(uv.y, cell.y, f.y));
  float major = max(lines(uv.x, cell.x * 4.0, f.x), lines(uv.y, cell.y * 4.0, f.y));
  return max(minor * 0.75, major) / blur;
}
void over(inout vec4 acc, vec3 color, float alpha) {
  alpha = clamp(alpha, 0.0, 1.0);
  acc = vec4(color * alpha, alpha) + acc * (1.0 - alpha);
}
void main() {
  vec3 p = vec3((vUv.x - 0.5) * uAspect, vUv.y - 0.5, 0.0);
  vec3 d = p - uEye;
  int face; float plane; vec3 h;
  trace(p, d, face, plane, h);
  vec3 hx = project(uEye, p + vec3(uPixel, 0.0, 0.0), face, plane);
  vec3 hy = project(uEye, p + vec3(0.0, uPixel, 0.0), face, plane);
  vec2 uv = faceUv(h, face);
  vec2 ux = faceUv(hx, face) - uv, uy = faceUv(hy, face) - uv;
  vec2 foot = vec2(length(vec2(ux.x, uy.x)), length(vec2(ux.y, uy.y)));
  float fade = depthFade(h.z);
  vec4 color = vec4(0.0);

  // soft shading: corners darker (light theme) or a faint lamp near the front (dark theme)
  vec2 gaps = face == 0 ? vec2(0.5 - abs(h.y), uDepth - h.z)
    : (face == 1 ? vec2(0.5 * uAspect - abs(h.x), uDepth - h.z) : vec2(0.5 * uAspect - abs(h.x), 0.5 - abs(h.y)));
  vec2 crease = 1.0 - exp(-max(gaps, 0.0) / 0.16);
  float occlusion = crease.x * crease.y;
  float lamp = 1.0 / (1.0 + h.z * h.z * 0.9);
  float tilt = face == 1 ? (plane < 0.0 ? 1.1 : 0.85) : (face == 2 ? 0.8 : 1.0);
  over(color, vec3(0.0), ((1.0 - lamp * tilt) * 0.09 + (1.0 - occlusion) * 0.08) * uShade * fade * uLight);
  over(color, vec3(1.0), lamp * tilt * occlusion * 0.11 * uShade * fade * (1.0 - uLight));

  // the floor reflects the room, blurred with distance
  if (face == 1 && plane < 0.0 && uReflect > 0.0) {
    vec3 mirror = vec3(uEye.x, -1.0 - uEye.y, uEye.z);
    vec3 r = h - mirror;
    int face2; float plane2; vec3 h2;
    trace(h, r, face2, plane2, h2);
    vec2 uv2 = faceUv(h2, face2);
    vec2 ux2 = faceUv(project(mirror, hx, face2, plane2), face2) - uv2;
    vec2 uy2 = faceUv(project(mirror, hy, face2, plane2), face2) - uv2;
    vec2 foot2 = vec2(length(vec2(ux2.x, uy2.x)), length(vec2(ux2.y, uy2.y)));
    float travel = length(h2 - h);
    float grazing = 1.0 - normalize(r).y;
    float gain = (0.3 + 0.7 * grazing * grazing * grazing * grazing) * uReflect * exp(-travel * 1.1) * mix(1.0, 0.6, uLight);
    over(color, uLineColor, grid(face2, uv2, foot2, 1.0 + travel * 4.0) * depthFade(h2.z) * gain);
  }

  // the lines, warmed to blue where the pointer looks
  float g = grid(face, uv, foot, 1.0);
  vec3 near = h - uHover.xyz;
  float hover = exp(-dot(near, near) / 0.08) * uHover.w;
  over(color, uLineColor, g * fade);
  over(color, uHoverColor, g * hover * fade * 1.4);
  over(color, uHoverColor, hover * fade * 0.05);

  gl_FragColor = color * uOpacity;
}`;

export function createGridScan(stage, { reduced }) {
  const layer = document.querySelector('.challenges-layer');
  if (!layer) return {};
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      uAspect: { value: 1 }, uPixel: { value: 1 }, uDepth: { value: S.depth }, uThick: { value: 0.5 },
      uFade: { value: S.depthFade }, uReflect: { value: S.reflection }, uShade: { value: S.shading },
      uLight: { value: 0 }, uOpacity: { value: 0 },
      uEye: { value: new THREE.Vector3(0, 0, -S.eyeDistance) }, uCell: { value: new THREE.Vector3(1, 1, 1) },
      uLineColor: { value: new THREE.Color() }, uHoverColor: { value: new THREE.Color(0x007bff) },
      uHover: { value: new THREE.Vector4() },
    },
    transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true,
  });
  mat.blending = THREE.CustomBlending;
  mat.blendSrc = THREE.OneFactor;
  mat.blendDst = THREE.OneMinusSrcAlphaFactor;
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const DARK_LINE = new THREE.Color(0.62, 0.66, 0.74), LIGHT_LINE = new THREE.Color(0.4, 0.43, 0.5);
  const eye = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  const hover = { x: 0, y: 0, z: 0, w: 0, ready: false };
  let size = stage.size, opacity = 0, t = 0;

  const room = () => {
    const aspect = size.w / size.h;
    const cy = 1 / Math.round(S.cells);
    const cx = aspect / Math.max(1, Math.round(aspect / cy));
    const depth = Math.max(cy, Math.round(S.depth / cy) * cy);
    return { aspect, cx, cy, depth };
  };
  // where the ray through screen point (u, v) meets the room (for the hover glow)
  const castRay = (u, v, { aspect, depth }) => {
    const px = (u - 0.5) * aspect, py = v - 0.5;
    const dx = px - eye.x, dy = py - eye.y, dz = S.eyeDistance;
    let k = depth / dz;
    if (Math.abs(dx) > 1e-6) k = Math.min(k, ((dx > 0 ? 0.5 : -0.5) * aspect - px) / dx);
    if (Math.abs(dy) > 1e-6) k = Math.min(k, ((dy > 0 ? 0.5 : -0.5) - py) / dy);
    return { x: px + dx * k, y: py + dy * k, z: dz * k };
  };

  return {
    resize(s) { size = s; },
    update({ dt }) {
      t += dt;
      // shown with the challenges: their opacity (the depth move fades them in) times how much of them is on screen
      const r = layer.getBoundingClientRect();
      const onScreen = clamp01(Math.min(r.bottom / size.h, (size.h - r.top) / size.h, 1));
      // where the stadium lands (desktop), its own floor in the stadium's perspective (hero.js) takes over from the room
      const shown = (parseFloat(getComputedStyle(layer).opacity) || 0) * onScreen * (1 - groundState.on);
      opacity += (shown - opacity) * Math.min(1, dt * 8);
      if (opacity < 0.004) { hover.w = 0; hover.ready = false; return; }

      const rm = room();
      const aim = pointer.active && !reduced && pointer.x > -999;
      // the eye follows the pointer (parallax); without one it drifts slowly
      const nx = aim ? (pointer.x / size.w) * 2 - 1 : (reduced ? 0 : Math.sin(t * 0.21) * 0.2 + Math.sin(t * 0.083 + 1.3) * 0.12);
      const ny = aim ? -((pointer.y / size.h) * 2 - 1) : (reduced ? 0 : Math.sin(t * 0.17 + 2.1) * 0.16);
      eye.tx = nx * S.parallax * 0.22 * rm.aspect;
      eye.ty = ny * S.parallax * 0.22;
      const h = Math.min(dt, 0.05) / 2;
      for (let i = 0; i < 2; i++) {
        eye.vx += ((eye.tx - eye.x) * 42 - eye.vx * 11) * h;
        eye.vy += ((eye.ty - eye.y) * 42 - eye.vy * 11) * h;
        eye.x += eye.vx * h; eye.y += eye.vy * h;
      }
      if (aim) {
        const hit = castRay(pointer.x / size.w, 1 - pointer.y / size.h, rm);
        if (!hover.ready) Object.assign(hover, hit, { ready: true });
        const f = 1 - Math.exp(-dt / 0.08);
        hover.x += (hit.x - hover.x) * f; hover.y += (hit.y - hover.y) * f; hover.z += (hit.z - hover.z) * f;
      }
      hover.w += ((aim ? 1 : 0) - hover.w) * (1 - Math.exp(-dt / 0.25));

      const u = mat.uniforms;
      u.uAspect.value = rm.aspect;
      u.uPixel.value = 1 / (size.h * size.dpr);
      u.uThick.value = S.thickness * size.dpr * 0.5;
      u.uDepth.value = rm.depth;
      u.uCell.value.set(rm.cx, rm.cy, rm.cy);
      u.uEye.value.set(eye.x, eye.y, -S.eyeDistance);
      u.uHover.value.set(hover.x, hover.y, hover.z, hover.w);
      u.uLight.value = theme.light;
      u.uLineColor.value.copy(DARK_LINE).lerp(LIGHT_LINE, theme.light);
      u.uOpacity.value = opacity * (S.opacity + (S.lightOpacity - S.opacity) * theme.light);
    },
    renderPre(r) { if (opacity >= 0.004) r.render(scene, cam); },
  };
}
