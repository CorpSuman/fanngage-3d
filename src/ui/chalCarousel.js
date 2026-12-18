// The Challenges as a rounded carousel: the cards stand on an arc (a ring seen from the front), the current one in the
// middle facing you, its neighbours turning away round the curve and fading. The round arrow buttons, the arrow keys
// (while focus is in it), a drag or swipe, a sideways trackpad swipe, or a click on a side card turn it; it loops.
// Reduced motion: it changes without the glide.
// Its entrance (ccarIntro.play(from), called by depth.js once the stadium has landed and its lights have blinked): the cards
// fade in where they stand on the arc, once the stadium's lights have blinked on.
import { gsap } from 'gsap';

const STEP = 22;          // degrees each card turns away per place from the middle
const GAP = [1.1, 0.95];  // centre spacing in card widths: the middle to the first side card, then each further one
const DEPTH = 0.28;       // how far back (card widths x places squared) the side cards stand
const PERSP = 1500;       // the view's CSS perspective (site.css .ccar__view)
const SHOW = 2;           // cards shown on each side of the current one (the rest are hidden behind; the view's sides fade out)
const GLIDE = 0.8;        // seconds for one turn
const INTRO = { ring: 1.45, spin: 540, appear: 0.9 }; // the entrance: the cards fade in where they stand (appear s); ring/spin: the old rise-and-revolve, kept for later
export const ccarIntro = { play() {}, hide() {}, show() {} };

export function initChalCarousel({ reduced }) {
  const root = document.querySelector('.ccar');
  if (!root) return null;
  const ring = root.querySelector('.ccar__ring');
  const items = [...root.querySelectorAll('.ccar__item')];
  const n = items.length;
  const cur = root.querySelector('.ccar__count .cur');
  const state = { pos: 0 };   // the ring's turn, in cards (a float while gliding)
  let index = 0, tween = null, aim = 0;   // aim: where the ring is heading (whole cards)
  const intro = { s: 1, spin: 0, op: 1, lift: 0, k: 1 };   // the entrance: s 0 ring .. 1 arc, the ring's turn, opacity, drop to the stadium (px), scale

  const wrap = (o) => ((((o + n / 2) % n) + n) % n) - n / 2;      // an offset in -n/2..n/2
  const layout = () => {
    const w = items[0].offsetWidth || 360;
    const s = intro.s, rr = w * INTRO.ring;
    ring.style.transform = intro.lift || intro.k !== 1 ? `translate3d(0, ${intro.lift.toFixed(1)}px, 0) scale(${intro.k.toFixed(4)})` : '';
    items.forEach((el, i) => {
      const o = wrap(i - state.pos), d = Math.abs(o), sg = Math.sign(o);
      // on the arc: spaced so no two cards overlap (each place's x is set where it shows after the perspective)
      const z = -w * DEPTH * d * d;
      const xs = sg * w * (GAP[0] * Math.min(d, 1) + GAP[1] * Math.max(0, d - 1));
      const ax = (xs * (PERSP - z)) / PERSP, ay = d * d * 6, ar = o * STEP;
      const vis = Math.max(0, 1 - Math.max(0, d - SHOW + 0.4) / 0.6);
      const aop = vis * (1 - Math.min(1, d) * 0.42 - Math.max(0, d - 1) * 0.3);
      // in the ring (the entrance): evenly round a turning circle
      const th = ((i - state.pos) / n) * 360 + intro.spin, tr = (th * Math.PI) / 180;
      const rx = rr * Math.sin(tr), rz = rr * Math.cos(tr) - rr, rop = 0.25 + 0.75 * (0.5 + 0.5 * Math.cos(tr));
      const L = (a, b) => a + (b - a) * s;
      const x = L(rx, ax), y = L(0, ay), zz = L(rz, z), r = s < 1 ? L(th, ar) : ar;
      const op = L(rop, aop) * intro.op;
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${zz.toFixed(1)}px) rotateY(${r.toFixed(2)}deg)`;
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = String(100 - Math.round(L(1 - Math.cos(tr), d) * 10));
      el.style.visibility = op > 0.002 ? 'visible' : 'hidden';
      el.classList.toggle('is-active', d < 0.5);
      el.setAttribute('aria-hidden', String(d >= 0.5));
    });
  };
  const go = (to) => {
    const target = Math.round(to); aim = target;
    index = ((target % n) + n) % n;
    cur.textContent = String(index + 1).padStart(2, '0');
    tween?.kill();
    if (reduced) { state.pos = target; layout(); return; }
    tween = gsap.to(state, { pos: target, duration: GLIDE, ease: 'power3.out', onUpdate: layout });
  };
  const by = (d) => go(aim + d);

  root.querySelector('.ccar__btn--prev').addEventListener('click', () => by(-1));
  root.querySelector('.ccar__btn--next').addEventListener('click', () => by(1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); by(1); }
  });
  // a click on a side card brings it to the middle (the shortest way round)
  items.forEach((el, i) => el.addEventListener('click', () => { if (!drag.moved) go(Math.round(state.pos) + wrap(i - Math.round(state.pos))); }));

  // drag / swipe: the ring follows the pointer, then settles on the nearest card
  const view = root.querySelector('.ccar__view');
  const drag = { on: false, x: 0, from: 0, moved: false };
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag.on = true; drag.moved = false; drag.x = e.clientX; drag.from = state.pos;
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag.on) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (!drag.moved) return;
    tween?.kill();
    state.pos = drag.from - dx / (items[0].offsetWidth || 360) * 1.1;
    layout();
  });
  window.addEventListener('pointerup', () => {
    if (!drag.on) return;
    drag.on = false;
    if (drag.moved) go(Math.round(state.pos));
    setTimeout(() => { drag.moved = false; }, 0);
  });
  // a sideways trackpad swipe (snap.js lets horizontal wheels over [data-hscroll] through): one card per gesture
  let lastWheel = 0, acc = 0, used = false;
  root.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 220) { acc = 0; used = false; }
    lastWheel = now; acc += e.deltaX;
    if (!used && Math.abs(acc) > 40) { by(Math.sign(acc)); used = true; }   // then wait for the gesture to end
  }, { passive: false });

  // the entrance. from: the stadium's middle, in px from the view's centre (down is +)
  let itl = null;
  ccarIntro.play = (from = 300) => {
    itl?.kill();
    if (reduced) { Object.assign(intro, { s: 1, spin: 0, op: 1, lift: 0, k: 1 }); layout(); return; }
    // they simply appear where they stand, as the stadium's lights come on (asked for: no rising or revolving)
    Object.assign(intro, { s: 1, spin: 0, op: 0, lift: 0, k: 1 });
    itl = gsap.to(intro, { op: 1, duration: INTRO.appear, ease: 'power2.out', onUpdate: layout });
    return itl;
  };
  ccarIntro.hide = () => { itl?.kill(); itl = gsap.to(intro, { op: 0, duration: 0.35, ease: 'power2.in', onUpdate: layout }); };
  ccarIntro.show = () => { itl?.kill(); Object.assign(intro, { s: 1, spin: 0, op: 1, lift: 0, k: 1 }); layout(); };
  ccarIntro.total = INTRO.appear;

  layout();
  window.addEventListener('resize', layout);
  document.fonts?.ready.then(layout);
  return { go, items };
}
