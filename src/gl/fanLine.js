// Decorative lines drawn with scroll from DOM positions: the orbit around the About globe (the Why constellation
// is now the roadmap in src/scroll/roadmap.js). Pixel-width ribbons, so they line up with the HTML.
import * as THREE from 'three';
import { theme } from '../ui/theme.js';

const VERT = /* glsl */ `
attribute float side;
attribute vec2 dir;
attribute float along;
uniform float uWidth;
varying float vAlong;
varying float vSide;
void main() {
  vAlong = along;
  vSide = side;
  vec3 p = position + vec3(dir * side * uWidth * 0.5, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
uniform float uDraw;
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlong;
varying float vSide;
void main() {
  if (vAlong > uDraw) discard;
  float a = smoothstep(1.0, 0.25, abs(vSide));
  gl_FragColor = vec4(uColor, a * uOpacity);
}`;
const TIP_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float core = smoothstep(0.22, 0.12, d);
  float glow = pow(max(0.0, 1.0 - d), 2.2) * 0.55;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.6), (core + glow) * uOpacity);
}`;

// colours as raw sRGB triples (the custom shaders write them straight to the canvas)
const rgb = (hex) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const BLUE = rgb(0x007bff), WHITE = rgb(0xffffff), NIGHT_BLUE = rgb(0x3d9bff);

// ---------- path helpers (points are [x, y] in CSS px, y down) ----------
const bezier = (a, b, c, d, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
          u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
});
const arc = (cx, cy, rx, ry, a0, a1, n = 48, rot = 0) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * (i / n);
  const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
  return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
});
function roundRect(x, y, w, h, r) {
  const P = Math.PI;
  return [
    ...arc(x + r, y + r, r, r, P, P * 1.5, 10),
    ...arc(x + w - r, y + r, r, r, P * 1.5, P * 2, 10),
    ...arc(x + w - r, y + h - r, r, r, 0, P * 0.5, 10),
    ...arc(x + r, y + h - r, r, r, P * 0.5, P, 10),
    [x, y + r],
  ];
}

function ribbonGeometry(pts) {
  const clean = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.25);
  const n = clean.length;
  const pos = new Float32Array(n * 6), dir = new Float32Array(n * 4), side = new Float32Array(n * 2), along = new Float32Array(n * 2);
  const cum = new Float32Array(n);
  const segN = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  for (let i = 0; i < n; i++) {
    if (i > 0) cum[i] = cum[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]);
    const n0 = i > 0 ? segN(clean[i - 1], clean[i]) : null;
    const n1 = i < n - 1 ? segN(clean[i], clean[i + 1]) : null;
    let m = n0 && n1 ? [n0[0] + n1[0], n0[1] + n1[1]] : (n0 || n1);
    const ml = Math.hypot(m[0], m[1]) || 1;
    m = [m[0] / ml, m[1] / ml];
    const ref = n1 || n0;
    const scale = 1 / Math.max(0.35, m[0] * ref[0] + m[1] * ref[1]);
    for (let s = 0; s < 2; s++) {
      const k = i * 2 + s;
      pos.set([clean[i][0], -clean[i][1], 0], k * 3);
      dir.set([m[0] * scale, -m[1] * scale], k * 2);
      side[k] = s ? 1 : -1;
      along[k] = cum[i];
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('dir', new THREE.BufferAttribute(dir, 2));
  g.setAttribute('side', new THREE.BufferAttribute(side, 1));
  g.setAttribute('along', new THREE.BufferAttribute(along, 1));
  g.setIndex(idx);
  return { g, cum, pts: clean, total: cum[n - 1] || 0 };
}

export function createFanLine(stage, { reduced }) {
  const group = new THREE.Group();
  group.renderOrder = 10;
  stage.scene.add(group);
  let strokes = [];
  const intro = { p: reduced ? 1 : 0 };

  const tipMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: TIP_FRAG,
    uniforms: { uColor: { value: BLUE.clone() }, uOpacity: { value: 1 } },
    transparent: true, depthTest: false, depthWrite: false,
  });
  const tips = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), tipMat);
    m.renderOrder = 12;
    m.visible = false;
    stage.scene.add(m);
    return m;
  });

  // a stroke: points in local px; `host` = null for document coordinates or an element (local = its top-left)
  function stroke(pts, { width = 2, host = null, progress, tip = false, opacity = 1 }) {
    const { g, cum, total, pts: clean } = ribbonGeometry(pts);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uWidth: { value: width + 1.4 }, uDraw: { value: 0 }, uColor: { value: BLUE.clone() }, uOpacity: { value: opacity } },
      transparent: true, depthTest: false, depthWrite: false,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 10;
    mesh.frustumCulled = false;
    group.add(mesh);
    let yMin = Infinity, yMax = -Infinity;
    for (const p of clean) { yMin = Math.min(yMin, p[1]); yMax = Math.max(yMax, p[1]); }
    const s = { mesh, mat, cum, total, pts: clean, host, progress, tip, yMin, yMax, p: 0 };
    strokes.push(s);
    return s;
  }

  // progress by the "pen": a line at 62% of the viewport that draws whatever it has passed (doc y0 .. y1)
  const pen = (y0, y1) => ({ scrollY, size }) => {
    const penY = scrollY + size.h * 0.62;
    return Math.min(1, Math.max(0, (penY - y0) / Math.max(1, y1 - y0)));
  };
  // progress for sticky hosts: drawn while the host's chapter scrolls into view
  const entering = (section) => ({ size }) => {
    const r = section.getBoundingClientRect();
    return Math.min(1, Math.max(0, (size.h - r.top) / (size.h * 0.9)));
  };

  function clear() {
    strokes.forEach((s) => { s.mesh.geometry.dispose(); s.mat.dispose(); group.remove(s.mesh); });
    strokes = [];
  }

  function layout({ w }) {
    clear();
    const sy = window.scrollY;
    const doc = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + sy, w: r.width, h: r.height }; };

    // why: the line links 7 points into a constellation
    const dots = [...document.querySelectorAll('[data-line="constellation"] .star__dot')].map((d) => { const r = doc(d); return [r.x + r.w / 2, r.y + r.h / 2]; });
    if (dots.length > 1) stroke(dots, { width: 1.2, opacity: 0.8, progress: pen(dots[0][1] - 80, Math.max(...dots.map((d) => d[1])) + 40) });

    // about: an orbit around the globe
    const gl = document.querySelector('[data-line="orbit"]');
    if (gl) {
      const g = doc(gl);
      const cx = g.x + g.w / 2, cy = g.y + g.h / 2, r = g.w * 0.42;
      stroke(arc(cx, cy, r * 1.28, r * 0.34, Math.PI, Math.PI * 3, 120, -0.32), { width: 1.4, progress: pen(g.y, g.y + g.h * 0.8) });
    }
  }

  function update({ scrollY, size }) {
    const light = theme.light;
    let ti = 0;
    tips.forEach((t) => (t.visible = false));
    for (const s of strokes) {
      let ox = 0, oy = -scrollY;
      if (s.host) {
        const r = s.host.getBoundingClientRect();
        ox = r.left; oy = r.top;
        s.mesh.visible = r.bottom > -60 && r.top < size.h + 60;
      } else {
        s.mesh.visible = s.yMax - scrollY > -60 && s.yMin - scrollY < size.h + 60;
      }
      s.mesh.position.set(ox, -oy, 0);
      s.p = s.progress({ scrollY, size });
      s.mat.uniforms.uDraw.value = s.p >= 1 ? s.total + 10 : s.p * s.total;
      const c = s.mat.uniforms.uColor.value;
      c.copy(NIGHT_BLUE).lerp(BLUE, light);
      if (s.tip && s.mesh.visible && s.p > 0.002 && s.p < 0.998 && ti < tips.length) {
        const d = s.p * s.total;
        let lo = 0, hi = s.cum.length - 1;
        while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (s.cum[mid] < d) lo = mid; else hi = mid; }
        const f = (d - s.cum[lo]) / Math.max(0.001, s.cum[hi] - s.cum[lo]);
        const x = s.pts[lo][0] + (s.pts[hi][0] - s.pts[lo][0]) * f;
        const y = s.pts[lo][1] + (s.pts[hi][1] - s.pts[lo][1]) * f;
        tips[ti].position.set(ox + x, -(oy + y), 0);
        tips[ti].visible = true;
        ti++;
      }
    }
    tipMat.uniforms.uColor.value.copy(NIGHT_BLUE).lerp(BLUE, light);
  }

  return { layout, update };
}
