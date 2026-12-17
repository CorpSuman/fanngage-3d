// The graphics of the Why FanNgage tunnel: one lit glass display per reason, like the screens mounted in a stadium tunnel.
// Hairline blue linework on dark glass with corner brackets and a small status bar, a slow loop each; no figures are invented.
// Pure inline SVG + CSS (`.hud*` in site.css). Decoration only (aria-hidden by the caller).
import { pitchArt } from './sportPitch.js';

const hud = (label, body, over = '') => `
  <div class="hud">
    <i class="hud__c hud__c--tl"></i><i class="hud__c hud__c--tr"></i><i class="hud__c hud__c--bl"></i><i class="hud__c hud__c--br"></i>
    <div class="hud__bar"><span class="hud__dot"></span>${label}<span class="hud__rec"></span></div>
    <div class="hud__wrap"><svg class="hud__svg" viewBox="0 0 360 230" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>${over}</div>
  </div>`;

const T = (x, y, s, a = 'start', c = 'hud-t') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;

// 1 Flexible plans: three plan cards in 3D after the "Pricing Table" set (Freepik, the client's file): a coloured header with
// a streak pattern behind a flat white icon for the plan, a white rule and the plan name, over a light glass body with coloured
// dots and a pill button; the middle card stands taller. No prices (no invented figures). `.pcard*` in site.css: they shine once,
// one after another, when the step comes into focus; hovering a card lifts it, shines it and turns it round once (no loop)
const ICON = {
  // monthly: a calendar (binder rings, day grid, today marked) with a repeat badge
  monthly: '<rect x="7" y="12" width="44" height="40" rx="7" fill="#fff"/>'
    + '<path d="M14 12h30a7 7 0 0 1 7 7v4H7v-4a7 7 0 0 1 7-7z" fill="var(--c3)"/>'
    + '<rect x="16" y="6" width="5" height="12" rx="2.5" fill="#fff" stroke="var(--c2)" stroke-width="1.5"/><rect x="37" y="6" width="5" height="12" rx="2.5" fill="#fff" stroke="var(--c2)" stroke-width="1.5"/>'
    + '<g fill="var(--c3)"><rect x="13" y="28" width="6" height="6" rx="1.6"/><rect x="22" y="28" width="6" height="6" rx="1.6"/><rect x="31" y="28" width="6" height="6" rx="1.6"/><rect x="13" y="37" width="6" height="6" rx="1.6"/><rect x="22" y="37" width="6" height="6" rx="1.6"/></g>'
    + '<rect x="40" y="28" width="6" height="6" rx="1.6" fill="var(--c1)"/>'
    + '<circle cx="46" cy="46" r="13" fill="var(--c1)" stroke="#fff" stroke-width="3"/>'
    + '<g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 45.5a6 6 0 0 1 10.6-3.6"/><path d="M52 46.5a6 6 0 0 1-10.6 3.6"/><path d="M51.2 37.8v4.4h-4.4"/><path d="M40.8 54.2v-4.4h4.4"/></g>',
  // one time: a coin with a rim, a dollar sign and a glint
  once: '<circle cx="32" cy="32" r="25" fill="#fff"/><circle cx="32" cy="32" r="19.5" fill="none" stroke="var(--c3)" stroke-width="3"/>'
    + '<path d="M38 25.6c-1.1-2.3-3.4-3.8-6.2-3.8-3.5 0-6.2 2-6.2 4.9 0 6.5 12.6 3.6 12.6 10 0 3-2.8 5.1-6.4 5.1-3 0-5.5-1.5-6.4-4" fill="none" stroke="var(--c1)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M32 17.5v4.3M32 42.2v4.3" stroke="var(--c1)" stroke-width="3.4" stroke-linecap="round"/>'
    + '<path d="M17.5 24a16 16 0 0 1 6.5-7.5" fill="none" stroke="var(--c3)" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>',
  // custom: a mixer panel, three tracks filled up to their knobs
  custom: '<rect x="7" y="8" width="50" height="48" rx="9" fill="#fff"/>'
    + '<g stroke-width="4" stroke-linecap="round"><path d="M20 17v30M32 17v30M44 17v30" stroke="var(--c3)"/><path d="M20 38v9M32 25v22M44 33v14" stroke="var(--c1)"/></g>'
    + '<g fill="#fff" stroke="var(--c1)" stroke-width="3"><circle cx="20" cy="38" r="5"/><circle cx="32" cy="25" r="5"/><circle cx="44" cy="33" r="5"/></g>',
};
const PLANS = [
  { name: 'Monthly', sub: 'Recurring access', icon: 'monthly', c1: '#f9a72b', c2: '#e08e14', c3: '#fcd089' },
  { name: 'One Time', sub: 'Pay once', icon: 'once', c1: '#3b9bff', c2: '#1f7ce0', c3: '#a9d2ff' },
  { name: 'Custom', sub: 'Built for your club', icon: 'custom', c1: '#2fc7a8', c2: '#1ba68a', c3: '#a3eedd' },
];
// the header's streaks: rows of rounded bars, a shade darker than the header
const STREAKS = (() => {
  const rows = [[4, 18, 26, 64, 74, 92, 100], [10, 34, 44, 58, 70, 96], [0, 12, 20, 80, 90, 110], [8, 30, 40, 66, 76, 98]];
  return rows.map((xs, r) => xs.slice(0, -1).map((x, k) => (k % 2 ? '' : `<rect x="${x}" y="${6 + r * 11}" width="${xs[k + 1] - x}" height="6" rx="3"/>`)).join('')).join('');
})();
const plans = () => `<div class="pcards">${PLANS.map((c, i) => `
  <div class="pcard pcard--${i}" style="--c1:${c.c1};--c2:${c.c2};--c3:${c.c3};--d:${(0.15 + i * 0.22).toFixed(2)}s">
    <div class="pcard__body">
      <div class="pcard__head">
        <svg class="pcard__streaks" viewBox="0 0 110 50" preserveAspectRatio="none">${STREAKS}</svg>
        <svg class="pcard__icon" viewBox="0 0 64 64" shape-rendering="geometricPrecision">${ICON[c.icon]}</svg>
        <i class="pcard__rule"></i>
        <b class="pcard__name">${c.name}</b>
      </div>
      <div class="pcard__foot">
        <span class="pcard__sub">${c.sub}</span>
        <span class="pcard__rows"><i></i><i></i><i></i></span>
        <span class="pcard__btn">Select</span>
      </div>
      <span class="pcard__shine"></span>
    </div>
  </div>`).join('')}</div>`;

