// The graphics of the Why FanNgage tunnel: one lit glass display per reason, like the screens mounted in a stadium tunnel.
// Hairline blue linework on dark glass with corner brackets and a small status bar, a slow loop each; no figures are invented.
// Pure inline SVG + CSS (`.hud*` in site.css). Decoration only (aria-hidden by the caller).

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
  // monthly: a calendar with a repeat arrow
  monthly: '<rect x="8" y="12" width="40" height="34" rx="6" fill="#fff"/><rect x="8" y="12" width="40" height="10" rx="5" fill="var(--c3)"/><rect x="16" y="7" width="4" height="10" rx="2" fill="#fff"/><rect x="36" y="7" width="4" height="10" rx="2" fill="#fff"/>'
    + '<circle cx="40" cy="40" r="11" fill="var(--c1)" stroke="#fff" stroke-width="3"/><path d="M35 40a5 5 0 0 1 9-3M45 40a5 5 0 0 1-9 3" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M44 33v4h-4" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<g fill="var(--c3)"><circle cx="17" cy="29" r="2.2"/><circle cx="25" cy="29" r="2.2"/><circle cx="17" cy="37" r="2.2"/><circle cx="25" cy="37" r="2.2"/></g>',
  // one time: a coin
  once: '<circle cx="28" cy="28" r="21" fill="var(--c3)" opacity=".7"/><circle cx="28" cy="28" r="16" fill="#fff"/><path d="M32.5 22.5c-1-1.6-2.7-2.5-4.6-2.5-2.8 0-4.9 1.6-4.9 3.9 0 5.4 10 2.9 10 8.3 0 2.4-2.2 4-5 4-2.2 0-4.1-1-5-2.8M28 17v4M28 35v4" stroke="var(--c1)" stroke-width="2.8" fill="none" stroke-linecap="round"/>',
  // custom: three sliders
  custom: '<rect x="6" y="8" width="44" height="40" rx="8" fill="#fff"/><g stroke="var(--c3)" stroke-width="3" stroke-linecap="round"><path d="M17 16v24M28 16v24M39 16v24"/></g>'
    + '<g fill="var(--c1)" stroke="#fff" stroke-width="2"><circle cx="17" cy="33" r="5"/><circle cx="28" cy="21" r="5"/><circle cx="39" cy="29" r="5"/></g>',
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
        <svg class="pcard__icon" viewBox="0 0 56 56">${ICON[c.icon]}</svg>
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

// 2 Ongoing support: a ticket queue clearing itself, a live-service radar, a release ladder
const support = () => `
  ${[0, 1, 2, 3].map((k) => `<g class="hs hs${k}"><circle class="hs__dot" cx="26" cy="${46 + k * 38}" r="5"/><rect class="hs__row" x="42" y="${32 + k * 38}" width="150" height="28" rx="6"/><path class="hs__ln" d="M54 ${46 + k * 38}H${130 + (k % 2) * 30}"/><path class="hs__ok" d="M170 ${46 + k * 38}l4 4 8-9"/></g>`).join('')}
  <g class="hs__radar"><circle cx="278" cy="96" r="58"/><circle cx="278" cy="96" r="38"/><circle cx="278" cy="96" r="18"/><path d="M220 96H336M278 38V154"/><path class="hs__sweep" d="M278 96L278 38A58 58 0 0 1 330 70Z"/><circle class="hs__ping" cx="278" cy="96" r="6"/></g>
  <path class="hs__rel" d="M18 204H342"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle class="hs__rd" cx="${40 + k * 56}" cy="204" r="4"/>`).join('')}`;

// 3 Custom branding: the palette, a type specimen and the club's crest slot
const branding = () => `
  <g class="hb__sw">${['#007BFF', '#FFFFFF', '#8a919b', '#0b1d3a', '#050505'].map((c, i) => `<rect class="hb__s hb__s${i}" x="${18 + i * 66}" y="24" width="56" height="56" rx="10" fill="${c}"/>`).join('')}</g>
  <rect class="hb__crest" x="18" y="104" width="104" height="104" rx="18"/>
  <g class="hb__n" transform="translate(40 138) scale(.56)"><path d="M43.433 60H15.6949L23.8088 33.3187L9.15527 22.6665H54.7872L43.433 60Z"/><path d="M87.3324 0C100.703 0 110.268 12.9938 106.359 25.848L95.9715 60H68.2342L78.7083 25.56C79.7505 22.1325 77.1991 18.6667 73.6337 18.6667H27.4646L0 0H87.3324Z"/></g>
  <text class="hb__aa" x="154" y="176">Aa</text>${T(156, 200, 'DISPLAY · TEXT')}
  <path class="hb__ln" d="M252 120H340M252 140H322M252 160H336M252 180H300"/>
  <rect class="hb__tg" x="252" y="196" width="46" height="16" rx="8"/><circle class="hb__tk" cx="260" cy="204" r="5"/>`;

// 4 Sports expertise: a pitch in plan with a 4-3-3 and the passes running between players
const pitch = () => {
  const P = [[40, 115], [100, 45], [100, 85], [100, 145], [100, 185], [190, 70], [190, 115], [190, 160], [280, 50], [280, 115], [280, 180]];
  return `<rect class="hx__f" x="12" y="14" width="336" height="202" rx="6"/><path class="hx__l" d="M180 14V216"/><circle class="hx__l" cx="180" cy="115" r="30"/>
  <path class="hx__l" d="M12 62H56V168H12M348 62H304V168H348"/>
  <path class="hx__pass" d="M40 115L100 85L190 115L280 115L280 50M100 145L190 160L280 180M100 45L190 70L280 50"/>
  ${P.map(([x, y], i) => `<circle class="hx__p" style="--d:${i * 0.18}s" cx="${x}" cy="${y}" r="7"/>`).join('')}
  <circle class="hx__ball" r="4" cx="40" cy="115"/>`;
};

// 5 Revenue-driven: four income streams as rising columns under a climbing line
const revenue = () => {
  const L = ['SPONSORS', 'MEMBERSHIPS', 'TICKETS', 'MERCH'];
  return `${[0, 1, 2, 3].map((i) => `<g class="hr hr${i}"><rect class="hr__bar" x="${28 + i * 82}" y="${70 + (3 - i) * 8}" width="56" height="${120 - (3 - i) * 8}" rx="6"/>${T(56 + i * 82, 208, L[i], 'middle', 'hud-t hud-t--s')}</g>`).join('')}
  <path class="hr__grid" d="M18 70H342M18 110H342M18 150H342"/>
  <path class="hr__line" d="M30 150C90 140 120 118 170 108S260 70 330 34"/><circle class="hr__end" cx="330" cy="34" r="6"/>`;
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
  ['PLANS', plans], ['SUPPORT · LIVE', support], ['BRAND KIT', branding], ['MATCH MODEL', pitch], ['REVENUE STREAMS', revenue], ['INSIGHTS · LIVE', insights], ['SPORTS', sports],
];
export const tunnelArt = (i) => {
  const [label, fn] = ART[i % ART.length];
  if (fn === plans) return hud(label, '', plans()).replace('<svg class="hud__svg"', '<svg class="hud__svg hud__svg--blank"');   // HTML cards over an empty frame
  return hud(label, fn(), fn === sports ? '<canvas class="hm__3d"></canvas>' : '');
};
