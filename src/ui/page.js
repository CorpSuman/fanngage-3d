// Builds the whole page from src/content/content.js. Every message is real HTML; WebGL only decorates it.
// Flow: [depth stage: hero -> (zoom through the image) -> challenges] -> solutions (a track rising 15deg to the right)
// -> platform (pass-by) -> key features (pass-by, 3D phone wall) -> revenue -> why -> about -> contact.
import { SPORTS_STOP,
  CHAPTERS, NAV, CTA, HERO, CHALLENGES, SOLUTIONS, PLATFORM, FEATURES, REVENUE, WHY, ABOUT, CONTACT, FOOTER, HEADINGS,
} from '../content/content.js';
import { motionIcon, uiIcon } from './infographics.js';
import { tunnelArt } from './tunnelArt.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ROOT_ICONS = ["<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 9a2 2 0 0 0 0 4v3h18v-3a2 2 0 0 0 0-4V6H3z\" transform=\"translate(0 1)\"/><path d=\"M14 7v10\" stroke-dasharray=\"1.5 2\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"7\" y=\"2.5\" width=\"10\" height=\"19\" rx=\"2.5\"/><path d=\"M11 18.5h2\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 11l11-5v12L3 13z\"/><path d=\"M14 9.5a3 3 0 0 1 0 5M6 14l1.5 5.5\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 3l-5 3 2.5 3L8 8v12h8V8l2.5 1L21 6l-5-3a4 4 0 0 1-8 0z\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M8 20h8M12 16v4\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18\"/></svg>","<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>"];
const pad = (n) => String(n).padStart(2, '0');
const MARK = `<svg viewBox="0 0 108 60" aria-hidden="true"><path d="M43.433 60H15.6949L23.8088 33.3187L9.15527 22.6665H54.7872L43.433 60Z"/><path d="M87.3324 0C100.703 0 110.268 12.9938 106.359 25.848L95.9715 60H68.2342L78.7083 25.56C79.7505 22.1325 77.1991 18.6667 73.6337 18.6667H27.4646L0 0H87.3324Z"/></svg>`;