// 2 Ongoing support: a solid isometric support hub after the client's Freepik "Customer support isometric landing page" (its
// purple/magenta recoloured to the site's blues): a slowly turning 3D gear on a glowing node floor, four support desks round it
// with laptops and floating chat bubbles (help, a question, typing, resolved), and pulses running from each desk to the gear.
// Built from isometric boxes in code (`iso()`); the gear turns in its own plane (SMIL), the bubbles bob and the nodes pulse (CSS `.hsp*`)
const ISO = { cx: 180, cy: 133, k: 0.866, s: 1.3 };
const iso = (x, y, z = 0) => [ISO.cx + (x - y) * ISO.k * ISO.s, ISO.cy + ((x + y) * 0.5 - z) * ISO.s];
const pts = (...p) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
// an isometric box: its top, its front-left face (+y) and its front-right face (+x)
const box = (x, y, z, w, d, h, top, left, right, cls = '') => {
  const a = iso(x, y, z + h), b = iso(x + w, y, z + h), c = iso(x + w, y + d, z + h), e = iso(x, y + d, z + h);
  const b0 = iso(x + w, y, z), c0 = iso(x + w, y + d, z), e0 = iso(x, y + d, z);
  return `<g class="${cls}"><polygon points="${pts(e, c, c0, e0)}" fill="${left}"/><polygon points="${pts(c, b, b0, c0)}" fill="${right}"/><polygon points="${pts(a, b, c, e)}" fill="${top}"/></g>`;
};
const GEAR = (() => {   // a 10-tooth gear with a round hole, flat, radius 32 (in floor units)
  const n = 10, R = 32, r = 25.5, hole = 15, p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = Math.PI / n;
    [[a - s * 0.95, r], [a - s * 0.42, R], [a + s * 0.42, R], [a + s * 0.95, r]].forEach(([t, rr]) => p.push(`${(Math.cos(t) * rr).toFixed(2)} ${(Math.sin(t) * rr).toFixed(2)}`));
  }
  return `M${p.join('L')}ZM${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`;
})();
const BUBBLE = {   // the white icon inside each chat bubble (24 x 24 box)
  help: '<path d="M5 14v-2a7 7 0 0 1 14 0v2" fill="none" stroke="#fff" stroke-width="2.2"/><rect x="3" y="13" width="4.5" height="7" rx="2" fill="#fff"/><rect x="16.5" y="13" width="4.5" height="7" rx="2" fill="#fff"/><path d="M19 20c0 2-2 3-5 3" fill="none" stroke="#fff" stroke-width="1.8"/>',
  ask: '<path d="M8.5 9a3.6 3.6 0 1 1 5.2 3.2c-1.2.6-1.7 1.4-1.7 2.6v.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="20" r="1.7" fill="#fff"/>',
  type: '<circle class="hsp__ty" cx="6" cy="12" r="2.4" fill="#fff"/><circle class="hsp__ty" cx="12" cy="12" r="2.4" fill="#fff"/><circle class="hsp__ty" cx="18" cy="12" r="2.4" fill="#fff"/>',
  done: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
};
const DESKS = [   // each desk's centre on the floor (the four sides of the gear, as in the reference), its bubble's icon and colour
  { x: -72, y: 0, icon: 'ask', c: '#19c8ff' },
  { x: 0, y: -72, icon: 'help', c: '#3b9bff' },
  { x: 0, y: 72, icon: 'type', c: '#2fc7a8' },
  { x: 72, y: 0, icon: 'done', c: '#007bff' },
];
const desk = ({ x: cx, y: cy, icon, c }, i) => {
  const x = cx - 12, y = cy - 12, [bx, by] = iso(cx, cy, 40);
  const scr = [iso(x + 6, y + 8, 18), iso(x + 18, y + 8, 18), iso(x + 18, y + 8, 30), iso(x + 6, y + 8, 30)];
  return `<g class="hsp__desk" style="--i:${i}">
    <ellipse cx="${iso(cx, cy)[0]}" cy="${iso(cx, cy)[1] + 4}" rx="36" ry="11" fill="rgba(0,0,0,.35)"/>
    ${box(x + 2, y + 2, 0, 2, 2, 14, '#9fb0cc', '#6d7f9f', '#8293b3')}${box(x + 20, y + 20, 0, 2, 2, 14, '#9fb0cc', '#6d7f9f', '#8293b3')}
    ${box(x, y, 14, 24, 24, 3, '#eef3fb', '#a9b8d0', '#c9d4e6')}
    ${box(x + 6, y + 10, 17, 12, 9, 1, '#26395c', '#16243d', '#1d2d4a')}
    <polygon points="${pts(...scr)}" fill="#0c2f66"/>
    <polygon class="hsp__glow" points="${pts(...scr)}" fill="${c}" opacity=".55"/>
    <g class="hsp__bub" style="--i:${i}"><g transform="translate(${(bx - 19).toFixed(1)} ${(by - 30).toFixed(1)})">
      <path d="M8 0h22a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H17l-6 7v-7H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z" fill="${c}"/>
      <path d="M8 0h22a8 8 0 0 1 8 8v3H0V8a8 8 0 0 1 8-8z" fill="#fff" opacity=".18"/>
      <g transform="translate(7 3)">${BUBBLE[icon]}</g></g></g>
  </g>`;
};
const support = () => {
  const F = 68, nodes = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i) + Math.abs(j) > 1) nodes.push([i * 20, j * 20, (i * 7 + j * 3 + 40) % 9]);
  const grid = [-60, -40, -20, 0, 20, 40, 60].map((v) => `M${pts(iso(v, -F), iso(v, F))}M${pts(iso(-F, v), iso(F, v))}`).join('').replace(/ /g, 'L');
  const pulse = (d) => `M${pts(iso(d.x * 0.82, d.y * 0.82, 1), iso(d.x * 0.42, d.y * 0.42, 1))}`.replace(' ', 'L');
  const layers = Array.from({ length: 9 }, (_, k) => k);
  const order = [0, 1, 2, 3];   // the back desks first, the gear, then the front ones
  return `
  <defs>
    <radialGradient id="hsp-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#1d6fe0" stop-opacity=".55"/><stop offset="1" stop-color="#0a1a3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="hsp-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe8f7"/><stop offset="1" stop-color="#b7c7e3"/></linearGradient>
  </defs>
  <ellipse cx="${ISO.cx}" cy="${ISO.cy + 6}" rx="180" ry="104" fill="url(#hsp-pool)"/>
  <polygon points="${pts(iso(-F, F, 0), iso(F, F, 0), iso(F, F, -6), iso(-F, F, -6))}" fill="#0a1a36"/>
  <polygon points="${pts(iso(F, -F, 0), iso(F, F, 0), iso(F, F, -6), iso(F, -F, -6))}" fill="#0e2348"/>
  <polygon points="${pts(iso(-F, -F), iso(F, -F), iso(F, F), iso(-F, F))}" fill="#0c1f40"/>
  <path d="${grid}" stroke="#2a6fd6" stroke-width=".8" opacity=".55" fill="none"/>
  ${nodes.map(([x, y, d]) => { const [px, py] = iso(x, y); return `<ellipse class="hsp__node" style="--d:${(d * 0.35).toFixed(2)}s" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="3" ry="1.8" fill="#4fd8ff"/>`; }).join('')}
  ${DESKS.map((d) => `<path class="hsp__line" d="${pulse(d)}" stroke="#4fd8ff" stroke-width="1.6" fill="none" opacity=".7"/>`).join('')}
  ${DESKS.map((d, i) => `<circle r="2.6" fill="#bff3ff"><animateMotion dur="2.4s" begin="${(i * 0.6).toFixed(1)}s" repeatCount="indefinite" path="${pulse(d)}"/></circle>`).join('')}
  ${order.slice(0, 2).map((i) => desk(DESKS[i], i)).join('')}
  <ellipse cx="${ISO.cx}" cy="${ISO.cy + 4}" rx="66" ry="38" fill="rgba(0,0,0,.4)"/>
  ${layers.map((k) => `<g transform="translate(0 ${(-6 - k * 1.5) * ISO.s}) matrix(${ISO.k * ISO.s} ${0.5 * ISO.s} ${-ISO.k * ISO.s} ${0.5 * ISO.s} ${ISO.cx} ${ISO.cy})"><path d="${GEAR}" fill-rule="evenodd" fill="${k === layers.length - 1 ? 'url(#hsp-top)' : `rgb(${110 + k * 9},${128 + k * 9},${165 + k * 7})`}"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="18s" repeatCount="indefinite"/></path></g>`).join('')}
  <ellipse class="hsp__core" cx="${ISO.cx}" cy="${ISO.cy - 18 * ISO.s}" rx="13" ry="7" fill="#7fd4ff"/>
  ${order.slice(2).map((i) => desk(DESKS[i], i)).join('')}
  ${T(4, 224, 'ALWAYS ON · REGULAR UPDATES')}`;
};

