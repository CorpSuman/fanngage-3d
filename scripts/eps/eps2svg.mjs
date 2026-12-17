// Minimal Illustrator-EPS (AGM PostScript) to SVG: paths (mo/li/cv/cp), fills (f/ef), rgb/cmyk colour, ]ct transforms,
// gsave/grestore. Clip paths and raster images (transparency flattening) are skipped. Each filled path becomes one <path>.
import fs from 'fs';
const [, , inp, out] = process.argv;
const src = fs.readFileSync(inp, 'latin1');
const a = src.indexOf('%%EndPageSetup'), b = src.indexOf('%%Trailer');
let body = src.slice(a, b).replace(/%%BeginBinary[\s\S]*?%%EndBinary/g, ' ').replace(/<~[\s\S]*?~>/g, ' ');
const lines = body.split(/\r?\n/);
let ctm = [1, 0, 0, 1, 0, 0], stack = [], fill = '#000', d = [], paths = [], nums = [];
const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
const P = (x, y) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]];
const f2 = (v) => +v.toFixed(2);
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
for (const raw of lines) {
  const t = raw.trim().split(/\s+/);
  const op = t[t.length - 1];
  const n = t.slice(0, -1).map(Number);
  if (op === 'mo') { const [x, y] = P(n[0], n[1]); d.push(`M${f2(x)} ${f2(y)}`); }
  else if (op === 'li') { const [x, y] = P(n[0], n[1]); d.push(`L${f2(x)} ${f2(y)}`); }
  else if (op === 'cv') { const q = [P(n[0], n[1]), P(n[2], n[3]), P(n[4], n[5])]; d.push('C' + q.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(' ')); }
  else if (op === 'cp') d.push('Z');
  else if (op === 'rgb') fill = hex(n[0], n[1], n[2]);
  else if (op === 'cmyk') fill = hex((1 - n[0]) * (1 - n[3]), (1 - n[1]) * (1 - n[3]), (1 - n[2]) * (1 - n[3]));
  else if (op === 'f' || op === 'ef') { if (d.length) paths.push(`<path d="${d.join('')}" fill="${fill}"${op === 'ef' ? ' fill-rule="evenodd"' : ''}/>`); d = []; }
  else if (op === 'clp' || op === 'np') d = [];
  else if (op === 'gsave') stack.push([ctm.slice(), fill]);
  else if (op === 'grestore') { const s = stack.pop(); if (s) [ctm, fill] = s; }
  else if (op === ']ct') { const m = raw.match(/\[([^\]]*)\]ct/); if (m) { const v = m[1].trim().split(/\s+/).map(Number); if (v.length === 6) ctm = mul(v, ctm); } }
}
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 450">${paths.join('\n')}</svg>`);
console.log(inp, paths.length, 'paths');