// a headline as masked lines (each line slides up out of its mask); `accent` words are set in Ngage Blue
// the one stylised Back Office screen (platform chapter): a tilted panel with floating cards, after the Back Office
// Figma components (blue rail with the N, grouped side menu, search, tables with status chips, the blue button).
// Decorative: one role="img" with a text alternative; src/ui/dashboard.js gives it the pointer parallax
function dashboard(d) {
  const ico = { grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>', image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2 4 3"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', home: '<path d="M4 11l8-6 8 6v8H4z"/><path d="M10 19v-5h4v5"/>', chart: '<path d="M4 19h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>' };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ico[k]}</svg>`;
  const a = d.activity, t = d.trend, max = Math.max(...a.bars);
  const pts = t.points.map((v, i) => [(i / (t.points.length - 1)) * 300, 92 - (v / 64) * 84]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const line = a.bars.map((v, i) => [((i + 0.5) / a.bars.length) * 300, 96 - (v / max) * 70 - 14]);
  const lpath = line.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const hot = pts[7];
  return `<figure class="dash" data-cursor="Back Office" role="img" aria-label="${esc(d.alt)}">
        ${d.ghosts.map((g, i) => `<img class="dash__ghost dash__ghost--${i ? 'r' : 'l'}" src="/screens/admin/admin-${g}.jpg" alt="" aria-hidden="true" loading="lazy" />`).join('')}
        <div class="dash__glow" aria-hidden="true"></div>
        <div class="dash__tilt" aria-hidden="true">
          <div class="dash__shadow"></div>
          <div class="dash__panel">
            <div class="dash__rail"><img src="/brand/fanngage-mark.svg" alt="" class="dash__mark" />${d.rail.map(([l, k], i) => `<span class="dash__railitem${i ? '' : ' is-on'}">${svg(k)}<b>${esc(l)}</b></span>`).join('')}</div>
            <div class="dash__side">${d.side.map(([g, items]) => `<p>${esc(g)}</p>${items.map((it) => `<span data-menu="${esc(it)}" class="${it === 'Overview' ? 'is-on' : ''}">${esc(it)}</span>`).join('')}`).join('')}</div>
            <div class="dash__main">
              <div class="dash__top"><span class="dash__search">${svg('search')}${esc(d.search)}</span><span class="dash__bell">${svg('bell')}<i></i></span><span class="dash__avatar"></span></div>
              <div class="dash__hello"><b data-dash-title>${esc(d.hello)}</b><small data-dash-sub>${esc(d.sub)}</small></div>
              <div class="dash__views">
              <div class="dash__grid dash__view is-on">
                <div class="dash__card dash__card--bars"><div class="dash__head"><b>${esc(a.title)}</b><span class="dash__pill">${esc(a.range)}</span></div>
                  <svg viewBox="0 0 300 110" class="dash__chart" preserveAspectRatio="none">${[24, 50, 76].map((y) => `<path d="M0 ${y}H300" class="dash__grid-l"/>`).join('')}${a.bars.map((v, i) => `<rect x="${(i / a.bars.length) * 300 + 9}" y="${96 - (v / max) * 70}" width="12" height="${(v / max) * 70}" rx="6" class="dash__bar${i === a.bars.length - 1 ? ' is-hot' : ''}"/>`).join('')}<path d="${lpath}" class="dash__line"/></svg>
                  <div class="dash__axis">${a.months.map((m) => `<span>${esc(m)}</span>`).join('')}</div></div>
                <div class="dash__card dash__card--table"><div class="dash__head"><b>${esc(d.articles.title)}</b><span class="dash__btn">+ ${esc(d.articles.action)}</span></div>
                  ${d.articles.rows.map((r) => `<div class="dash__row"><span>${esc(r)}</span><em>${esc(d.articles.status)}</em></div>`).join('')}</div>
                <div class="dash__card dash__card--trend"><div class="dash__head"><b>${esc(t.title)}</b><span class="dash__pill">${esc(a.range)}</span></div>
                  <svg viewBox="0 0 300 100" class="dash__chart" preserveAspectRatio="none"><defs><linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#007bff" stop-opacity="0.22"/><stop offset="1" stop-color="#007bff" stop-opacity="0"/></linearGradient></defs>${[30, 60].map((y) => `<path d="M0 ${y}H300" class="dash__grid-l"/>`).join('')}<path d="${path} L300 100 L0 100Z" fill="url(#dashFill)"/><path d="${path}" class="dash__line dash__line--thick"/><path d="M${hot[0]} ${hot[1]}V100" class="dash__grid-l dash__grid-l--dash"/><circle cx="${hot[0]}" cy="${hot[1]}" r="4.5" class="dash__dot"/></svg>
                  <span class="dash__tag" style="left:${(hot[0] / 3).toFixed(1)}%;top:${(hot[1] / 100 * 62 + 18).toFixed(1)}%">${esc(t.tag)}</span></div>
              </div>
              <div class="dash__view dash__card dash__list"><div class="dash__head"><b>${esc(d.articles.title)}</b><span class="dash__btn">+ ${esc(d.articles.action)}</span></div>
                ${d.news.map(([n, s, dt]) => `<div class="dash__row"><span>${esc(n)}</span><small>${esc(dt)}</small><em class="${s === 'Published' ? '' : 'is-soft'}">${esc(s)}</em></div>`).join('')}</div>
              <div class="dash__view dash__card dash__list dash__list--table"><div class="dash__row dash__row--head">${d.table.head.map((h) => `<span>${esc(h)}</span>`).join('')}</div>
                ${d.table.rows.map((r, i) => `<div class="dash__row${i ? '' : ' is-top'}">${r.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`).join('')}</div>
              </div>
            </div>
          </div>
          <div class="dash__float dash__float--donut"><div class="dash__head"><b>${esc(d.engagement.title)}</b></div>
            <div class="dash__donut"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" class="dash__ring"/><circle cx="21" cy="21" r="15.9" class="dash__ring dash__ring--on" pathLength="100" stroke-dasharray="${parseFloat(d.engagement.value)} 100" data-ring="${parseFloat(d.engagement.value)}"/></svg><b data-count="${parseFloat(d.engagement.value)}" data-suffix="%">${esc(d.engagement.value)}</b></div>
            <div class="dash__legend">${d.engagement.legend.map(([l, v], i) => `<span><i class="${i ? 'is-soft' : ''}"></i>${esc(l)} <b>${esc(v)}</b></span>`).join('')}</div></div>
          <div class="dash__float dash__float--list"><div class="dash__head"><b>${esc(d.loyalty.title)}</b></div>
            ${d.loyalty.rows.map(([l, v], i) => `<div class="dash__row"><span><i class="dash__tier dash__tier--${i}"></i>${esc(l)}</span><b data-tick="${v.replace(/,/g, '')}">${esc(v)}</b></div>`).join('')}</div>
          <div class="dash__float dash__float--rev"><div class="dash__icons"><span>${svg('home')}</span><span>${svg('chart')}</span></div>
            <div class="dash__revtext"><b>${esc(d.revenue.title)}</b><strong data-count="${parseFloat(d.revenue.value)}" data-prefix="+" data-suffix="%" data-dec="1">${esc(d.revenue.value)}</strong><small>${esc(d.revenue.note)}</small></div></div>
        </div>
      </figure>`;
}

function headline(lines, accent = [], tag = 'h2', cls = '') {
  const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, '');
  const acc = new Set(accent.map(norm));
  const inner = lines
    .map((line) => {
      const words = line.split(' ').map((w) => (acc.has(norm(w)) ? `<em>${esc(w)}</em>` : esc(w)));
      return `<span class="line"><span>${words.join(' ')}</span></span>`;
    })
    .join('');
  return `<${tag} class="display ${cls}" data-reveal="lines">${inner}</${tag}>`;
}
function lines(text, max = 16) {
  const out = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out;
}
const accentOf = (a) => a.split(' ').map((w) => w.replace(/[^A-Za-z']/g, ''));

// split: the blue part on a line of its own (it never wraps), the rest below it
// accent: the words in blue, if not the whole first part
function opener(id, heading, text, { max = 16, split = false, accent = null } = {}) {
  const [a, b] = heading;
  return `
    <header class="opener">
      ${headline(split ? [a, b] : lines(`${a} ${b}`, max), accent || accentOf(a))}
      ${text ? `<p class="aside" data-reveal="fade">${esc(text)}</p>` : ''}
      <span class="stroke" data-reveal="stroke" aria-hidden="true"></span>
    </header>`;
}

// Revenue 01: the stadium (WebGL, src/gl/ticketStadium.js) with a price pill on hover; the sections as real buttons
// below it carry the same names and prices (keyboard, screen readers, no WebGL). Wired in src/ui/tickets.js
function tiersBlock(t) {
  return `
    <div class="tiers">
      <div class="tiers__stage" data-gl="tiers" aria-hidden="true"><p class="tiers__hint">${esc(t.hint)}</p></div>
      <div class="tiers__pop" aria-hidden="true">
        <div class="tiers__card">
          <span class="tiers__shine" aria-hidden="true"></span>
          <span class="tiers__pop-name"></span>
          <span class="tiers__pop-price"></span>
          <span class="tiers__pop-from">per seat</span>
        </div>
      </div>
      <ul class="tiers__list" aria-label="${esc(t.label)}">
        ${t.items.map((s) => `
          <li><button type="button" class="tiers__btn" data-tier="${esc(s.id)}" data-price="${esc(s.price)}" data-color="${esc(s.color || '')}">
            <span class="tiers__name">${esc(s.name)}</span><span class="tiers__price">${esc(t.from)} <b>${esc(s.price)}</b></span>
          </button></li>`).join('')}
      </ul>
    </div>`;
}

// Revenue 02: a 3D iPhone on its side (WebGL, src/gl/feedPhone.js) whose screen swipes through the club's clips. The
// videos are real elements (the phone's screen textures; without WebGL the picture itself); they change on their own.
// Wired in src/ui/feed.js
function feedBlock(f) {
  const p = f.portrait;
  return `
    <div class="feed">
      <div class="feed__glow" aria-hidden="true"></div>
      <div class="feed__stage" data-gl="feed" aria-hidden="true">
        <div class="feed__videos">
          ${f.videos.map((v, i) => `<video class="feed__video${i ? '' : ' is-on'}" src="${esc(v)}" ${f.end ? `data-end="${f.end}"` : ''} muted loop playsinline preload="${i ? 'metadata' : 'auto'}"></video>`).join('')}
        </div>
      </div>
      ${p ? `<figure class="pfeed" role="img" aria-label="${esc(p.alt)}">
        <div class="pfeed__tilt" aria-hidden="true">
          <i class="pfeed__shadow"></i>
          <div class="pfeed__body">
            ${Array.from({ length: 14 }, (_, k) => `<i class="pfeed__layer" style="--i:${k + 1}"></i>`).join('')}
            <i class="pfeed__btn pfeed__btn--a"></i><i class="pfeed__btn pfeed__btn--b"></i><i class="pfeed__btn pfeed__btn--c"></i>
            <div class="pfeed__phone">
              <video class="pfeed__video" src="${esc(p.src)}" muted loop playsinline preload="metadata"></video>
              <i class="pfeed__island"></i>
              <div class="pfeed__notes">${p.notes.map((n) => `<div class="pfeed__note"><span class="pfeed__ico"><img src="/brand/fanngage-mark.svg" alt="" /></span><div><b>${esc(n.title)}</b><span>${esc(n.text)}</span></div><small>${esc(n.time)}</small></div>`).join('')}</div>
            </div>
          </div>
          <div class="pfeed__float pfeed__float--live"><span class="pfeed__dot"></span><div><small>${esc(p.live.label)}</small><b>${esc(p.live.value)}</b></div></div>
          <div class="pfeed__float pfeed__float--stat"><div><small>${esc(p.stat.label)}</small><b>${esc(p.stat.value)}</b></div><span class="pfeed__bars">${p.stat.bars.map((h) => `<i style="height:${h}%"></i>`).join('')}</span></div>
        </div>
      </figure>` : ''}
    </div>`;
}

// Revenue 06: four fans (head to chest, WebGL, src/gl/loyaltyFan.js) drawn as blue dither particles; the pointer burns
// through to each one's metal underneath (after React Bits DitherVeil)
function loyaltyBlock(l) {
  return `
    <div class="loyal">
      <div class="loyal__stage" data-gl="loyalty" aria-hidden="true"><p class="loyal__hint">${esc(window.matchMedia('(pointer: coarse)').matches ? l.hintTouch : l.hint)}</p></div>
    </div>`;
}

// Revenue 05: the fantasy pitch in 3D (src/gl/fantasyPitch.js); without WebGL the copy stands alone
function fantasyBlock(f) {
  return `
    <div class="fantasy">
      <div class="fantasy__stage" data-gl="fantasy" aria-hidden="true"><p class="fantasy__hint">${esc(window.matchMedia('(pointer: coarse)').matches ? f.hintTouch : f.hint)}</p></div>
    </div>`;
}

// Revenue 08: the fan galaxy (src/ui/fanGalaxy.js). The card is the Ticketing glass card (tiers__pop / tiers__card); the list is the
// segments as plain text (visually hidden; shown when the canvas is not available)
function galaxyBlock(g) {
  return `
    <div class="galaxy">
      <div class="galaxy__stage" data-gl="galaxy" aria-hidden="true"><p class="galaxy__hint">${esc(g.hint)}</p></div>
      <div class="tiers__pop galaxy__pop" aria-hidden="true">
        <div class="tiers__card galaxy__profile">
          <span class="tiers__shine" aria-hidden="true"></span>
          <div class="gp__head">
            <div class="gp__avatar">
              <svg class="gp__ring" viewBox="0 0 64 64"><circle class="gp__ring-bg" cx="32" cy="32" r="28"/><circle class="gp__ring-fg" cx="32" cy="32" r="28"/></svg>
              <svg class="gp__face" viewBox="0 0 24 24"><circle cx="12" cy="9" r="4.2"/><path d="M3.8 21c.6-4.6 4-7 8.2-7s7.6 2.4 8.2 7z"/></svg>
            </div>
            <div class="gp__who"><span class="tiers__pop-name"></span><span class="tiers__pop-from"></span></div>
            <span class="tiers__pop-price"></span>
          </div>
          <div class="gp__chart">
            <svg viewBox="0 0 240 64" preserveAspectRatio="none"><defs><linearGradient id="gpfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4da3ff" stop-opacity="0.55"/><stop offset="1" stop-color="#4da3ff" stop-opacity="0"/></linearGradient></defs><path class="gp__area"/><path class="gp__line"/><circle class="gp__dot" r="3.2"/></svg>
          </div>
          <span class="galaxy__act"></span>
        </div>
      </div>
      <ul class="galaxy__list" aria-label="${esc(g.label)}">
        ${g.segments.map((s) => `<li><strong>${esc(s.name)}</strong>: ${s.fans}% ${esc(g.fansLabel)}, ${s.revenue}% ${esc(g.revenueLabel)}. ${esc(s.action)}</li>`).join('')}
      </ul>
    </div>`;
}

// Revenue 07: the globe from space (src/ui/reachGlobe.js); without WebGL the copy stands alone
function reachBlock() {
  return `<div class="reach"><div class="reach__stage" data-gl="reach" aria-hidden="true"></div></div>`;
}

// Revenue 04: the club store in 3D (src/gl/merchStore.js); without WebGL the copy stands alone
function merchBlock(st) {
  return `
    <div class="merch">
      <div class="merch__stage" data-gl="merch" aria-hidden="true"><p class="merch__hint">${esc(window.matchMedia('(pointer: coarse)').matches ? st.hintTouch : st.hint)}</p></div>
      <i class="merch__hit" aria-hidden="true"></i>
      <div class="tiers__pop merch__pop" aria-hidden="true">
        <div class="tiers__card merch__card">
          <span class="tiers__shine" aria-hidden="true"></span>
          <span class="tiers__pop-name"></span>
          <span class="tiers__pop-price"></span>
          <span class="tiers__pop-from"></span>
          <span class="merch__detail"></span>
        </div>
      </div>
      <ul class="merch__list" aria-label="Merchandise">${(st.items || []).map((s) => `<li><strong>${esc(s.name)}</strong>: ${esc(s.price)}. ${esc(s.detail)}</li>`).join('')}</ul>
    </div>`;
}

// Revenue 03: the stadium's pitchside boards with the sponsors' banners passing along them (WebGL,
// src/gl/sponsorBoards.js); the banners are also listed here as images, shown as a plain row without WebGL
function sponsorsBlock(sp) {
  return `
    <div class="spons">
      <div class="spons__stage" data-gl="sponsors" aria-hidden="true"><p class="spons__hint">${esc(window.matchMedia('(pointer: coarse)').matches ? sp.hintTouch : sp.hint)}</p></div>
      <ul class="spons__row" aria-label="${esc(sp.label)}">
        ${sp.boards.map((b) => `<li><img src="${esc(b.src)}" alt="${esc(b.name)}" loading="lazy" decoding="async"></li>`).join('')}
      </ul>
    </div>`;
}

const crop = `<i class="crop tl"></i><i class="crop tr"></i><i class="crop bl"></i><i class="crop br"></i>`;

// one icon per challenge, in their order
const CHALLENGE_ICONS = ['news', 'megaphone', 'heartbreak', 'calendar', 'coins', 'globe', 'apps', 'eyeoff'];
// a challenge as a card in the rounded carousel (src/ui/chalCarousel.js): its icon, number, title and text
function challengeCard(it, i, n) {
  return `
    <li class="ccar__item" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}">
      <article class="chcard">
        <span class="chcard__top"><span class="chcard__icon">${uiIcon(CHALLENGE_ICONS[i])}</span><span class="chcard__num">${String(i + 1).padStart(2, '0')}</span></span>
        <h3 class="chcard__title">${esc(it.title)}</h3>
        <p class="chcard__text">${esc(it.text)}</p>
      </article>
    </li>`;
}
const CHEVRON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M14.5 6 8.5 12l6 6' : 'M9.5 6l6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function buildPage(root) {
  root.innerHTML = `
  <a class="skip" href="#solutions">Skip to content</a>
  <div id="loader" aria-hidden="true">
    <div class="loader__mark">${MARK}</div>
    <div class="loader__rule"><span></span></div>
    <p class="loader__count"><span>00</span></p>
  </div>

  <header class="topbar">
    <a class="topbar__logo" href="#hero" aria-label="FanNgage home">
      <img class="logo-light" src="/brand/fanngage-logo-white.svg" alt="FanNgage" width="154" height="14" />
      <img class="logo-dark" src="/brand/fanngage-logo-dark.svg" alt="" width="154" height="14" />
    </a>
    <nav class="topbar__nav" aria-label="Main">
      ${NAV.slice(1).map((n) => `<a href="${n.href}">${esc(n.label)}</a>`).join('')}
    </nav>
    <a class="btn btn--small" href="${CTA.href}" data-cursor="Let's talk">${esc(CTA.demo)}</a>
    <button class="sound-toggle" type="button" aria-pressed="false" aria-label="Play music" title="Music">
      <span class="sound-toggle__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </button>
    <button class="theme-toggle" type="button" aria-pressed="false" aria-label="Light theme" title="Switch theme">
      <span class="theme-toggle__sun">${uiIcon('sun')}</span><span class="theme-toggle__moon">${uiIcon('moon')}</span>
    </button>
  </header>


  <main id="flow">
    <!-- Depth stage: the hero, then a zoom through the image into the challenges (src/scroll/depth.js) -->
    <section class="depth" aria-label="Kick-off and challenges">
      <span id="hero" class="anchor" style="top:0"></span>
      <span id="fan-engagement" class="anchor" style="top:150vh"></span>
      <div class="depth__stage">
        <div class="hero__video" aria-hidden="true"><video src="/hero/hero-video.mp4" muted loop playsinline preload="auto" tabindex="-1"></video></div>
        <div class="hero-layer" data-cursor="Move right to reveal">
          <div class="hero__copy">
            <p class="kicker">Fan engagement platform</p>
            <h1 class="display display--hero" data-reveal="lines">
              <span class="line"><span>${esc(HERO.line1.replace('Fans', ''))}<em>Fans</em></span></span>
              <span class="line"><span>${esc(HERO.line2.replace('Fanbase', ''))}<em>Fanbase</em></span></span>
            </h1>
            <p class="hero__sub" data-reveal="fade">${esc(HERO.subline)}</p>
            <a class="btn" href="${CTA.href}" data-reveal="fade" data-cursor="Let's talk">${esc(CTA.demo)}<span class="btn__arrow">→</span></a>
          </div>
          <p class="sr-only">Background: two fans in blue shirts raise their scarves on a rooftop above a floodlit stadium in a city at night.</p>
          <p class="hero__scroll" aria-hidden="true"><span></span>Scroll</p>
        </div>

        <div class="sports-layer" aria-hidden="true">
          <p class="display display--m sports__title">${esc(SPORTS_STOP.title[0])} <em>${esc(SPORTS_STOP.title[1])}</em></p>
        </div>

        <div class="challenges-layer">
          <header class="challenges__head">
            <h2 class="display display--m"><em>${esc(HEADINGS.challenges[0])}</em> ${esc(HEADINGS.challenges[1])}</h2>
            <p class="aside">${esc(CHALLENGES.intro)}</p>
          </header>
          <div class="ccar" role="region" aria-roledescription="carousel" aria-label="Challenges" data-hscroll>
            <button type="button" class="ccar__btn ccar__btn--prev" aria-label="Previous challenge">${CHEVRON(-1)}</button>
            <div class="ccar__view"><ol class="ccar__ring">${CHALLENGES.items.map((it, i) => challengeCard(it, i, CHALLENGES.items.length)).join('')}</ol></div>
            <button type="button" class="ccar__btn ccar__btn--next" aria-label="Next challenge">${CHEVRON(1)}</button>
            <p class="ccar__count" aria-live="polite"><span class="cur">01</span> / ${String(CHALLENGES.items.length).padStart(2, '0')}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- The answer: one solution per scroll step, on a track rising 15 degrees to the right -->
    <section id="solutions" class="chapter solutions" data-steps="${SOLUTIONS.items.length + 1}">
      <div class="solutions__stage">
        <div class="solutions__track">
          <article class="spanel spanel--intro">
            ${headline(['FanNgage is', 'Redefining', 'Clubs & Fans', 'Connections'], ['FanNgage', 'is', 'Redefining'], 'h2', 'display--l')}
            <p class="spanel__sub">${esc(SOLUTIONS.intro)}</p>
          </article>
          ${SOLUTIONS.items.map((it, i) => `
          <article class="spanel">
            <div class="spanel__icon">${motionIcon(it.icon)}</div>
            <div class="spanel__body">
              <p class="spanel__no">${pad(i + 1)} / ${pad(SOLUTIONS.items.length)}</p>
              <h3 class="spanel__title">${esc(it.title)}</h3>
              <p class="spanel__sub">${esc(it.text)}</p>
              <p class="spanel__impact"><span>${esc(SOLUTIONS.impactLabel)}</span>${esc(it.impact)}</p>
            </div>
          </article>`).join('')}
        </div>
        <p class="solutions__count" aria-hidden="true"><span class="cur">00</span> / ${pad(SOLUTIONS.items.length)}</p>
      </div>
    </section>

    <!-- The platform: pass-by; the admin screens are a choice below the frame -->
    <section id="platform" class="chapter platform">
      ${opener('platform', HEADINGS.platform, PLATFORM.text, { max: 12 })}
      ${dashboard(PLATFORM.dash)}
      <p class="platform__cta"><a class="btn" href="${CTA.href}" data-cursor="Let's talk">${esc(CTA.call)}<span class="btn__arrow">→</span></a></p>
    </section>

    <!-- The app: pass-by; a 3D wall of Fan App screens, the chosen feature's phone flies out (src/gl/phoneWall.js) -->
    <section id="key-features" class="chapter features-sec">
      <div class="features-sec__grid">
        <div class="features-sec__wall" data-gl="phones" data-cursor="Fan App" aria-hidden="true"></div>
        <div class="features-sec__list">
          ${headline(FEATURES.heading, ['Fans'], 'h2', 'display--m')}
          <p class="aside">${esc(FEATURES.intro)}</p>
          <ol class="features">
            ${FEATURES.items.map((f, i) => `
              <li><button type="button" data-feature="${i}" aria-pressed="${i === 0}">
                <span class="features__no">${pad(i + 1)}</span>
                <span class="features__title">${esc(f.title)}</span>
                <span class="features__text">${esc(f.text)}</span>
              </button></li>`).join('')}
          </ol>
        </div>
      </div>
    </section>

    <!-- Revenue: a line runs down from the blue words of the heading (the page follows it down), then splits into eight
         strings like roots, one to each revenue stream (built from DOM positions, src/scroll/revenue.js); each name
         links to its own scene. Then the scenes, stacked in depth: scrolling zooms the
         current one out and fades it while the next one comes in (z-index order, no vertical flow) -->
    <section id="revenue" class="chapter revenue">
      ${opener('revenue', HEADINGS.revenue, REVENUE.subline, { split: true })}
      <nav class="roots" aria-label="${esc(REVENUE.rootLabel)}">
        <svg class="roots__svg" aria-hidden="true"><g class="roots__strings"></g></svg>
        <span class="roots__dot" aria-hidden="true"></span>
        <ol class="roots__list">
          ${REVENUE.items.map((it, i) => `
            <li class="roots__item" style="--c:${i + 1}"><a href="#revenue-${i + 1}"><i class="roots__tip" aria-hidden="true"></i><span class="row__no roots__icon" aria-hidden="true">${ROOT_ICONS[i] || pad(i + 1)}</span><span class="roots__name">${esc(it.title)}</span></a></li>`).join('')}
        </ol>
      </nav>
      <div class="rstack" style="--n:${REVENUE.items.length}">
        ${REVENUE.items.map((_, i) => `<span class="anchor rstack__anchor" id="revenue-${i + 1}" style="--i:${i}"></span>`).join('')}
        <div class="rstack__stage">
          ${REVENUE.items.map((it, i) => `
            <article class="rscene${it.tiers ? ' rscene--tiers' : ''}${it.feed ? ' rscene--feed' : ''}${it.loyalty ? ' rscene--loyal' : ''}${it.sponsors ? ' rscene--spons' : ''}${it.store ? ' rscene--merch' : ''}${it.fantasy ? ' rscene--fantasy' : ''}${it.reach ? ' rscene--reach' : ''}${it.insights ? ' rscene--galaxy' : ''}" data-rscene="${i}" aria-labelledby="rscene-${i}">
              <span class="rscene__no" aria-hidden="true">${pad(i + 1)}</span>
              <div class="rscene__copy">
                <p class="kicker"><span>${pad(i + 1)}</span>${esc(REVENUE.streamLabel)}</p>
                <h3 class="display display--l rscene__title" id="rscene-${i}">${it.heading ? esc(it.heading).replace(esc(it.blue || ''), (w) => (w ? `<em>${w}</em>` : w)) : esc(it.title)}</h3>
                <p class="rscene__sub">${esc(it.text)}</p>
              </div>
              ${it.tiers ? tiersBlock(it.tiers) : ''}${it.feed ? feedBlock(it.feed) : ''}${it.loyalty ? loyaltyBlock(it.loyalty) : ''}${it.sponsors ? sponsorsBlock(it.sponsors) : ''}${it.store ? merchBlock(it.store) : ''}${it.fantasy ? fantasyBlock(it.fantasy) : ''}${it.reach ? reachBlock() : ''}${it.insights ? galaxyBlock(it.insights) : ''}
            </article>`).join('')}
          <p class="rstack__count" aria-hidden="true"><span class="cur">01</span> / ${pad(REVENUE.items.length)}</p>
        </div>
      </div>
    </section>

    <!-- Why FanNgage: a stadium tunnel. The section pins and the camera walks into the tunnel with scroll: a Blender-rendered
         stadium tunnel plays under the scroll (public/why/tunnel), and each reason comes out of the light at its far end, holds on screen (text one side, graphic the
         other, swapping every step), then passes overhead as the next one emerges. The end opens onto the logo
         and "Start the Journey" (src/scroll/roadmap.js) -->
    <section id="feature-services" class="chapter why">
      <div class="why__bg" aria-hidden="true"><div class="why__bg-pin"><img class="why__bg-img" src="/why/stadium-pitch.webp" alt="" loading="lazy" decoding="async" /></div></div>
      ${opener('feature-services', HEADINGS.why, `${WHY.subline} ${WHY.intro}.`, { max: 14, accent: ['FanNgage'] })}
      <div class="tunnel" style="--n:${WHY.items.length + 1}">
        <div class="tunnel__stage">
          <canvas class="tunnel__film" aria-hidden="true"></canvas>
          <div class="tunnel__glow" aria-hidden="true"></div>
          <div class="tunnel__exit" aria-hidden="true"></div>
          <ol class="tunnel__steps">
            ${WHY.items.map((it, i) => `
            <li class="tstep${i % 2 ? ' tstep--flip' : ''}${it.title.split(' ')[0].length > 9 ? ' tstep--wide' : ''}" data-i="${i}">
              <div class="tstep__text">
                <span class="tstep__no">${pad(i + 1)}<em> / ${pad(WHY.items.length)}</em></span>
                <h3>${esc(it.title).replace(/^(\S+)/, '<em>$1</em>')}</h3>
                <p>${esc(it.text)}</p>
              </div>
              <div class="tstep__art" aria-hidden="true"><div class="tstep__artbox">${tunnelArt(i)}</div></div>
            </li>`).join('')}
          </ol>
          <div class="tunnel__rail" aria-hidden="true"><b></b></div>
        </div>
      </div>
    </section>

    <!-- One community -->
    <section id="about-us" class="chapter about">
      <div class="about__grid">
        <div>
          ${opener('about-us', [ABOUT.heading[0], ABOUT.heading[1]], ABOUT.subline, { max: 10 })}
          <div class="about__cols">
            <div data-reveal="fade"><h3 class="label">Mission</h3><p>${esc(ABOUT.mission)}</p></div>
            <div data-reveal="fade"><h3 class="label">Vision</h3><p>${esc(ABOUT.vision)}</p></div>
          </div>
        </div>
        <div class="about__globe" data-gl="globe" aria-hidden="true"></div>
      </div>
    </section>

    <!-- Full time -->
    <section id="contact-us" class="chapter contact">
      <header class="opener">
        ${headline(["Let's", 'connect.'], ['connect.'], 'h2', 'display--xl')}
        <p class="aside" data-reveal="fade">${esc(CONTACT.subline)}</p>
      </header>
      <div class="contact__stack">
        <form class="form" novalidate data-animate data-animate-distance="80">
          <h3 class="form__title display">${esc(CONTACT.title)}</h3>
          ${CONTACT.fields.map((f, i) => {
            const id = `f${i}`;
            const type = /email/i.test(f) ? 'email' : 'text';
            return f === 'Message'
              ? `<label class="field field--wide" for="${id}"><span>${esc(f)}</span><textarea id="${id}" name="message" rows="3" required></textarea></label>`
              : `<label class="field" for="${id}"><span>${esc(f)}</span><input id="${id}" name="${esc(f.toLowerCase().replace(/\s+/g, '-'))}" type="${type}" required autocomplete="${type === 'email' ? 'email' : i === 0 ? 'name' : 'organization'}" /></label>`;
          }).join('')}
          <button class="btn btn--on-blue" type="submit" data-cursor="Send">${esc(CONTACT.send)}<span class="btn__arrow">→</span></button>
          <p class="form__status" role="status"></p>
          <div class="helper" aria-hidden="true" data-cursor="Hi!"><img src="/contact/helper.png" alt="" width="450" height="450" loading="lazy" decoding="async" /><i class="helper__lid helper__lid--l"></i><i class="helper__lid helper__lid--r"></i></div>
        </form>
        <div class="offices" data-animate data-animate-distance="60" data-animate-blur="8" data-animate-stagger="0.12">
          <h3 class="label">Where to find us</h3>
          <div class="office office--hq"><span class="regions__region">${esc(CONTACT.hq.region)}</span><p>${esc(CONTACT.hq.address)}</p></div>
          <ul class="regions">
            ${CONTACT.regions.map((r) => `
              <li><span class="regions__region">${esc(r.region)}</span><span class="regions__name">${esc(r.name)}</span>
                <a href="tel:${r.phone.replace(/[^+\d]/g, '')}">${esc(r.phone)}</a><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></li>`).join('')}
          </ul>
        </div>
      </div>
      <footer class="footer">
        <div class="footer__top">
          <span class="footer__logo"><img class="logo-light" src="/brand/fanngage-logo-white.svg" alt="FanNgage" width="180" height="16" /><img class="logo-dark" src="/brand/fanngage-logo-dark.svg" alt="" width="180" height="16" /></span>
          <p>${esc(FOOTER.tagline)}</p>
        </div>
        <div class="footer__links">
          <ul>${FOOTER.nav.map((n) => `<li><a href="${n.href}">${esc(n.label)}</a></li>`).join('')}</ul>
          <ul>${FOOTER.legal.map((n) => `<li><a href="https://fanngage.com${n.href}" target="_blank" rel="noopener">${esc(n.label)}</a></li>`).join('')}</ul>
          <ul>${FOOTER.socials.map((n) => `<li><a href="${n.href}" target="_blank" rel="noopener">${esc(n.label)}</a></li>`).join('')}</ul>
        </div>
        <div class="footer__base"><p>${esc(FOOTER.copyright)}</p><p>${esc(FOOTER.credit)}</p></div>
        <div class="finale" aria-hidden="true">
          <canvas class="finale__wave"></canvas>
          <div class="finale__logo"><img src="/brand/fanngage-logo-white.svg" alt="" width="1236" height="112" /></div>
          <div class="finale__fade"></div>
        </div>
      </footer>
    </section>
  </main>`;

  const form = root.querySelector('.form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const status = form.querySelector('.form__status');
    if (!form.checkValidity()) { status.textContent = 'Please fill in every field with a valid work email.'; form.reportValidity(); return; }
    status.textContent = 'Thanks. Sending is not connected in this preview yet; please write to one of the contacts below.';
  });
}