// 3 Custom branding: the palette (blue, green, yellow, orange, magenta, asked for), a type specimen and the club's crest: each swatch
// is picked in turn (it lifts, a white ring) and the N in the crest takes its colour (`.hb*` in site.css, one 5 s loop)
const branding = () => `
  <g class="hb__sw">${['#007BFF', '#22C55E', '#FACC15', '#F97316', '#D946EF'].map((c, i) => `<rect class="hb__s hb__s${i}" x="${18 + i * 66}" y="24" width="56" height="56" rx="10" fill="${c}"/>`).join('')}</g>
  <rect class="hb__crest" x="18" y="104" width="104" height="104" rx="18"/>
  <g class="hb__n" transform="translate(40 138) scale(.56)"><path d="M43.433 60H15.6949L23.8088 33.3187L9.15527 22.6665H54.7872L43.433 60Z"/><path d="M87.3324 0C100.703 0 110.268 12.9938 106.359 25.848L95.9715 60H68.2342L78.7083 25.56C79.7505 22.1325 77.1991 18.6667 73.6337 18.6667H27.4646L0 0H87.3324Z"/></g>
  <text class="hb__aa" x="154" y="176">Aa</text>${T(156, 200, 'DISPLAY · TEXT')}
  <path class="hb__ln" d="M252 120H340M252 140H322M252 160H336M252 180H300"/>
  <rect class="hb__tg" x="252" y="196" width="46" height="16" rx="8"/><circle class="hb__tk" cx="260" cy="204" r="5"/>`;

