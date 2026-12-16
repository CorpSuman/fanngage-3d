// The wireframe sports ball for the loader's "wire" style (src/gl/logoLoader.js): a latitude / longitude grid plus each
// sport's own seam lines (football panel edges, baseball figure-of-eight, rugby seams and laces, basketball lines,
// puck rims), all in Ngage Blue. Every line point warps with the same elastic shape springs as the solid ball, so the
// wireframe morphs football > baseball > rugby > basketball > puck; each sport's seams fade in as it forms.
// Hidden lines: the solid ball draws depth only (an occluder), so the back of the wireframe shows only faintly.
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

const BLUE = 0x007bff;
const BLUE_RGB = new THREE.Color(BLUE).toArray(); // linear (vertex colours are linear in three)
const TAU = Math.PI * 2;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU)); // closed polyline
const sph = (th, ph) => [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
const latRing = (y, n = 128) => { const r = Math.sqrt(Math.max(0, 1 - y * y)); return loop(n, (t) => [r * Math.cos(t), y, r * Math.sin(t)]); };

// the grid: 11 latitudes and 16 meridians
function gridLines() {
  const out = [];
  for (let k = 1; k < 12; k++) out.push(latRing(Math.cos((k / 12) * Math.PI), 96));
  for (let m = 0; m < 16; m++) { const ph = (m / 16) * TAU; out.push(Array.from({ length: 49 }, (_, i) => sph((i / 48) * Math.PI, ph))); }
  return out;
}

// each sport's seams, as polylines on the unit sphere
function footballLines() { // the truncated icosahedron's 90 edges, bent onto the sphere
  const P = (1 + Math.sqrt(5)) / 2, base = [[0, 1, 3 * P], [1, 2 + P, 2 * P], [P, 2, 2 * P + 1]], vs = [];
  for (const b of base) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const v = [b[0] * sx, b[1] * sy, b[2] * sz];
    for (const p of [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]]) if (!vs.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6)) vs.push(p);
  }
  const out = [];
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
    const a = vs[i], b = vs[j];
    if (Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) > 1e-6) continue;
    out.push(Array.from({ length: 7 }, (_, k) => unit([a[0] + (b[0] - a[0]) * (k / 6), a[1] + (b[1] - a[1]) * (k / 6), a[2] + (b[2] - a[2]) * (k / 6)])));
  }
  return out;
}
function baseballLines() { // the figure-of-eight seam, with its V stitches either side
  const b = 0.28, a = 1 - b, r2 = 2 * Math.sqrt(a * b), N = 240;
  const at = (t) => [a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), r2 * Math.sin(2 * t)];
  const out = [loop(N, at)];
  for (let i = 0; i < 64; i++) { // V stitches: from either side back to the seam
    const t = (i / 64) * TAU, p = at(t), q = at(t + 0.01), tan = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const nrm = unit([p[1] * tan[2] - p[2] * tan[1], p[2] * tan[0] - p[0] * tan[2], p[0] * tan[1] - p[1] * tan[0]]);
    const back = (s) => unit([p[0] + nrm[0] * 0.07 * s - tan[0] * 0.05, p[1] + nrm[1] * 0.07 * s - tan[1] * 0.05, p[2] + nrm[2] * 0.07 * s - tan[2] * 0.05]);
    out.push([back(1), p, back(-1)]);
  }
  return out;
}
function rugbyLines() { // four seams pole to pole (the long axis is y) and a row of laces
  const out = [0, 1, 2, 3].map((m) => Array.from({ length: 65 }, (_, i) => sph((i / 64) * Math.PI, (m / 4) * TAU + Math.PI / 4)));
  const lace = Math.PI / 2;
  out.push(Array.from({ length: 33 }, (_, i) => sph(0.34 * Math.PI + (i / 32) * 0.32 * Math.PI, lace)));
  for (let i = 0; i < 8; i++) { const th = 0.36 * Math.PI + (i / 7) * 0.28 * Math.PI; out.push([sph(th, lace - 0.13), sph(th, lace + 0.13)]); }
  return out;
}
function basketballLines() { // two great circles and the two curved side lines
  const r = Math.sqrt(1 - 0.62 * 0.62);
  return [loop(160, (t) => [Math.cos(t), 0, Math.sin(t)]), loop(160, (t) => [0, Math.cos(t), Math.sin(t)]),
    loop(120, (t) => [0.62, r * Math.cos(t), r * Math.sin(t)]), loop(120, (t) => [-0.62, r * Math.cos(t), r * Math.sin(t)])];
}
function puckLines() { // the two rims and rings on each face (directions that land there on the puck's flat cylinder)
  const ys = [0.299, 0.39, 0.585, 0.8, 0.15, 0];
  return ys.flatMap((y) => (y ? [latRing(y), latRing(-y)] : [latRing(0)]));
}

// each sport's seams, in the SPORTS order (also used by the particle ball, src/gl/particleBall.js)
export const SEAM_LINES = [footballLines, baseballLines, rugbyLines, basketballLines, puckLines];

