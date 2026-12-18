// Paged scrolling (desktop, fine pointer): each scroll gesture (a wheel flick, a trackpad swipe, PageDown/Space/arrow keys) glides to
// the next scene and stops there; it never rests in between. The stops are the scenes: the hero, the Challenges (the stadium
// landed), each Solutions step, the Platform, Key Features, the Revenue opener and each of its eight scenes, Why FanNgage (its
// opening and the road's end), About and Contact. Sections taller than the screen get a stop for each screenful. The glide is
// a long ease-in-out (Lenis scrollTo), so the scenes' own scroll-driven motion (the stadium's turn, the track, the stack) plays
// smoothly through it. Not used with reduced motion, on touch screens or on narrow ones (they keep the normal scroll); links
// and the scrollbar still work, and the next flick goes to the next scene from wherever you are.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { roadStops } from './roadmap.js';

const TUNNEL_S = 2.6;
const HAND_S = 3.4;    // seconds the glide from the landed Challenges to Solutions takes (the stadium hands over and dives: stadium.js)  // seconds a glide between two tunnel steps takes
const softEase = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);   // sine ease-in-out
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);   // cubic ease-in-out
const QUIET = 90;      // ms with no wheel events before a new gesture can start (a trackpad's tail never starts a second step)
const MIN_GAP = 0.12;  // stops closer than this (screens) are merged
const HERO_S = 4.6;    // seconds the hero's stadium transition takes, whole (plus 0.6 s): a slow, cinematic move
// its ease: a gentle start, a steady middle, and a long soft landing, so the zoomed stadium settles in as the Challenges' base unhurried
const heroEase = (x) => { const a = 0.55 * x + 0.45 * (x * x * (3 - 2 * x)), b = 1 - Math.pow(1 - x, 2.2); return a * (1 - x) + b * x; };   // (a mild start blending into a long ease-out)