// 4 Sports expertise: one isometric pitch that morphs from sport to sport, its players coming and going (src/ui/sportPitch.js)
const pitch = () => pitchArt();

// 5 Revenue-driven: an isometric growth desk after the client's Freepik "Investment portfolio isometric landing page" (its picture
// redrawn as solid shapes in the site's blues; the EPS holds it only as a flattened raster): a briefcase, a bar chart whose bars
// grow in turn (SMIL on the faces' points), a card floating behind them, a clipboard whose donuts fill, a calculator with blinking
// keys, a magnifier over a rising arrow, currency signs drifting up (`.hrv*` in site.css)
const RV = 6;   // s, one growth cycle
// an isometric box whose height runs h0 > h1 > h0 over the cycle, starting at `at` (share of the cycle)
const growBox = (x, y, w, d, h0, h1, at, top, left, right) => {
  const faces = (h) => { const a = iso(x, y, h), b = iso(x + w, y, h), c = iso(x + w, y + d, h), e = iso(x, y + d, h), b0 = iso(x + w, y, 0), c0 = iso(x + w, y + d, 0), e0 = iso(x, y + d, 0);
    return [pts(e, c, c0, e0), pts(c, b, b0, c0), pts(a, b, c, e)]; };
  const lo = faces(h0), hi = faces(h1), t1 = Math.min(at + 0.22, 0.6);
  const kt = `0;${at.toFixed(2)};${t1.toFixed(2)};0.86;1`;
  const an = (k) => `<animate attributeName="points" dur="${RV}s" repeatCount="indefinite" keyTimes="${kt}" values="${lo[k]};${lo[k]};${hi[k]};${hi[k]};${lo[k]}" calcMode="spline" keySplines="0 0 1 1;.3 0 .2 1;0 0 1 1;.6 0 .4 1"/>`;
  return [left, right, top].map((fill, k) => `<polygon points="${hi[k]}" fill="${fill}">${an(k)}</polygon>`).join('');
};
const floorCirc = (cx, cy, r, n = 30) => 'M' + Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; const [px, py] = iso(cx + Math.cos(a) * r, cy + Math.sin(a) * r); return `${px.toFixed(1)} ${py.toFixed(1)}`; }).join('L');
const revenue = () => {
  const F = 74, grid = [];
  for (let g = -F; g <= F; g += 18.5) { grid.push(`M${pts(iso(g, -F))}L${pts(iso(g, F))}`.replace(',', ' ').replace(/L(\S+),/, 'L$1 ')); grid.push(`M${pts(iso(-F, g))}L${pts(iso(F, g))}`.replace(',', ' ').replace(/L(\S+),/, 'L$1 ')); }
  const nodes = [[-55, -18], [-18, 37], [37, 55], [55, -37], [-37, 55], [18, -55]].map(([x, y], i) => { const [px, py] = iso(x, y); return `<circle class="hrv__node" style="--d:${(i * 0.5).toFixed(1)}s" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2"/>`; }).join('');
  // the briefcase, standing at the back, and its handle
  const brief = box(-22, -60, 0, 74, 13, 46, '#2a63c9', '#123a7a', '#0d2c63');
  const hd = (z) => [0, 6, 12, 18, 24, 30].map((t, i) => iso(4 + t, -54, z + [0, 9, 12, 12, 9, 0][i]));
  const handle = `<path d="M${hd(46).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#0b2a5e" stroke-width="7" stroke-linejoin="round"/>`;
  const strap = `<path d="M${pts(iso(-22, -47, 30)).replace(',', ' ')}L${pts(iso(52, -47, 30)).replace(',', ' ')}" stroke="#4da3ff" stroke-width="1.4" opacity=".8"/>`;
  // the card floating behind the bars
  const cd = [iso(-58, -46, 18), iso(-34, -46, 18), iso(-34, -46, 46), iso(-58, -46, 46)];
  const card = `<g class="hrv__card"><polygon points="${pts(...cd)}" fill="url(#hrv-card)"/>
    <polygon points="${pts(iso(-54, -46, 34), iso(-48, -46, 34), iso(-48, -46, 39), iso(-54, -46, 39))}" fill="#ffd27a" opacity=".9"/>
    <path d="M${pts(iso(-54, -46, 26)).replace(',', ' ')}L${pts(iso(-38, -46, 26)).replace(',', ' ')}" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2" opacity=".85"/></g>`;
  // the bars, growing in turn
  const bars = [0, 1, 2, 3, 4].map((i) => growBox(-50 + i * 11, -36, 7, 7, 3, 10 + i * 8, 0.04 + i * 0.07, '#cfe3ff', '#4da3ff', '#1f6fe0')).join('');
  // the clipboard on the floor, its paper, lines and two donuts that fill
  const clip = `<polygon points="${pts(iso(-44, 4, 1.5), iso(8, 4, 1.5), iso(8, 42, 1.5), iso(-44, 42, 1.5))}" fill="#1d5fd0"/>
    <polygon points="${pts(iso(-44, 42, 1.5), iso(8, 42, 1.5), iso(8, 42, 0), iso(-44, 42, 0))}" fill="#0f3b8c"/><polygon points="${pts(iso(8, 4, 1.5), iso(8, 42, 1.5), iso(8, 42, 0), iso(8, 4, 0))}" fill="#123f95"/>
    <polygon points="${pts(iso(-41, 8, 2), iso(5, 8, 2), iso(5, 39, 2), iso(-41, 39, 2))}" fill="#eef5ff"/>
    <polygon points="${pts(iso(-41, 19, 4), iso(-35, 19, 4), iso(-35, 29, 4), iso(-41, 29, 4))}" fill="#9cc7ff"/>
    ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${pts(iso(-8 - k * 5.5, 12, 2)).replace(',', ' ')}L${pts(iso(-8 - k * 5.5, 30 - (k % 2) * 6, 2)).replace(',', ' ')}" stroke="#9fb4d6" stroke-width="1.3"/>`).join('')}
    ${[[-2, 16], [-2, 31]].map(([x, y], k) => `<path d="${floorCirc(x, y, 5)}" fill="none" stroke="#cfdcf0" stroke-width="2.4"/><path class="hrv__donut" style="--d:${k * 0.6}s" d="${floorCirc(x, y, 5)}" pathLength="1" fill="none" stroke="#007bff" stroke-width="2.4"/>`).join('')}`;
  // the calculator, keys blinking
  const keys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 30 + c * 5, y = 30 + r * 4.5; keys.push(`<polygon class="hrv__key" style="--d:${((r * 4 + c) * 0.37 % 3).toFixed(2)}s" points="${pts(iso(x, y, 5), iso(x + 3.4, y, 5), iso(x + 3.4, y + 3, 5), iso(x, y + 3, 5))}"/>`); }
  const calc = `${box(26, 20, 0, 26, 30, 4.5, '#2a63c9', '#0f3b8c', '#123f95')}<polygon points="${pts(iso(30, 22, 4.6), iso(48, 22, 4.6), iso(48, 27, 4.6), iso(30, 27, 4.6))}" fill="#7fbaff"/>${keys.join('')}`;
  // the magnifier over a rising arrow
  // a rising zigzag arrow, extruded (a darker side under the face), that draws itself up and puts its head on (`.hrv__arrow`)
  const ZZ = [[236, 108], [263, 79], [276, 92], [310, 54]], [ex, ey] = ZZ[3], [px, py] = ZZ[2];
  const dl = Math.hypot(ex - px, ey - py), ux = (ex - px) / dl, uy = (ey - py) / dl;
  const head = [[ex + ux * 20, ey + uy * 20], [ex - uy * 11, ey + ux * 11], [ex + uy * 11, ey - ux * 11]];
  const zz = (dx, dy) => 'M' + ZZ.map(([x, y]) => `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`).join('L');
  const ah = (dx, dy) => pts(...head.map(([x, y]) => [x + dx, y + dy]));
  const arrow = `<g class="hrv__arrow"><path class="hrv__shaft" d="${zz(2, 3.5)}" pathLength="1" stroke="#0d3a8c"/><path class="hrv__shaft" d="${zz(0, 0)}" pathLength="1" stroke="url(#hrv-arrow)"/>
    <g class="hrv__head" style="transform-origin: ${ex}px ${ey}px"><polygon points="${ah(2, 3.5)}" fill="#0d3a8c"/><polygon points="${ah(0, 0)}" fill="#cfe3ff"/><polygon points="${pts(head[0], head[1], [ex, ey])}" fill="#9cc7ff"/></g></g>`;
  const lens = `<g class="hrv__lens"><path d="M290 140 L312 176" stroke="#0b2a5e" stroke-width="7" stroke-linecap="round"/><path d="M296 150 L312 176" stroke="#4da3ff" stroke-width="5" stroke-linecap="round"/>
    <circle cx="280" cy="120" r="24" fill="url(#hrv-glass)" stroke="#dbe9ff" stroke-width="4"/><path d="M266 112a16 16 0 0 1 12-10" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/></g>`;
  // currency signs and a dotted trail drifting up from the bars
  const signs = [['%', 112, 52, 0], ['€', 92, 74, 1.3], ['$', 128, 92, 2.6], ['•', 70, 40, 0.7], ['•', 82, 30, 2]].map(([s, x, y, d]) => `<text class="hrv__sign" style="--d:${d}s" x="${x}" y="${y}">${s}</text>`).join('');
  return `<defs>
      <linearGradient id="hrv-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd0ff"/><stop offset="1" stop-color="#1f6fe0"/></linearGradient>
      <linearGradient id="hrv-arrow" gradientUnits="userSpaceOnUse" x1="236" y1="108" x2="310" y2="54"><stop offset="0" stop-color="#1f6fe0"/><stop offset="1" stop-color="#cfe3ff"/></linearGradient>
      <radialGradient id="hrv-glass" cx=".35" cy=".35"><stop offset="0" stop-color="#cfe3ff" stop-opacity=".55"/><stop offset="1" stop-color="#1f6fe0" stop-opacity=".25"/></radialGradient>
      <radialGradient id="hrv-pool"><stop offset="0" stop-color="#1d6fe0" stop-opacity=".35"/><stop offset="1" stop-color="#0a1a3a" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(0 14)"><ellipse cx="190" cy="140" rx="170" ry="70" fill="url(#hrv-pool)"/>
    <path class="hrv__grid" d="${grid.join('')}"/>${nodes}
    ${clip}${card}${brief}${handle}${strap}${bars}${arrow}${calc}${lens}${signs}</g>
    ${T(4, 224, 'SPONSORS · MEMBERSHIPS · TICKETS · MERCH')}`;
};

// 6 Data insights: a live line over its area, a ring and three small meters
const insights = () => `
  <path class="hi__grid" d="M18 60H214M18 100H214M18 140H214M18 180H214"/>
  <path class="hi__area" d="M18 170C50 150 70 160 100 120S150 130 180 84 214 70 214 70V190H18Z"/>
  <path class="hi__line" d="M18 170C50 150 70 160 100 120S150 130 180 84 214 70 214 70"/><circle class="hi__dot" cx="214" cy="70" r="5"/>
  <g class="hi__ring"><circle class="hi__r0" cx="290" cy="76" r="38"/><circle class="hi__r1" cx="290" cy="76" r="38" transform="rotate(-90 290 76)"/></g>
  ${[0, 1, 2].map((k) => `<g class="hi__m hi__m${k}"><rect class="hi__mb" x="236" y="${142 + k * 22}" width="100" height="6" rx="3"/><rect class="hi__mf" x="236" y="${142 + k * 22}" width="100" height="6" rx="3"/></g>`).join('')}
  ${T(18, 206, 'LIVE · FAN BEHAVIOUR')}`;

// 7 Multi-sport ready: a glossy 3D icon that morphs its shape football > rugby > ice hockey puck > basketball > baseball (src/gl/sportIcon.js,
// on the canvas `.hm__3d` over the left of the display); the list beside it follows the sport. (The particle version,
// src/ui/sportParticles.js + `sportPaths()` below, is kept, unused.)
export const SPORTS = ['FOOTBALL', 'RUGBY', 'ICE HOCKEY', 'BASKETBALL', 'BASEBALL'];
const sports = () => `
  <g transform="translate(118 112)"><circle class="hm__glow" r="62"/><circle class="hm__orbit" r="80"/><ellipse class="hm__shadow" cy="74" rx="46" ry="7"/></g>
  ${SPORTS.map((n, i) => `<g class="hm__item${i ? '' : ' is-on'}"><circle class="hm__dot" cx="244" cy="${46 + i * 30}" r="3.5"/>${T(256, 49 + i * 30, n)}</g>`).join('')}
  <rect class="hm__mark" x="226" y="37" width="2" height="18" rx="1"/>
  ${T(18, 214, 'ONE PLATFORM · EVERY SPORT')}`;

// each sport's outline (`shape`, filled) and its seams (`lines`), as SVG path data round 0,0 (a ball is r 56; the puck is 150 x 64)
export function sportPaths() {
  const pent = [0, 1, 2, 3, 4].map((i) => { const a = (-90 + 72 * i) * Math.PI / 180; return [18 * Math.cos(a), 18 * Math.sin(a), 56 * Math.cos(a), 56 * Math.sin(a)]; });
  const ball = 'M0 -56A56 56 0 1 1 0 56A56 56 0 1 1 0 -56Z';
  const stitches = [-30, -20, -10, 0, 10, 20, 30].map((y) => { const x = 14 + Math.abs(y) * 0.6; return `M${-x - 6} ${y - 2}l8 -2M${x + 6} ${y - 2}l-8 -2`; }).join('');
  const grip = [-60, -45, -30, -15, 0, 15, 30, 45, 60].map((x) => `M${x} ${(9 + Math.abs(x) * 0.012 * Math.abs(x) * 0.12).toFixed(1)}v12`).join('');
  return [
    { shape: ball, lines: `M${pent.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z` + pent.map((p) => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${p[2].toFixed(1)} ${p[3].toFixed(1)}`).join('') },
    { shape: 'M0 -32C41.4 -32 75 -23.9 75 -14V14C75 23.9 41.4 32 0 32C-41.4 32 -75 23.9 -75 14V-14C-75 -23.9 -41.4 -32 0 -32Z',
      lines: 'M-75 -14C-75 -4.1 -41.4 4 0 4C41.4 4 75 -4.1 75 -14' + grip },
    { shape: ball, lines: 'M-56 0H56M0 -56V56M-40 -39C-17 -15 -17 15 -40 39M40 -39C17 -15 17 15 40 39' },
    { shape: ball, lines: 'M-38 -41C-12 -16 -12 16 -38 41M38 -41C12 -16 12 16 38 41' + stitches },
  ];
}
const ART = [
  ['PLANS', plans], ['SUPPORT · LIVE', support], ['BRAND KIT', branding], ['ON THE FIELD', pitch], ['REVENUE STREAMS', revenue], ['INSIGHTS · LIVE', insights], ['SPORTS', sports],
];
export const tunnelArt = (i) => {
  const [label, fn] = ART[i % ART.length];
  if (fn === plans) return hud(label, '', plans()).replace('<svg class="hud__svg"', '<svg class="hud__svg hud__svg--blank"');   // HTML cards over an empty frame
  const out = hud(label, fn(), fn === sports ? '<canvas class="hm__3d"></canvas>' : '');
  return fn === support || fn === pitch || fn === revenue ? out.replace('<svg class="hud__svg"', '<svg class="hud__svg hud__svg--solid"') : out;   // solid shapes: no hairline stroke
};
