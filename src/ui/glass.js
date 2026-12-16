// Glass cards (after React Bits' GlassSurface, plain JS, no React): every card gets a liquid-glass surface.
// Chromium: an SVG filter per card used as a backdrop-filter. A displacement map drawn for the card's own size and
// corner radius (red/blue edge gradients, a calm blurred centre) bends what is behind the card at its edges, with a
// small red/green/blue split, like thick glass. Other browsers (no SVG backdrop filters): the frosted fallback
// (blur, saturation, an inner rim of light). The maps are redrawn when a card changes size. Styles: .glass-* in site.css.
export const GLASS_CARDS = '.spanel__icon, .stop, .tiers__card';

const P = {
  borderWidth: 0.07,    // width of the bending edge, as a share of the card's short side
  brightness: 50,       // the calm centre of the map (50% grey = no shift)
  opacity: 0.93,
  blur: 11,             // softness of the calm centre's edge
  distortionScale: -180,
  offsets: [0, 10, 20], // red, green, blue: a little chromatic split at the edges
  xChannel: 'R', yChannel: 'G',
  mixBlendMode: 'difference',
};
// a card can ask for stronger glass: the price card bends what is behind it much more (a wider, deeper edge, more colour split)
const STRONG = { borderWidth: 0.36, distortionScale: -800, blur: 9, offsets: [0, 26, 52], brightness: 50, opacity: 0.96 };
const paramsFor = (card) => (card.matches('.tiers__card') ? { ...P, ...STRONG } : P);
const NS = 'http://www.w3.org/2000/svg';

// SVG filters inside backdrop-filter work in Chromium only (Safari and Firefox accept nothing or render nothing)
function svgBackdrop() {
  const ua = navigator.userAgent;
  if (/Firefox\//.test(ua) || (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua))) return false;
  const probe = document.createElement('div');
  probe.style.backdropFilter = 'url(#glass)';
  return probe.style.backdropFilter !== '';
}

function displacementMap(w, h, r, id, P) {
  const edge = Math.min(w, h) * (P.borderWidth * 0.5);
  const svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="${NS}"><defs>`
    + `<linearGradient id="r${id}" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient>`
    + `<linearGradient id="b${id}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient>`
    + `<filter id="s${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${P.blur}"/></filter></defs>`
    + `<rect width="${w}" height="${h}" fill="black"/>`
    + `<rect width="${w}" height="${h}" rx="${r}" fill="url(#r${id})"/>`
    + `<rect width="${w}" height="${h}" rx="${r}" fill="url(#b${id})" style="mix-blend-mode:${P.mixBlendMode}"/>`
    + `<rect x="${edge}" y="${edge}" width="${w - edge * 2}" height="${h - edge * 2}" rx="${r}" fill="hsl(0 0% ${P.brightness}% / ${P.opacity})" filter="url(#s${id})"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// one filter: the map, displaced three times (one per colour channel, slightly different strengths), screened together
function makeFilter(id, P) {
  const f = document.createElementNS(NS, 'filter');
  f.setAttribute('id', id);
  f.setAttribute('color-interpolation-filters', 'sRGB');
  ['x', 'y'].forEach((a) => f.setAttribute(a, '0%'));
  ['width', 'height'].forEach((a) => f.setAttribute(a, '100%'));
  const img = document.createElementNS(NS, 'feImage');
  Object.entries({ x: 0, y: 0, width: '100%', height: '100%', preserveAspectRatio: 'none', result: 'map' }).forEach(([k, v]) => img.setAttribute(k, v));
  f.appendChild(img);
  const MATRIX = ['1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'];
  ['red', 'green', 'blue'].forEach((c, i) => {
    const d = document.createElementNS(NS, 'feDisplacementMap');
    Object.entries({ in: 'SourceGraphic', in2: 'map', result: `d${c}`, scale: P.distortionScale + P.offsets[i], xChannelSelector: P.xChannel, yChannelSelector: P.yChannel })
      .forEach(([k, v]) => d.setAttribute(k, v));
    const m = document.createElementNS(NS, 'feColorMatrix');
    Object.entries({ in: `d${c}`, type: 'matrix', values: MATRIX[i], result: c }).forEach(([k, v]) => m.setAttribute(k, v));
    f.append(d, m);
  });
  const b1 = document.createElementNS(NS, 'feBlend');
  Object.entries({ in: 'red', in2: 'green', mode: 'screen', result: 'rg' }).forEach(([k, v]) => b1.setAttribute(k, v));
  const b2 = document.createElementNS(NS, 'feBlend');
  Object.entries({ in: 'rg', in2: 'blue', mode: 'screen', result: 'out' }).forEach(([k, v]) => b2.setAttribute(k, v));
  const soft = document.createElementNS(NS, 'feGaussianBlur');
  Object.entries({ in: 'out', stdDeviation: 0.7 }).forEach(([k, v]) => soft.setAttribute(k, v));
  f.append(b1, b2, soft);
  return { f, img };
}

export function initGlass() {
  const cards = [...document.querySelectorAll(GLASS_CARDS)];
  if (!cards.length) return;
  const svg = svgBackdrop();
  document.documentElement.classList.add(svg ? 'glass-svg' : 'glass-frost');
  cards.forEach((c) => c.classList.add('glass'));
  if (!svg) return;

  const host = document.createElementNS(NS, 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('width', '0'); host.setAttribute('height', '0');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  const defs = host.appendChild(document.createElementNS(NS, 'defs'));
  document.body.appendChild(host);

  const maps = new Map();
  cards.forEach((card, i) => {
    const id = `glass-${i}`;
    const { f, img } = makeFilter(id, paramsFor(card));
    defs.appendChild(f);
    maps.set(card, { img, id, key: '' });
    card.style.setProperty('--glass-filter', `url(#${id})`);
  });
  // layout size (not the transformed box) and corner radius; redraw only when they change
  const draw = (card) => {
    const m = maps.get(card);
    const w = Math.round(card.offsetWidth), h = Math.round(card.offsetHeight);
    if (!w || !h) return;
    const r = Math.min(parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0, w / 2, h / 2);
    const key = `${w}x${h}r${r}`;
    if (key === m.key) return;
    m.key = key;
    m.img.setAttribute('href', displacementMap(w, h, r, m.id, paramsFor(card)));
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target)));
  cards.forEach((c) => { draw(c); ro.observe(c); });
}
