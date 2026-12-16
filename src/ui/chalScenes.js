// The Challenges told by the landed stadium (desktop, WebGL): hovering or focusing a challenge plays its scene in the stadium
// seen from the top, with a caption on its darkened pitch. Two halves, kept in step through `chalState`:
// - stadium.js (the live stadium) and hero.js (its frames) change the stadium itself (uChal: index, strength, time, param): greys or dims the stands,
//   darkens the pitch under the caption, turns it (Global), colours its quarters (Scattered) or hazes it (Data)
// - this module draws the rest on a 2D canvas over it (rings, dots, icons, a week strip, bars, arcs, a radar) and shows the
//   caption (CHALLENGES.items[i].scene in content.js)
// The geometry comes from the end frame (public/hero/seq/s_39.webp, 1600 x 1000): the stadium (roof) is 700 x 869 px, the
// pitch 0.451 x 0.54 of it, the roof's inner edge 0.714 x 0.748 of it; hero.js sizes the stadium so the pitch box (the
// infographic figure) is PITCH_W of its width, centred on the figure. Phones and no-WebGL keep the SVG infographics.
import { gsap } from 'gsap';
import { CHALLENGES } from '../content/content.js';

export const chalState = { i: -1, k: 0, t: 0, w: 0, vis: 0, dx: 0, dy: 0 };

const ST_SCALE = 0.86;                        // as hero.js
const PITCH_W = 0.47;                         // as hero.js: the figure's width as a share of the stadium's
const ST_ASPECT = 869 / 700;
const PITCH = [0.451, 0.54];                  // the pitch's size as a share of the stadium's (end frame)
const ROOF_IN = [0.714, 0.748];               // the roof's inner edge (where the stands end)
const BLUE = '#007BFF';
// a still moment of each scene for reduced motion
const STILL = [3, 1.1, 4.2, 3.0, 3, 3, 3, 2.2];
// Matchday Gaps: Monday .. Sunday, Saturday is the match day; seconds each day is shown
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MATCH = 5;
const DAY_T = [0.55, 0.55, 0.55, 0.55, 0.55, 1.5, 0.55];
const WEEK = DAY_T.reduce((a, b) => a + b, 0);

