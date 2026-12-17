// Why FanNgage, Sports Expertise: one isometric pitch (after the client's Freepik isometric sports composition: a layered slab,
// glowing wire goals) that morphs from sport to sport: football > rugby > ice hockey > basketball. The slab changes its size, corner
// rounding and surface colour; the old markings draw themselves back and the new ones draw in; goals / posts / hoops sink into the
// floor and the next ones rise; the old players go and the new ones appear in their places (no movement, asked for). The players are the client's vectors (sportFigures.js, blue duotone, headsets removed), all at one size (`FIG_S`), placed
// so they never overlap each other or a goal. `pitchArt()` is the SVG (inside the hud, viewBox 360 x 230), `initSportPitch()` runs
// it (JS, only while the step is on screen). Reduced motion: football, still.
import { FIGS } from './sportFigures.js';

const T = 3.4;          // s per sport
const MORPH = 1.0;      // s the slab takes to change shape
const FIG_S = 0.44;     // every player at this scale (the figures are 100 units tall)
const CX = 176, CY = 110, K = 0.866, SC = 1.3;   // SC: the whole scene's scale (floor units > px)
const I = (x, y, z = 0) => [CX + (x - y) * K * SC, CY + ((x + y) * 0.5 - z) * SC];
const f = (v) => v.toFixed(1);
const ln = (...p) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * (3 - 2 * t);
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t))).join(',') + ')';
const circ = (cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * (i / n); return I(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
});

// a goal on the end line x, opening inward, the net going out by d (s = which end)
const goal = (x, s, w, h, d) => ln(I(x, -w), I(x, -w, h), I(x, w, h), I(x, w)) + ln(I(x, -w, h), I(x + s * d, -w, h * 0.7), I(x + s * d, w, h * 0.7), I(x, w, h)) +
  ln(I(x + s * d, -w, h * 0.7), I(x + s * d, -w)) + ln(I(x + s * d, w, h * 0.7), I(x + s * d, w));

// each sport: the slab (half sizes, corner radius, surface), its markings (separate strokes, drawn on), its structures at
// each end (rise from the floor by g) and its players [figure, x, y on the floor, flip, ball]
export const SPORTS = [
  { name: 'FOOTBALL', tx: 88, ty: 52, r: 0, surf: '#12305e',
    marks: (tx, ty) => [ln(I(0, -ty), I(0, ty)), ln(...circ(0, 0, ty * 0.26)),
      ...[-1, 1].map((s) => ln(I(s * tx, -ty * 0.5), I(s * tx * 0.72, -ty * 0.5), I(s * tx * 0.72, ty * 0.5), I(s * tx, ty * 0.5)))],
    ends: (tx, ty, g) => [-1, 1].map((s) => ['w', goal(s * (tx - 3), s, ty * 0.3, 18 * g, 8 * g)]),
    players: [['football', 2, -10, 1, 'football'], ['runner', 55, -39, -1], ['stance', -60, -11, 1], ['stance', 65, 38, -1]] },
  { name: 'RUGBY', tx: 94, ty: 48, r: 0, surf: '#11335f',
    marks: (tx, ty) => [0, -0.45, 0.45, -0.8, 0.8].map((u) => ln(I(u * tx, -ty), I(u * tx, ty))),
    ends: (tx, ty, g) => [-1, 1].map((s) => { const x = s * tx * 0.8, h = 40 * g, c = 13 * g;
      return ['w', ln(I(x, -10), I(x, -10, h)) + ln(I(x, 10), I(x, 10, h)) + ln(I(x, -10, c), I(x, 10, c))]; }),
    players: [['rugby', -21, 7, -1, 'rugby'], ['runner', 2, -28, 1], ['stance', 68, 28, -1], ['point', 67, -38, -1]] },
  { name: 'ICE HOCKEY', tx: 88, ty: 50, r: 22, surf: '#1c4179',
    marks: (tx, ty) => [ln(I(0, -ty), I(0, ty)), ...[-0.33, 0.33, -0.8, 0.8].map((u) => ln(I(u * tx, -ty), I(u * tx, ty))), ln(...circ(0, 0, ty * 0.3)),
      ...[-1, 1].map((s) => ln(...circ(s * tx * 0.8, 0, 8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 12)))],
    ends: (tx, ty, g) => [-1, 1].map((s) => ['w', goal(s * tx * 0.8, s, 10, 13 * g, 7 * g)]),
    players: [['hockey', -17, -11, 1], ['hockey2', 55, -43, -1], ['hockey2', 64, 41, -1]] },
  { name: 'BASKETBALL', tx: 82, ty: 48, r: 0, surf: '#173c70',
    marks: (tx, ty) => [ln(I(0, -ty), I(0, ty)), ln(...circ(0, 0, ty * 0.3)),
      ...[-1, 1].map((s) => ln(I(s * tx, -ty * 0.3), I(s * tx * 0.64, -ty * 0.3), I(s * tx * 0.64, ty * 0.3), I(s * tx, ty * 0.3))),
      ...[-1, 1].map((s) => ln(...circ(s * tx * 0.9, 0, ty * 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 20)))],
    ends: (tx, ty, g) => [-1, 1].flatMap((s) => { const x = s * (tx - 1), b = x - s * 6, h = g;
      return [['w', ln(I(x, 0), I(x, 0, 38 * h), I(b, 0, 38 * h)) + ln(I(b, -9, 30 * h), I(b, 9, 30 * h), I(b, 9, 42 * h), I(b, -9, 42 * h), I(b, -9, 30 * h))],
        ['h', ln(...circ(b - s * 6, 0, 5 * Math.max(h, 0.01), 0, Math.PI * 2, 14).map(([px, py]) => [px, py - 31 * h * SC]))]]; }),
    players: [['basketball', 18, -10, 1, 'basketball'], ['stance', -18, 41, 1], ['point', -60, -38, 1]] },
];
const MARKS = 6, ENDS = 4;

