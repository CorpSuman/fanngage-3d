// The platform chapter's one stylised Back Office screen (markup: dashboard() in page.js): a tilted panel with cards
// floating in front of it at different depths (CSS 3D, `--z` per card). The pointer turns the whole thing a little
// (TILT, eased each frame on the GSAP ticker) so the floating cards slide against the panel (parallax); scrolling past
// lifts it gently (RISE). A blurred blue glow behind it and two very blurred Back Office screens far behind on each side
// (deeper still, so they slide the most). Hovering it brings it to life: the screen loops through its views (overview,
// news articles, standings; `VIEW_S` each, the side-menu item follows), the percentages count up and keep climbing a
// little, the donut fills, the loyalty tiers' numbers tick up, the activity bars breathe. Reduced motion: the resting
// tilt only, no hover animation.
import gsap from 'gsap';
import { PLATFORM } from '../content/content.js';

const BASE = [16, -20, 7];     // resting tilt: rotateX, rotateY, rotateZ (deg)
const TILT = [7, 10];          // how far the pointer turns it (deg at the window's edge)
const EASE = 4;                // how quickly it follows (per second)
const RISE = 60;               // px it drifts up while it crosses the screen
const GHOST = [3.2, 26, 18];   // the back screens: scroll speed (x RISE, against the panel), pointer shift (px), inward turn (deg)
const VIEW_S = 2.6;            // seconds per screen view while hovered
const CLIMB = 0.08;            // how far the percentages keep climbing while hovered (share of their value)

export function initDashboard({ reduced }) {
  const fig = document.querySelector('.dash');
  if (!fig) return;
  const tilt = fig.querySelector('.dash__tilt');
  const ghosts = [...fig.querySelectorAll('.dash__ghost')];
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const set = () => {
    const r = fig.getBoundingClientRect();
    const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));   // -1..1 across the screen
    // the back screens, one each side, mirrored: they move faster than the panel on scroll and against the pointer
    ghosts.forEach((g, i) => {
      const s = i ? -1 : 1;
      g.style.transform = `perspective(1400px) translate(${(-cur.x * GHOST[1]).toFixed(1)}px, ${(p * RISE * GHOST[0]).toFixed(1)}px) rotateY(${s * GHOST[2]}deg) scale(0.92)`;
    });
    tilt.style.transform = `translateY(${(p * RISE).toFixed(1)}px) rotateX(${(BASE[0] - cur.y * TILT[0]).toFixed(2)}deg) rotateY(${(BASE[1] + cur.x * TILT[1]).toFixed(2)}deg) rotateZ(${BASE[2]}deg)`;
  };
  if (reduced) { cur.x = cur.y = 0; set(); return; }
  live(fig);
  addEventListener('pointermove', (e) => { target.x = (e.clientX / innerWidth) * 2 - 1; target.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  gsap.ticker.add((_, dt) => {
    const r = fig.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;   // off screen: nothing to do
    const k = Math.min(1, (dt / 1000) * EASE);
    cur.x += (target.x - cur.x) * k; cur.y += (target.y - cur.y) * k;
    set();
  });
}

// the hover animation: views loop, counters count, tiers tick
function live(fig) {
  const views = [...fig.querySelectorAll('.dash__view')], menu = [...fig.querySelectorAll('[data-menu]')];
  const title = fig.querySelector('[data-dash-title]'), sub = fig.querySelector('[data-dash-sub]');
  const counts = [...fig.querySelectorAll('[data-count]')].map((el) => ({ el, to: +el.dataset.count, v: { n: +el.dataset.count } }));
  const ring = fig.querySelector('[data-ring]'), ticks = [...fig.querySelectorAll('[data-tick]')].map((el) => ({ el, base: +el.dataset.tick, n: +el.dataset.tick }));
  const VIEWS = PLATFORM.dash.views;
  const fmt = (c, n) => (c.el.dataset.prefix || '') + n.toFixed(+(c.el.dataset.dec || 0)) + (c.el.dataset.suffix || '');
  let on = false, view = 0, loop = null, tickT = null;
  const show = (i) => {
    view = i;
    views.forEach((v, k) => v.classList.toggle('is-on', k === i));
    menu.forEach((m) => m.classList.toggle('is-on', m.dataset.menu === VIEWS[i].menu));
    title.textContent = VIEWS[i].title; sub.textContent = VIEWS[i].sub;
  };
  const draw = () => counts.forEach((c) => {
    c.el.textContent = fmt(c, c.v.n);
    if (c.el.closest('.dash__donut') && ring) ring.setAttribute('stroke-dasharray', c.v.n.toFixed(1) + ' 100');
  });
  fig.addEventListener('pointerenter', () => {
    if (on) return; on = true; fig.classList.add('is-live');
    // count up from zero, then keep climbing slowly
    counts.forEach((c) => {
      gsap.killTweensOf(c.v);
      gsap.timeline({ onUpdate: draw })
        .fromTo(c.v, { n: 0 }, { n: c.to, duration: 1.4, ease: 'power3.out', onUpdate: draw })
        .to(c.v, { n: c.to * (1 + CLIMB), duration: 9, ease: 'sine.inOut', onUpdate: draw });
    });
    loop = setInterval(() => show((view + 1) % views.length), VIEW_S * 1000);
    tickT = setInterval(() => ticks.forEach((t) => {
      t.n += Math.round(Math.random() * t.base * 0.004 + 1);
      t.el.textContent = t.n.toLocaleString('en-US');
      t.el.classList.add('dash__tick-up'); setTimeout(() => t.el.classList.remove('dash__tick-up'), 500);
    }), 700);
  });
  fig.addEventListener('pointerleave', () => {
    if (!on) return; on = false; fig.classList.remove('is-live');
    clearInterval(loop); clearInterval(tickT);
    show(0);
    counts.forEach((c) => { gsap.killTweensOf(c.v); gsap.to(c.v, { n: c.to, duration: 0.8, ease: 'power2.out', onUpdate: draw }); });
    ticks.forEach((t) => { t.n = t.base; t.el.textContent = t.base.toLocaleString('en-US'); });
  });
}