// simple line icons on a 24 grid
const ICON = {
  tv: 'M3 7h18v11H3z M8 21h8 M12 18v3 M9 3l3 4 3-4',
  game: 'M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2L15 14H9l-1.8 2A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z M7 11v3 M5.5 12.5h3 M16 12h.01 M18 13.5h.01',
  music: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  play: 'M3 5h18v14H3z M10 9v6l5-3z',
  ticket: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M14 7v2 M14 11v2 M14 15v2',
  shirt: 'M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  chat: 'M4 5h16v11H9l-5 4z',
  cart: 'M3 4h2l2.4 11h10.6l2-8H6.2 M9 20h.01 M17 20h.01',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2 20a7 7 0 0 1 14 0 M16 4.5a3.5 3.5 0 0 1 0 6.5 M18 14a6 6 0 0 1 4 6',
  mega: 'M3 10v4h4l7 5V5L7 10z M17 9a4 4 0 0 1 0 6 M19.5 6.5a7.5 7.5 0 0 1 0 11',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3.2 3 14.8 0 18 M12 3c-3 3.2-3 14.8 0 18',
};
const PATHS = Object.fromEntries(Object.entries(ICON).map(([k, d]) => [k, new Path2D(d)]));

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function initChalScenes({ reduced, enabled }) {
  const fig = document.querySelector('.infographic');
  if (!fig || !enabled) return { set() {} };
  const mq = window.matchMedia('(min-width: 901px)');
  const html = document.documentElement;
  const sync = () => html.classList.toggle('has-scenes', mq.matches);
  sync();
  mq.addEventListener('change', sync);

  const cv = document.createElement('canvas');
  cv.className = 'chal-fx';
  cv.setAttribute('aria-hidden', 'true');
  const cap = document.createElement('p');
  cap.className = 'chal-cap';
  cap.setAttribute('aria-hidden', 'true');           // the card's own text says the same to screen readers
  fig.append(cv, cap);
  const ctx = cv.getContext('2d');

  let want = -1, cur = -1, k = 0, t = 0, level = 1, drawn = false;
  let W = 0, H = 0, dpr = 1, fg = '#fff';
  const TALL = 1.5;                              // the canvas's height in screen heights (site.css .chal-fx: 150vh)

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * TALL * dpr); // taller than the screen: nothing near the stadium's foot is cut
  };
  resize();
  window.addEventListener('resize', resize);

  function icon(name, x, y, size, color, lw = 1.8) {
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color; ctx.lineWidth = (lw * 24) / size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(PATHS[name]);
    ctx.restore();
  }
  function badge(name, x, y, r, a = 1) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    icon(name, x, y, r * 1.1, BLUE, 2);
    ctx.restore();
  }
  // a superellipse point (the roof's rounded-rectangle shape) at angle a, half sizes rx, ry
  const ring = (a, rx, ry) => {
    const c = Math.cos(a), s = Math.sin(a), n = 0.5;
    return [Math.sign(c) * Math.pow(Math.abs(c), n) * rx, Math.sign(s) * Math.pow(Math.abs(s), n) * ry];
  };
  const label = (txt, x, y, size, color, align = 'center') => {
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y);
  };

  // ---- the scenes; g: geometry in px about the stadium's centre (0, 0) ----
  const SCENES = [
    // 0 Low Engagement Platforms: the same plain post card again and again on the pitch, no reactions (the stands go grey in hero.js)
    (g, t) => {
      const cw = g.pw * 0.78, ch = g.ph * 0.24, gx = g.pw * 0.08, gy = g.ph * 0.06;
      const x0 = -cw - gx / 2, y0 = -g.ph * 0.42;
      for (let j = 0; j < 6; j++) {
        const cx = x0 + (j % 2) * (cw + gx), cy = y0 + Math.floor(j / 2) * (ch + gy);
        const a = sstep(0, 0.6, t * 1.6 - j * 0.35);
        if (a <= 0) continue;
        ctx.save(); ctx.globalAlpha *= a;
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(cx + 8, cy + 8, ch - 16, ch - 16);
        ctx.fillRect(cx + ch, cy + 10, cw - ch - 10, 5);
        ctx.fillRect(cx + ch, cy + 20, (cw - ch - 10) * 0.6, 5);
        icon('chat', cx + cw - 30, cy + ch - 12, 11, 'rgba(255,255,255,0.4)', 1.6);
        label('0', cx + cw - 18, cy + ch - 12, 10, 'rgba(255,255,255,0.5)', 'left');
        ctx.restore();
      }
    },
    // 1 One-Sided Communication: the club broadcasts (rings out from the centre to the stands); the fans' replies never leave the stands
    (g, t) => {
      for (let n = 0; n < 3; n++) {
        const p = (t / 2.4 + n / 3) % 1;
        ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5;
        ctx.globalAlpha = g.a * (1 - p) * sstep(0, 0.1, p) * 0.9;
        ctx.beginPath(); ctx.ellipse(0, 0, 26 + (g.rx * 1.02 - 26) * p, 26 + (g.ry * 1.02 - 26) * p, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = g.a;
      for (let j = 0; j < 8; j++) {                     // the fans' replies: greyed, crossed out, in the stands
        const [x, y] = ring((j / 8) * Math.PI * 2 + 0.4, (g.rx + g.pw) / 2 + 6, (g.ry + g.ph) / 2 + 6);
        const a = 0.55 + 0.3 * Math.sin(t * 2 + j);
        ctx.save(); ctx.globalAlpha *= a;
        icon('chat', x, y, 24, '#fff', 1.8);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 12, y + 12); ctx.lineTo(x + 12, y - 12); ctx.stroke();
        ctx.restore();
      }
      badge('mega', 0, g.ph * 0.12, 24);
    },
    // 2 Fragile Loyalty: its fans (blue dots) stream out to other
    //   entertainment: four labelled badges close beside it, two each side, greying out on the way
    (g, t) => {
      const x = g.sw * 0.42, y = g.sh * 0.42, yb = Math.min(y, g.bot - g.cy - 40); // the roof's four corners, just outside its ring; the bottom two kept on screen
      const dest = [['tv', 'TV', -x, -y], ['game', 'GAMING', x, -y], ['music', 'MUSIC', -x, yb], ['play', 'STREAMING', x, yb]];
      for (let j = 0; j < 72; j++) {
        const d = dest[j % 4];
        const life = 2.8, p = ((t + hash(j) * life) % life) / life;
        const a0 = Math.atan2(d[3] / g.sh, d[2] / g.sw) + (hash(j + 9) - 0.5) * 1.1;
        const [sx, sy] = ring(a0, g.rx * 0.9 + g.pw * 0.1, g.ry * 0.9 + g.ph * 0.1);
        const e = p * p;
        const px = sx + (d[2] - sx) * e, py = sy + (d[3] - sy) * e;
        const x2 = sx + (d[2] - sx) * Math.max(0, e - 0.06), y2 = sy + (d[3] - sy) * Math.max(0, e - 0.06);
        ctx.globalAlpha = g.a * sstep(0, 0.12, p) * (1 - sstep(0.85, 1, p)) * Math.min(1, t * 0.8);
        const c = p < 0.4 ? BLUE : 'rgb(175,185,200)';
        ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = g.a;
      dest.forEach(([n, nm, bx, by]) => {
        badge(n, bx, by, 30);
        label(nm, bx, by > 0 ? by - 46 : by + 46, 11, fg);   // the bottom two labelled above, clear of the screen edge
      });
    },
    // 3 Matchday Gaps: a week on the pitch; the stands fill and light up on the match day only (hero.js reads the level)
    (g, t) => {
      const { day, f } = weekAt(t);
      const w = g.pw * 1.7, cw = w / 7, y = -g.ph * 0.2, h = cw * 1.15;
      for (let d = 0; d < 7; d++) {
        const x = -w / 2 + d * cw;
        const isMatch = d === MATCH, isNow = d === day;
        ctx.fillStyle = isMatch ? (isNow ? BLUE : 'rgba(0,123,255,0.45)') : 'rgba(255,255,255,0.06)';
        ctx.strokeStyle = isNow ? '#fff' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = isNow ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(x + 2, y, cw - 4, h, 5); ctx.fill(); ctx.stroke();
        label(DAYS[d], x + cw / 2, y + h / 2, Math.round(cw * 0.36), isMatch || isNow ? '#fff' : 'rgba(255,255,255,0.55)');
      }
      label('MATCH', -w / 2 + MATCH * cw + cw / 2, y - 12, 9, '#fff');
      // engagement over the week: flat, a spike on the match day; drawn up to the day shown
      const by = y + h + g.ph * 0.42, top = g.ph * 0.3;
      const val = (d) => (d === MATCH ? 1 : 0.08 + 0.04 * hash(d));
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-w / 2, by); ctx.lineTo(w / 2, by); ctx.stroke();
      ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath();
      const upto = day + f;
      for (let s = 0; s <= 70; s++) {
        const u = (s / 70) * 7; if (u > upto + 0.5) break;
        const d = Math.min(6, Math.floor(u)), fr = u - d;
        const v0 = val(d), v1 = val(Math.min(6, d + 1));
        const v = d === MATCH - 1 || d === MATCH ? v0 + (v1 - v0) * (fr * fr * (3 - 2 * fr)) : v0 + (v1 - v0) * fr;
        const x = -w / 2 + (u / 7) * w;
        s ? ctx.lineTo(x, by - v * top) : ctx.moveTo(x, by - v * top);
      }
      ctx.stroke();
      label('ENGAGEMENT', -w / 2, by + 14, 9, 'rgba(255,255,255,0.5)', 'left');
    },
    // 4 Limited Monetization: what the stands send to tickets, merch and sponsors mostly fades on the way; the bars stay low
    (g, t) => {
      const names = [['ticket', 'TICKETS', 0.26], ['shirt', 'MERCH', 0.18], ['star', 'SPONSORS', 0.3]];
      const bw = g.pw * 0.36, gap = g.pw * 0.2, base = g.ph * 0.62, top = g.ph * 1.0;
      const x0 = -(bw * 3 + gap * 2) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x0 - 6, base - top); ctx.lineTo(-x0 + 6, base - top); ctx.stroke(); ctx.setLineDash([]);
      label('POTENTIAL', x0 - 6, base - top - 10, 9, 'rgba(255,255,255,0.6)', 'left');
      names.forEach(([ic, nm, v], j) => {
        const x = x0 + j * (bw + gap);
        const grow = sstep(0, 1.2, t - j * 0.15) * v * (1 + 0.05 * Math.sin(t * 2 + j));
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, base - top, bw, top);
        ctx.fillStyle = BLUE; ctx.fillRect(x, base - top * grow, bw, top * grow);
        icon(ic, x + bw / 2, base + 16, 16, '#fff', 1.7);
        label(nm, x + bw / 2, base + 34, 8, 'rgba(255,255,255,0.7)');
        for (let n = 0; n < 9; n++) {                 // the flow from the stands: most of it fades before it arrives
          const life = 2.4, p = ((t + hash(j * 17 + n) * life) % life) / life;
          const [sx, sy] = ring(hash(j * 31 + n) * Math.PI * 2, g.rx * 0.85 + g.pw * 0.15, g.ry * 0.85 + g.ph * 0.15);
          const tx = x + bw / 2, ty = base - top * grow;
          const arrive = hash(j * 7 + n) < 0.2;
          ctx.globalAlpha = g.a * sstep(0, 0.1, p) * (arrive ? 1 - sstep(0.9, 1, p) : 1 - sstep(0.25, 0.55, p));
          ctx.fillStyle = BLUE;
          ctx.beginPath(); ctx.arc(sx + (tx - sx) * p, sy + (ty - sy) * p, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = g.a;
      });
    },
    // 5 Global Fan Disconnect: on the pitch, a dotted globe turning slowly; fans light up all over it and reach for the club
    //   (the blue pin in the middle), but their dashed lines stop short with a grey ring. All inside the pitch
    (g, t) => {
      const cx = 0, cy = g.ph * 0.18, R = Math.min(g.pw * 0.96, g.ph * 0.7);
      const spin = reduced ? 0.6 : t * 0.25;
      const P = (lat, lon) => {                          // a point on the globe's front (z > 0 = facing us)
        const l = lon + spin;
        return [cx + R * Math.cos(lat) * Math.sin(l), cy - R * Math.sin(lat), Math.cos(lat) * Math.cos(l)];
      };
      ctx.fillStyle = 'rgba(10,14,22,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgb(150,165,190)';                // the globe: a lattice of dots, the far side left out
      for (let la = -75; la <= 75; la += 15) for (let lo = 0; lo < 360; lo += 12) {
        const [x, y, z] = P((la * Math.PI) / 180, (lo * Math.PI) / 180);
        if (z <= 0) continue;
        ctx.globalAlpha = g.a * (0.15 + 0.45 * z); ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = g.a * 0.6; ctx.strokeStyle = 'rgb(150,165,190)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      const FANS = Array.from({ length: 16 }, (_, j) => [(hash(j + 21) - 0.5) * 1.9, (j / 16) * Math.PI * 2 + hash(j + 40) * 0.3]);
      FANS.forEach(([la, lo], j) => {
        const [x, y, z] = P(la, lo);
        if (z <= 0.05) return;
        const q = (t * 0.5 + hash(j + 5)) % 1;           // a line reaches for the club and stops short, again and again
        const reach = 0.62 * sstep(0, 0.55, q);
        const ex = x + (cx - x) * reach, ey = y + (cy - y) * reach;
        ctx.globalAlpha = g.a * z * (1 - sstep(0.8, 1, q));
        ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
        if (q > 0.5) {                                  // where it stops: a grey ring, short of the club
          ctx.strokeStyle = 'rgb(175,185,200)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = g.a * Math.min(1, z * 1.6);
        const pulse = 3.8 + 1.4 * Math.sin(t * 3 + j);
        ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = g.a;                            // the club, in the middle
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.stroke();
      label('CLUB', cx, cy + 24, 10, '#fff');
    },
    // 6 Scattered Digital Channels: each quarter of the stadium in its own colour (stadium.js), one app on each, ringed in its colour
    (g) => {
      [['ticket', 'TICKETS', -1, -1, '#007BFF'], ['chat', 'SOCIAL', 1, -1, '#7DC4FF'], ['cart', 'SHOP', -1, 1, '#E6EDF7'], ['users', 'FORUM', 1, 1, '#5C6B85']].forEach(([n, nm, sx, sy, c]) => {
        const x = sx * g.sw * 0.27, y = clamp(sy * g.sh * 0.3, -g.cy + 90, H - g.cy - 80);
        ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.stroke();
        badge(n, x, y, 24);
        ctx.save(); ctx.fillStyle = 'rgba(10,14,22,0.7)';
        ctx.beginPath(); ctx.roundRect(x - 34, y + 30, 68, 18, 9); ctx.fill(); ctx.restore();
        label(nm, x, y + 39, 10, '#fff');
      });
    },
    // 7 Low Data Visibility: a haze over the stadium (hero.js); a radar sweeps the pitch and finds almost nothing
    (g, t) => {
      const cols = 5, rows = 7, w = g.pw * 1.7, h = g.ph * 1.45, x0 = -w / 2, y0 = -g.ph * 0.5;
      const cx = 0, cy = y0 + h / 2, ang = t * 1.6;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
      const grad = ctx.createConicGradient(ang, cx, cy);
      grad.addColorStop(0, 'rgba(0,123,255,0.5)'); grad.addColorStop(0.12, 'rgba(0,123,255,0)'); grad.addColorStop(1, 'rgba(0,123,255,0)');
      ctx.fillStyle = grad; ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = 'rgba(0,123,255,0.9)'; ctx.lineWidth = 2;  // the sweep's arm, inside the pitch
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * h, cy + Math.sin(ang) * h); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = x0 + (c * w) / cols, y = y0 + (r * h) / rows;
        ctx.strokeRect(x + 2, y + 2, w / cols - 4, h / rows - 4);
      }
      [[1, 2], [3, 5]].forEach(([c, r]) => {
        const x = x0 + (c + 0.5) * (w / cols), y = y0 + (r + 0.5) * (h / rows);
        label('?', x, y, 16, 'rgba(255,255,255,0.55)');
      });
    },
  ];

  function weekAt(tt) {
    let u = tt % WEEK, day = 0;
    while (u > DAY_T[day]) { u -= DAY_T[day]; day++; }
    return { day: Math.min(6, day), f: u / DAY_T[Math.min(6, day)] };
  }

  function draw() {
    const vis = chalState.vis;
    const a = k * vis;
    cap.style.opacity = a.toFixed(3);
    if (a < 0.002 || cur < 0) {
      if (drawn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); drawn = false; }
      return;
    }
    drawn = true;
    const fw = fig.offsetWidth, sw = (fw / PITCH_W) * ST_SCALE, sh = sw * ST_ASPECT;
    const r = fig.getBoundingClientRect();
    const g = {
      a, sw, sh, pw: (PITCH[0] * sw) / 2, ph: (PITCH[1] * sh) / 2, rx: (ROOF_IN[0] * sw) / 2, ry: (ROOF_IN[1] * sh) / 2,
      cy: r.top + r.height / 2 + chalState.dy,        // the stadium's centre on screen (for keeping things on screen)
      bot: Math.min(H, fig.closest('.depth__stage')?.getBoundingClientRect().bottom ?? H), // where the stage (which clips) ends
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H * TALL);
    ctx.translate(W / 2 + chalState.dx, (H * TALL) / 2 + chalState.dy);
    ctx.globalAlpha = a;
    SCENES[cur](g, reduced ? STILL[cur] : t);
    ctx.globalAlpha = 1;
    cap.style.transform = `translate(calc(-50% + ${chalState.dx.toFixed(1)}px), ${(-g.ph * 0.93 + chalState.dy).toFixed(1)}px)`;
    cap.style.width = `${(g.pw * 1.84).toFixed(0)}px`;
  }

  gsap.ticker.add((_, dtMs) => {
    const dt = Math.min(0.1, dtMs / 1000);
    if (want !== cur) {
      k = reduced ? 0 : Math.max(0, k - dt / 0.22);
      if (k <= 0) { cur = want; t = 0; if (cur >= 0) cap.textContent = CHALLENGES.items[cur].scene || ''; fg = getComputedStyle(fig).color || '#fff'; }
    } else if (cur >= 0) k = reduced ? 1 : Math.min(1, k + dt / 0.5);
    if (cur >= 0) t += dt;
    const tt = reduced && cur >= 0 ? STILL[cur] : t;
    let w = 0;
    if (cur === 3) {                                   // Matchday: the stands' level (bright on the match day, empty otherwise)
      const { day } = weekAt(tt);
      level += ((day === MATCH ? 1.3 : 0.32) - level) * (1 - Math.exp(-dt * (reduced ? 60 : 7)));
      w = level;
    } else level = 1;
    Object.assign(chalState, { i: cur, k, t: tt, w });
    draw();
  });

  return { set(i) { want = mq.matches ? i : -1; } };
}