// polylines -> point list + segment pairs (indices into the points)
function pack(lines) {
  const pts = [], pairs = [];
  for (const l of lines) { const o = pts.length; l.forEach((p) => pts.push(p)); for (let i = 0; i + 1 < l.length; i++) pairs.push(o + i, o + i + 1); }
  return { base: Float32Array.from(pts.flat()), pairs };
}

export function createWireBall({ sports, sportShape }) {
  const group = new THREE.Group();
  // per point: its shape in every sport, and the change per warp
  const prep = (P) => {
    const shapes = sports.map((n) => { const a = new Float32Array(P.base.length); for (let i = 0; i < a.length; i += 3) a.set(sportShape(n, P.base[i], P.base[i + 1], P.base[i + 2]), i); return a; });
    return { ...P, shapes, deltas: shapes.slice(1).map((B, k) => B.map((v, i) => v - shapes[k][i])), out: new Float32Array(P.base.length) };
  };
  const morph = (P, es) => { P.out.set(P.shapes[0]); es.forEach((e, k) => { if (e) { const D = P.deltas[k]; for (let i = 0; i < D.length; i++) P.out[i] += D[i] * e; } }); };

  // the grid: thin lines, front bright, back faint (drawn without the depth test)
  const grid = prep(pack(gridLines()));
  const gridGeo = new THREE.BufferGeometry();
  const gridPos = new THREE.BufferAttribute(new Float32Array(grid.base.length), 3);
  gridGeo.setAttribute('position', gridPos);
  gridGeo.setIndex(grid.pairs);
  const front = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  const back = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  front.renderOrder = 2; back.renderOrder = 1;
  group.add(back, front);

  // the seams: thick lines (screen px), one set per sport, faded by how much that sport has formed
  const seamSets = SEAM_LINES.map((f) => {
    const P = prep(pack(f()));
    const geo = new LineSegmentsGeometry();
    geo.setPositions(new Float32Array(P.pairs.length * 3));
    geo.setColors(new Float32Array(P.pairs.length * 3));
    // no depth test: the far side is dimmed by facing instead (see update), which reads cleaner than a depth mask
    const mat = new LineMaterial({ color: 0xffffff, vertexColors: true, linewidth: 3, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    const line = new LineSegments2(geo, mat);
    line.renderOrder = 3;
    line.frustumCulled = false;
    group.add(line);
    return { P, geo, mat, line };
  });
  front.frustumCulled = back.frustumCulled = false;

  return {
    group,
    // es: each warp's spring value (0..1, overshooting); pat: the pattern position (0 = football .. 4 = puck);
    // size: the canvas size in CSS px (the thick lines' width is in px)
    update(es, pat, size, camera, fade = 1) {
      group.updateWorldMatrix(true, false);
      const cam = group.worldToLocal(camera.position.clone());
      morph(grid, es);
      gridPos.array.set(grid.out); gridPos.needsUpdate = true;
      front.material.opacity = 0.55 * fade; back.material.opacity = 0.1 * fade;
      seamSets.forEach((s, i) => {
        const w = Math.max(0, 1 - Math.abs(pat - i));
        s.line.visible = w > 0.01;
        if (!s.line.visible) return;
        morph(s.P, es);
        const arr = s.geo.attributes.instanceStart.data.array, pr = s.P.pairs, o = s.P.out;
        for (let j = 0; j < pr.length; j++) { const k = pr[j] * 3; arr[j * 3] = o[k]; arr[j * 3 + 1] = o[k + 1]; arr[j * 3 + 2] = o[k + 2]; }
        s.geo.attributes.instanceStart.data.needsUpdate = true;
        // facing: a segment whose outward direction (from the centre) turns away from the camera is on the far side
        const col = s.geo.attributes.instanceColorStart.data.array;
        for (let j = 0; j < pr.length; j += 2) {
          const a = pr[j] * 3, b = pr[j + 1] * 3;
          const mx = (o[a] + o[b]) / 2, my = (o[a + 1] + o[b + 1]) / 2, mz = (o[a + 2] + o[b + 2]) / 2, ml = Math.hypot(mx, my, mz) || 1;
          const vx = cam.x - mx, vy = cam.y - my, vz = cam.z - mz, vl = Math.hypot(vx, vy, vz) || 1;
          const f = (mx * vx + my * vy + mz * vz) / (ml * vl);
          const v = Math.min(1, Math.max(0, (f + 0.02) / 0.16)), k = 0.13 + 0.87 * v * v * (3 - 2 * v);
          const r = BLUE_RGB[0] * k, g = BLUE_RGB[1] * k, bl = BLUE_RGB[2] * k;
          col.set([r, g, bl, r, g, bl], j * 3);
        }
        s.geo.attributes.instanceColorStart.data.needsUpdate = true;
        s.mat.opacity = w * fade;
        s.mat.resolution.set(size.w, size.h);
      });
    },
    dispose() { gridGeo.dispose(); front.material.dispose(); back.material.dispose(); seamSets.forEach((s) => { s.geo.dispose(); s.mat.dispose(); }); },
  };
}