const BALL = {   // drawn in where the pose needs one (the figure's 100-unit space)
  football: '<circle cx="54" cy="96" r="5" fill="#fff"/><path d="M52 94l2.5-1.5 2.5 1.5-1 3h-3z" fill="#2f7fe8"/>',
  rugby: '<g transform="rotate(-30 34 40)"><ellipse cx="34" cy="40" rx="10" ry="6" fill="#007bff" stroke="#cfe3ff" stroke-width="1"/><path d="M29 40h10M31 38.4v3.2M34 38.4v3.2M37 38.4v3.2" stroke="#fff" stroke-width="1"/></g>',
  basketball: '<circle cx="52" cy="6" r="7" fill="#ff7a1a"/><path d="M45 6h14M52 -1v14" stroke="#7a3300" stroke-width=".8" fill="none"/>',
};

const figure = ([key, , , , ball]) => {
  const g = FIGS[key];
  return `<g class="hxp"><ellipse class="hxp__sh" rx="18" ry="6"/><g class="hxp__b"><g transform="translate(${f(-g.w / 2)} -100)">${
    g.p.map(([d, c, eo]) => `<path d="${d}" fill="${c}"${eo ? ' fill-rule="evenodd"' : ''}/>`).join('')}${ball ? BALL[ball] : ''}</g></g></g>`;
};