export function initSnap({ scroller, reduced }) {
  const lenis = scroller?.lenis;
  const can = window.matchMedia('(min-width: 901px) and (pointer: fine)');
  if (!lenis || reduced) return { stops: () => [] };

  let stops = [], heroEnd = 0;
  const build = () => {
    const vh = window.innerHeight, doc = document.documentElement.scrollHeight - vh;
    const top = (el) => el.getBoundingClientRect().top + window.scrollY;
    const out = [0];
    // a section that is not scene-driven: one stop if it fits the screen, else a stop for each screenful
    const fill = (sec) => {
      if (!sec) return;
      const t = top(sec), h = sec.offsetHeight;
      // marked groups (`data-snap="name"`): a stop at the section's top, then one that centres each group in the screen under the header
      const marks = [...sec.querySelectorAll('[data-snap]')];
      if (marks.length) {
        out.push(t);
        const head = document.querySelector('header')?.offsetHeight || 0;
        new Set(marks.map((m) => m.dataset.snap)).forEach((g) => {
          const rs = marks.filter((m) => m.dataset.snap === g).map((m) => m.getBoundingClientRect());
          const mid = (Math.min(...rs.map((r) => r.top)) + Math.max(...rs.map((r) => r.bottom))) / 2 + window.scrollY;
          out.push(Math.min(t + h - vh, mid - (head + vh) / 2));
        });
        return;
      }
      if (h <= 1.25 * vh) { out.push(t + Math.max(0, (h - vh) / 2)); return; }
      const n = Math.max(1, Math.ceil((h - vh) / (0.95 * vh))), step = (h - vh) / n;
      for (let k = 0; k <= n; k++) out.push(t + k * step);
    };
    const depth = document.querySelector('.depth');
    if (depth) {
      heroEnd = top(depth) + depth.offsetHeight - vh;
      const mid = parseFloat(depth.dataset.mid);                                     // the stop in the middle: the stadium as an ice hockey arena
      if (mid > 0) out.push(top(depth) + mid * (depth.offsetHeight - vh));
      out.push(heroEnd);                                                             // the Challenges, the stadium landed: one scroll from the hero, no stop on the way
    }
    const sol = document.querySelector('.solutions');
    if (sol) {                                                                       // each Solutions step
      const n = sol.querySelectorAll('.spanel').length, a = top(sol), b = a + sol.offsetHeight - vh;
      for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / Math.max(1, n - 1));
    }
    fill(document.querySelector('#platform'));
    fill(document.querySelector('#key-features'));
    const rev = document.querySelector('#revenue');
    if (rev) {                                                                       // the opener, then each scene
      out.push(top(rev));
      const tips = [...rev.querySelectorAll('.roots__tip')];                         // the heading, then the root names, then the first scene
      if (tips.length) out.push(Math.max(...tips.map((t) => t.getBoundingClientRect().top + window.scrollY)) - vh * 0.7);
      document.querySelectorAll('.rstack__anchor').forEach((a) => out.push(top(a)));
    }
    const why = document.querySelector('#feature-services');
    if (why) { out.push(top(why)); roadStops().forEach((y) => out.push(y)); }          // its opening, then the rider on each step of the road, then the landing
    fill(document.querySelector('#about-us'));
    fill(document.querySelector('#contact-us'));
    out.push(doc);
    stops = out.filter((y) => y >= 0 && y <= doc + 1).sort((a, b) => a - b)
      .filter((y, i, arr) => i === 0 || y - arr[i - 1] > MIN_GAP * vh);
  };
  ScrollTrigger.addEventListener('refresh', build);
  window.addEventListener('resize', () => requestAnimationFrame(build));
  window.addEventListener('load', build);
  build();

  let moving = false, lastWheel = 0;
  // the hero's stadium transition (0 to the Challenges) is the slowest glide, about 6 s, with its own ease; the other scenes take 1.2 to 2.2 s
  const inHero = (from, to) => Math.max(from, to) <= (heroEnd || window.innerHeight * 1.9) + 4;
  // between two steps of the Why FanNgage tunnel: a longer glide on a soft sine ease (its top speed about half the cubic's)
  const inTunnel = (from, to) => { const t = document.querySelector('.tunnel:not(.is-flat)'); if (!t) return false; const top = t.getBoundingClientRect().top + window.scrollY, bot = top + t.offsetHeight - window.innerHeight; return Math.min(from, to) >= top - 4 && Math.max(from, to) <= bot - window.innerHeight * 0.5; };
  // between the landed Challenges and the first Solutions stop (the stadium hands over and dives into the bowl)
  const inHand = (from, to) => { const sol = document.getElementById('solutions'); if (!sol || !heroEnd) return false; const st = sol.getBoundingClientRect().top + window.scrollY; return Math.min(from, to) >= heroEnd - 4 && Math.max(from, to) <= st + 4; };
  const duration = (from, to) => {
    const vh = window.innerHeight, dist = Math.abs(to - from), end = heroEnd || vh * 1.9;
    if (inHero(from, to)) return Math.max(2.4, 0.8 + HERO_S * Math.min(1, dist / end));   // (even the short first zoom is unhurried)
    const ab = document.getElementById('about-us'), at = ab ? ab.getBoundingClientRect().top + window.scrollY : Infinity;
    if (from < at - vh * 0.3 && to >= at - vh * 0.3 && to < at + vh) return 3.0;   // out of the tunnel into About: unhurried, the globe zooms out on the way
    if (inTunnel(from, to)) return TUNNEL_S;                                          // Why FanNgage: each step glides slowly, softly
    if (inHand(from, to)) return HAND_S;                                              // Challenges <> Solutions: one stadium, unhurried
    return 1.2 + Math.min(1, (dist / vh) * 0.35);
  };
  const go = (y) => {
    moving = true;
    lenis.scrollTo(y, {
      duration: duration(lenis.scroll, y), easing: inHero(lenis.scroll, y) ? heroEase : inTunnel(lenis.scroll, y) || inHand(lenis.scroll, y) ? softEase : ease, lock: true, force: true,
      onComplete: () => { setTimeout(() => { moving = false; }, 120); },
    });
  };
  const step = (dir) => {
    if (!stops.length) return;
    const cur = lenis.scroll, tol = window.innerHeight * 0.04;
    const to = dir > 0 ? stops.find((y) => y > cur + tol) : [...stops].reverse().find((y) => y < cur - tol);
    if (to != null) go(to);
  };
  const live = () => can.matches && !lenis.isStopped && !lenis.isLocked && !document.documentElement.classList.contains('lenis-stopped');

  // wheel and trackpad: one gesture, one scene
  window.addEventListener('wheel', (e) => {
    if (!can.matches || e.ctrlKey) return;                                           // (pinch zoom is left alone)
    if (e.target.closest?.('textarea, select, [data-scroll-own]')) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && e.target.closest?.('[data-hscroll]')) return; // a sideways swipe over a carousel is its own
    if (lenis.isStopped) return;
    e.preventDefault(); e.stopImmediatePropagation();                                // Lenis does not also scroll
    const now = performance.now(), quiet = now - lastWheel > QUIET;
    lastWheel = now;
    if (moving && !lenis.isScrolling) moving = false;                                // (a glide cut short by a link or a jump)
    if (moving || !quiet || lenis.isLocked || Math.abs(e.deltaY) < 3) return;
    step(Math.sign(e.deltaY));
  }, { passive: false, capture: true });

  // keys
  window.addEventListener('keydown', (e) => {
    if (moving && !lenis.isScrolling) moving = false;                                // (a glide cut short: keys work again)
    if (!live() || moving || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable]') || (e.key === ' ' && t.closest?.('button, a, [role="button"]'))) return;
    let dir = 0;
    if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey)) dir = 1;
    else if (['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey)) dir = -1;
    else if (e.key === 'Home') { e.preventDefault(); go(stops[0] ?? 0); return; }
    else if (e.key === 'End') { e.preventDefault(); go(stops[stops.length - 1] ?? 0); return; }
    if (!dir) return;
    e.preventDefault();
    step(dir);
  });

  return { stops: () => stops.slice(), rebuild: build };
}
