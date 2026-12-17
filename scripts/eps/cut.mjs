// cut the paths whose bounding-box centre lies inside a box out of a converted SVG; prints a fitted SVG
import fs from 'fs';
export function paths(file) {
  const s = fs.readFileSync(file, 'utf8');
  return [...s.matchAll(/<path d="([^"]+)" fill="([^"]+)"( fill-rule="evenodd")?\/>/g)].map((m) => {
    const n = m[1].match(/-?\d+(\.\d+)?/g).map(Number); const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return { d: m[1], fill: m[2], eo: !!m[3], bb, cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2 };
  });
}
export function cut(file, [x0, y0, x1, y1], maxSize = 120) {
  const ps = paths(file).filter((p) => p.cx >= x0 && p.cx <= x1 && p.cy >= y0 && p.cy <= y1 && p.bb[2] - p.bb[0] < maxSize && p.bb[3] - p.bb[1] < maxSize);
  const bb = [Math.min(...ps.map((p) => p.bb[0])), Math.min(...ps.map((p) => p.bb[1])), Math.max(...ps.map((p) => p.bb[2])), Math.max(...ps.map((p) => p.bb[3]))];
  return { ps, bb };
}
