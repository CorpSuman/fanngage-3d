// Scroll choreography for the DOM: text reveals, the active chapter in the top bar and dots, the challenge cards and
// their infographic, the solutions track (rising 15 degrees to the right, one solution per scroll step), the platform
// screen picker and the key-feature buttons. The hero -> challenges depth move lives in src/scroll/depth.js.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTERS, CHALLENGES } from '../content/content.js';
import { playVideoLoader } from '../ui/videoLoader.js';
import { animatedContent } from '../ui/animatedContent.js';

let setChapterFn = () => {};
export const setChapter = (id) => setChapterFn(id);
// the solutions track position for the WebGL stadium behind it (src/gl/stadium.js): f = step position (0..n-1, eased)
export const solutionsState = { f: 0, n: 1 };
const narrow = () => window.matchMedia('(max-width: 900px)').matches;

export function initChapters({ reduced, onFeature, onChallenge }) {
  // ---- reveals ----
  if (!reduced) {
    document.documentElement.classList.add('anim');
    const once = (el, vars, start = 'top 86%') =>
      ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => gsap.to(el, vars) });
    document.querySelectorAll('[data-reveal="lines"]').forEach((h) => {
      if (h.closest('.hero-layer')) return; // the hero plays after the loader
      ScrollTrigger.create({
        trigger: h, start: 'top 88%', once: true,
        onEnter: () => gsap.to(h.querySelectorAll('.line > span'), { y: 0, duration: 1.25, ease: 'expo.out', stagger: 0.09 }),
      });
    });
    // the text blocks and rows use the AnimatedContent effect (src/ui/animatedContent.js, after React Bits): they rise, fade and ease into place as they scroll in
    document.querySelectorAll('[data-reveal="fade"]').forEach((el) => { if (!el.closest('.hero-layer')) animatedContent(el, { distance: 60, delay: 0.1, blur: 8 }); });
    document.querySelectorAll('[data-reveal="row"]').forEach((el, i) => animatedContent(el, { distance: 50, delay: (i % 4) * 0.08, threshold: 0.08 }));
    document.querySelectorAll('[data-reveal="stroke"]').forEach((el) => once(el, { scaleX: 1, duration: 1.6, ease: 'expo.inOut' }, 'top 90%'));
  }

  // ---- active chapter ----
  const chapterNo = document.querySelector('.topbar__chapter .no');
  const chapterName = document.querySelector('.topbar__chapter .name');
  const dots = [...document.querySelectorAll('[data-dot]')];
  let current = '';
  setChapterFn = (id) => {
    const i = CHAPTERS.findIndex((c) => c.id === id);
    if (id === current || i < 0) return;
    current = id;
    if (chapterNo) chapterNo.textContent = String(i).padStart(2, '0');
    if (chapterName) chapterName.textContent = CHAPTERS[i].label;
    dots.forEach((d) => d.classList.toggle('is-active', d.dataset.dot === id));
  };
  document.querySelectorAll('.chapter').forEach((sec) => {
    const prev = sec.previousElementSibling;
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (st) => {
        if (st.isActive) setChapterFn(sec.id);
        else if (st.direction < 0 && prev?.classList.contains('chapter')) setChapterFn(prev.id);
        else if (st.direction < 0) setChapterFn('fan-engagement');
      },
    });
  });
  setChapterFn('hero');

  // ---- challenges: hovering (or focusing) a card expands it and shows its infographic ----
  const grid = document.querySelector('.challenges__grid');
  const cards = [...document.querySelectorAll('.ccard')];
  const groups = [...document.querySelectorAll('.ig')];
  const cap = document.querySelector('.infographic__cap');
  const defaultCap = cap.textContent;
  cap.classList.add('is-idle');
  let active = -1;
  const activate = (i) => {
    if (i === active) return;
    active = i;
    cards.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.setAttribute('aria-expanded', String(k === i)); });
    groups.forEach((g) => g.classList.toggle('is-on', Number(g.dataset.ig) === i));
    cap.textContent = i >= 0 ? CHALLENGES.items[i].title : defaultCap;
    cap.classList.toggle('is-idle', i < 0);
    onChallenge?.(i);                                  // desktop: its scene in the landed stadium (chalScenes.js)
  };
  cards.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') activate(i); });
    c.addEventListener('focus', () => activate(i));
    c.addEventListener('click', () => activate(active === i && !c.matches(':hover') ? -1 : i));
  });
  grid.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') activate(-1); });
  // desktop: each column keeps its closed height (so it stays centred where it is); an opened card makes room by
  // easing the titles below it down, past the column's foot, instead of covering them. Nothing above it, the other
  // column or the stadium (which follows the infographic) moves
  const cols = [...document.querySelectorAll('.ccol')];
  const lockRows = () => {
    if (active >= 0) return;                          // measured closed only
    cols.forEach((col) => { col.style.height = ''; if (!narrow()) col.style.height = `${col.offsetHeight}px`; });
  };
  lockRows();
  document.fonts?.ready.then(lockRows);
  window.addEventListener('resize', lockRows);
  grid.addEventListener('focusout', (e) => { if (!grid.contains(e.relatedTarget)) activate(-1); });

  // ---- solutions: a track rising 15 degrees to the right; each solution holds for its own slice of scroll ----
  const sol = document.querySelector('#solutions');
  const track = sol.querySelector('.solutions__track');
  const panels = [...sol.querySelectorAll('.spanel')];
  const count = sol.querySelector('.solutions__count .cur');
  const A = (15 * Math.PI) / 180, cos = Math.cos(A), sin = Math.sin(A);
  let D = 1000, panelW = 900;
  const layoutTrack = () => {
    if (narrow()) { gsap.set([track, ...panels], { clearProps: 'all' }); return; }
    D = Math.max(820, window.innerWidth * 0.9);
    panelW = panels[1].offsetWidth || 900;
    panels.forEach((p, i) => gsap.set(p, { x: i * D * cos, y: -i * D * sin, xPercent: 0, yPercent: -50 }));
  };
  // each step: a short hold, then a long, gentle glide to the next panel (smootherstep over 80% of the step)
  const stepEase = (f) => { const i = Math.floor(f), t = f - i; const s = Math.min(1, Math.max(0, (t - 0.1) / 0.8)); return i + s * s * s * (s * (s * 6 - 15) + 10); };
  const placeTrack = (p) => {
    const f = stepEase(p * (panels.length - 1) * 1.0001);
    solutionsState.f = f; solutionsState.n = panels.length;
    if (narrow()) return;
    const tx = f * D * cos, ty = -f * D * sin;
    gsap.set(track, { x: window.innerWidth * 0.5 - panelW * 0.42 - tx, y: window.innerHeight * 0.52 - ty });
    panels.forEach((el, i) => { el.style.opacity = String(Math.max(0.08, 1 - Math.abs(i - f) * 0.8)); });
    count.textContent = String(Math.round(f)).padStart(2, '0');
  };
  // the track follows the scroll with some lag, so it glides rather than tracking every wheel tick
  const solP = { p: 0 };
  const solST = ScrollTrigger.create({ trigger: sol, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => gsap.to(solP, { p: st.progress, duration: reduced ? 0 : 1.2, ease: 'power3.out', overwrite: true, onUpdate: () => placeTrack(solP.p) }) });
  ScrollTrigger.addEventListener('refreshInit', () => gsap.set(panels, { clearProps: 'opacity' }));
  ScrollTrigger.addEventListener('refresh', () => { layoutTrack(); solP.p = solST.progress; placeTrack(solP.p); });
  layoutTrack();
  placeTrack(0);

  // ---- key features: optional views of the phone wall ----
  const feats = [...document.querySelectorAll('[data-feature]')];
  feats.forEach((b, i) => b.addEventListener('click', () => {
    feats.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
    onFeature?.(i);
  }));
}

