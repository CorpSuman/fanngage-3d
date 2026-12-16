// Paged scrolling (desktop, fine pointer): each scroll gesture (a wheel flick, a trackpad swipe, PageDown/Space/arrow keys) glides to
// the next scene and stops there; it never rests in between. The stops are the scenes: the hero, the Challenges (the stadium
// landed), each Solutions step, the Platform, Key Features, the Revenue opener and each of its eight scenes, Why FanNgage (its
// opening and the road's end), About and Contact. Sections taller than the screen get a stop for each screenful. The glide is
// a long ease-in-out (Lenis scrollTo), so the scenes' own scroll-driven motion (the stadium's turn, the track, the stack) plays
// smoothly through it. Not used with reduced motion, on touch screens or on narrow ones (they keep the normal scroll); links
// and the scrollbar still work, and the next flick goes to the next scene from wherever you are.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { roadStops } from './roadmap.js';

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);   // cubic ease-in-out
const QUIET = 90;      // ms with no wheel events before a new gesture can start (a trackpad's tail never starts a second step)
const MIN_GAP = 0.12;  // stops closer than this (screens) are merged
const HERO_MID = 0.09;  // the mid stop of the hero transition, as a share of its scroll (0.17 screens): the first scroll zooms in until the fans are at chest height, still in view, with the heading and the button gone; the next scroll carries on into the Challenges
const HERO_S = 6.0;    // seconds the hero's stadium transition takes, whole (plus 0.6 s): a slow, cinematic move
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
      if (h <= 1.25 * vh) { out.push(t + Math.max(0, (h - vh) / 2)); return; }
      const n = Math.max(1, Math.ceil((h - vh) / (0.95 * vh))), step = (h - vh) / n;
      for (let k = 0; k <= n; k++) out.push(t + k * step);
    };
    const depth = document.querySelector('.depth');
    if (depth) {
      heroEnd = top(depth) + depth.offsetHeight - vh;
      out.push(top(depth) + (depth.offsetHeight - vh) * HERO_MID);                   // a mid stop: the zoomed stadium, before it turns
      out.push(heroEnd);                                                             // the Challenges, the stadium landed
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
  const duration = (from, to) => {
    const vh = window.innerHeight, dist = Math.abs(to - from), end = heroEnd || vh * 1.9;
    if (inHero(from, to)) return Math.max(2.6, 0.6 + HERO_S * Math.min(1, dist / end));   // (even the short first zoom is unhurried)
    return 1.2 + Math.min(1, (dist / vh) * 0.35);
  };
  const go = (y) => {
    moving = true;
    lenis.scrollTo(y, {
      duration: duration(lenis.scroll, y), easing: inHero(lenis.scroll, y) ? heroEase : ease, lock: true, force: true,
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