export const pitchArt = () => `
  <defs>
    <radialGradient id="hx-pool"><stop offset="0" stop-color="#1d6fe0" stop-opacity=".45"/><stop offset="1" stop-color="#0a1a3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="hx-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="hx-b1" gradientUnits="userSpaceOnUse" x1="40" x2="320"><stop offset="0" stop-color="#082c6a"/><stop offset="1" stop-color="#0f4cab"/></linearGradient>
    <linearGradient id="hx-b2" gradientUnits="userSpaceOnUse" x1="40" x2="320"><stop offset="0" stop-color="#1a62cc"/><stop offset="1" stop-color="#3a90ff"/></linearGradient>
    <linearGradient id="hx-b3" gradientUnits="userSpaceOnUse" x1="40" x2="320"><stop offset="0" stop-color="#0a234e"/><stop offset="1" stop-color="#143c82"/></linearGradient>
  </defs>
  <g class="hxs">
    <ellipse cx="${CX}" cy="${CY + 30}" rx="190" ry="80" fill="url(#hx-pool)"/>
    <polygon class="hxs__band" fill="url(#hx-b1)"/><polygon class="hxs__band" fill="url(#hx-b2)"/><polygon class="hxs__band" fill="url(#hx-b3)"/>
    <polygon class="hxs__top"/><polygon class="hxs__sheen" fill="url(#hx-sheen)"/>
    ${SPORTS.map(() => `<g class="hxs__sport" style="display:none">
      ${'<path class="hx__mk" pathLength="1" stroke-dasharray="1 1"/>'.repeat(MARKS)}
      ${'<path class="hxs__end"/>'.repeat(ENDS)}
      <g class="hxs__players"></g></g>`).join('')}
    <text class="hx__name" x="352" y="26" text-anchor="end">${SPORTS[0].name}</text>
  </g>`;