// the hero copy, played once the loader has gone
export function revealHero({ reduced }) {
  const hero = document.querySelector('.hero-layer');
  if (reduced) return;
  gsap.to(hero.querySelectorAll('.line > span'), { y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12 });
  gsap.to(hero.querySelectorAll('[data-reveal="fade"]'), { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: 0.5, stagger: 0.1 });
}

// which opening plays (with WebGL): 'particles' = blue dots that burst and re-form into each sport, then the 3D logo
// (src/gl/logoLoader.js + src/gl/particleBall.js); 'wire' = blue wireframe balls (src/gl/wireBall.js); 'film' = the
// Higgsfield film finished in 3D (src/gl/filmLoader.js). ?loader=particles / wire / film in the address overrides it
const LOADER_STYLE = 'particles';
// the opening is OFF while the site is being built (the page opens straight on the hero); turn it back on for the final
// site. ?loader=particles / wire / film still plays it, to preview
const LOADER_ON = false;

// loader: the mark, a hairline drawn across, a counter; then it lifts away. Resolves when the page is visible.
// onReveal: called when the page starts to show (the 3D loader calls it under its ink wash, before it resolves)
export function playLoader({ reduced, stage, onReveal }) {
  const el = document.querySelector('#loader');
  const asked = new URLSearchParams(location.search).has('loader');
  if (reduced || !el || (!LOADER_ON && !asked)) { el?.remove(); return Promise.resolve(); }
  // with WebGL: the loader film finished in 3D on the shared canvas (src/gl/filmLoader.js), or the 3D logo reveal
  // (src/gl/logoLoader.js) if the film can't load. Without WebGL: the pre-edited film (src/ui/videoLoader.js), or the
  // DOM loader below
  document.body.classList.add('is-loading');
  el.classList.add('is-gl');
  const done = () => { el.remove(); document.body.classList.remove('is-loading'); window.scrollTo(0, 0); };
  if (stage) {
    const style = new URLSearchParams(location.search).get('loader') || LOADER_STYLE;
    const logo = (s) => import('../gl/logoLoader.js').then(({ playLogoLoader }) => playLogoLoader(stage, { onReveal, style: s }));
    if (style === 'wire' || style === 'particles') return logo(style).catch(() => {}).finally(done);
    return import('../gl/filmLoader.js')
      .then(({ playFilmLoader }) => playFilmLoader(stage, { onReveal }))
      .catch(() => logo('solid'))
      .catch(() => {})
      .finally(done);
  }
  return playVideoLoader({ onReveal })
    .then(done, () => { el.classList.remove('is-gl'); return playDomLoader(el); });
}

// the DOM loader (no film, no WebGL)
function playDomLoader(el) {
  const count = el.querySelector('.loader__count span');
  const ready = Promise.all([document.fonts.ready, new Promise((r) => setTimeout(r, 1400))]);
  const n = { v: 0 };
  const write = () => (count.textContent = String(Math.round(n.v)).padStart(2, '0'));
  return new Promise((resolve) => {
    const tl = gsap.timeline();
    tl.from(el.querySelector('.loader__mark'), { yPercent: 60, opacity: 0, duration: 0.9, ease: 'expo.out' })
      .to(el.querySelector('.loader__rule span'), { scaleX: 0.85, duration: 1.3, ease: 'power2.inOut' }, 0.1)
      .to(n, { v: 85, duration: 1.3, ease: 'power2.inOut', onUpdate: write }, 0.1);
    ready.then(() => {
      tl.then(() => {
        gsap.timeline({ onComplete: () => { el.remove(); document.body.classList.remove('is-loading'); } })
          .to(el.querySelector('.loader__rule span'), { scaleX: 1, duration: 0.4, ease: 'power2.out' })
          .to(n, { v: 100, duration: 0.4, onUpdate: write }, '<')
          .to(el.children, { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in', stagger: 0.05 })
          .to(el, { opacity: 0, duration: 0.8, ease: 'power2.inOut', onStart: resolve }, '-=0.1');
      });
    });
  });
}