// the slab's outline on the floor: a rounded rectangle, always the same number of points so it can morph
const outline = (tx, ty, r) => {
  const q = Math.max(r, 0.001), pts = [];
  [[tx - q, -ty + q, -Math.PI / 2], [tx - q, ty - q, 0], [-tx + q, ty - q, Math.PI / 2], [-tx + q, -ty + q, Math.PI]].forEach(([cx, cy, a]) => {
    for (let i = 0; i <= 6; i++) { const b = a + (Math.PI / 2) * (i / 6); pts.push([cx + Math.cos(b) * q, cy + Math.sin(b) * q]); }
  });
  return pts;
};
const hull = (p) => {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const poly = (pts) => pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
const BANDS = [[-17, -11], [-11, -6], [-6, 0]];

export function initSportPitch() {
  document.querySelectorAll('.hxs').forEach((root) => {
    const svg = root.ownerSVGElement, step = svg.closest('.tstep');
    const bands = root.querySelectorAll('.hxs__band'), top = root.querySelector('.hxs__top'), sheen = root.querySelector('.hxs__sheen');
    const name = root.querySelector('.hx__name');
    const sp = [...root.querySelectorAll('.hxs__sport')].map((g, i) => {
      const host = g.querySelector('.hxs__players');
      // back to front on the floor
      const order = SPORTS[i].players.map((p, k) => [p, k]).sort((a, b) => (a[0][1] + a[0][2]) - (b[0][1] + b[0][2]));
      host.innerHTML = order.map(([p]) => figure(p)).join('');
      const els = [...host.children].map((el, n) => ({ el, sh: el.querySelector('.hxp__sh'), b: el.querySelector('.hxp__b'), p: order[n][0], k: order[n][1] }));
      return { g, marks: [...g.querySelectorAll('.hx__mk')], ends: [...g.querySelectorAll('.hxs__end')], els, on: false };
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shown = false, raf = 0;
    const t0 = performance.now();

    const frame = (now) => {
      const time = reduced ? T - 0.2 : (now - t0) / 1000, n = SPORTS.length;
      const c = time % (T * n), i = Math.floor(c / T), loc = c - i * T, j = (i + n - 1) % n;
      const A = SPORTS[reduced ? 0 : j], B = SPORTS[reduced ? 0 : i], k = ease(clamp(loc / MORPH));
      const tx = lerp(A.tx, B.tx, k), ty = lerp(A.ty, B.ty, k), r = lerp(A.r, B.r, k);
      // the slab: a stack of bands (each the hull of the outline at its two heights), then the surface
      const o = outline(tx, ty, r);
      BANDS.forEach(([z0, z1], b) => bands[b].setAttribute('points', poly(hull([...o.map(([x, y]) => I(x, y, z0)), ...o.map(([x, y]) => I(x, y, z1))]))));
      const tp = poly(o.map(([x, y]) => I(x, y)));
      top.setAttribute('points', tp); sheen.setAttribute('points', tp);
      top.setAttribute('fill', mixHex(A.surf, B.surf, k));
      // the name slides up and out, the next one up and in
      const nu = clamp(loc / 0.5), out = nu < 0.5;
      const nm = out ? A.name : B.name, ny = out ? -10 * ease(nu * 2) : 10 * (1 - ease(nu * 2 - 1));
      if (name.textContent !== nm) name.textContent = nm;
      name.setAttribute('transform', `translate(0 ${f(ny)})`);
      name.style.opacity = f(out ? 1 - nu * 2 : nu * 2 - 1);

      sp.forEach((s, si) => {
        const cur = si === (reduced ? 0 : i), prev = !reduced && si === j && i !== j;
        if (!cur && !prev) { if (s.on) { s.g.style.display = 'none'; s.on = false; } return; }
        if (!s.on) { s.g.style.display = ''; s.on = true; }
        const S = SPORTS[si];
        // markings: drawn on (in) or drawn back (out), carried by the morphing slab
        const mw = cur ? ease(clamp((loc - 0.3) / 0.7)) : 1 - ease(clamp(loc / 0.45));
        const md = S.marks(tx, ty);
        s.marks.forEach((m, q) => { m.setAttribute('d', md[q] || ''); m.setAttribute('stroke-dashoffset', f(1 - mw)); });
        // goals / posts / hoops rise out of the floor (in) or sink into it (out)
        const g = cur ? back(clamp((loc - 0.45) / 0.55)) : 1 - ease(clamp(loc / 0.4));
        const ed = g > 0.002 ? S.ends(tx, ty, g) : [];
        s.ends.forEach((e, q) => { const it = ed[q]; e.setAttribute('d', it ? it[1] : ''); e.setAttribute('class', it && it[0] === 'h' ? 'hxs__end hx__hoop' : 'hxs__end hx__wire'); });
        // players: they just appear in their places (in) and go (out), one after another; no movement
        s.els.forEach(({ el, b, p, k: pk }) => {
          const [, x0, y0, flip] = p;
          const op = cur ? clamp((loc - 0.6 - pk * 0.12) / 0.3) : 1 - clamp((loc - pk * 0.04) / 0.25);
          const [px, py] = I(x0 * tx / S.tx, y0 * ty / S.ty);     // carried by the morphing slab
          el.setAttribute('transform', `translate(${f(px)} ${f(py)})`);
          el.style.opacity = op.toFixed(2);
          el.style.display = op > 0.001 ? '' : 'none';
          b.setAttribute('transform', `scale(${(FIG_S * SC * flip).toFixed(3)} ${(FIG_S * SC).toFixed(3)})`);
        });
      });
    };
    const loop = (now) => { raf = 0; if (step && step.style.visibility === 'hidden') { if (shown) raf = requestAnimationFrame(loop); return; } frame(now); if (shown && !reduced) raf = requestAnimationFrame(loop); };
    frame(performance.now());
    new IntersectionObserver(([en]) => { shown = en.isIntersecting; if (shown && !raf) raf = requestAnimationFrame(loop); }).observe(step || svg);
    if (import.meta.env.DEV) window.__hxCheck = () => {   // overlaps between players, and players vs goals, in the sport showing now
      const box = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const on = sp.filter((q) => q.on), big = (r) => r.width > 4 && r.height > 4;
      const ps = on.flatMap((q) => q.els.map((e) => [e.p[0], box(e.b)])).filter((e) => big(e[1]));
      const es = on.flatMap((q) => q.ends.filter((e) => e.getAttribute('d')).map((e, n) => ['end' + n, box(e)])).filter((e) => big(e[1]));
      const out = [];
      ps.forEach((a, q) => { ps.slice(q + 1).forEach((b) => hit(a[1], b[1]) && out.push(a[0] + ' x ' + b[0])); es.forEach((b) => hit(a[1], b[1]) && out.push(a[0] + ' x ' + b[0])); });
      return out;
    };
  });
}
