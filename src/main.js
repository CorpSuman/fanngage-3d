// Boot: build the page from content, theme, smooth scroll and the scroll choreography, then the WebGL layers.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildPage } from './ui/page.js';
import { initCursor } from './ui/cursor.js';
import { initTargetCursor } from './ui/targetCursor.js';
import { initGlass } from './ui/glass.js';
import { initTheme } from './ui/theme.js';
import { initMusic } from './ui/music.js';
import { initSmoothScroll } from './scroll/smooth.js';
import { initChapters, playLoader, revealHero } from './scroll/chapters.js';
import { initDepth } from './scroll/depth.js';
import { createStage } from './gl/stage.js';
import { createFluid } from './gl/fluid.js';
import { createHero } from './gl/hero.js';
import { initChalScenes } from './ui/chalScenes.js';
import { initChalCarousel } from './ui/chalCarousel.js';
import { initDashboard } from './ui/dashboard.js';
import { initHeroVideo } from './ui/heroVideo.js';
import { initRoadmap } from './scroll/roadmap.js';
import { initRevenue } from './scroll/revenue.js';
import { initCobeGlobe } from './ui/cobeGlobe.js';
import { initReachGlobe } from './ui/reachGlobe.js';
import { initAnimatedContent } from './ui/animatedContent.js';
import { initFanGalaxy } from './ui/fanGalaxy.js';
import { initSnap } from './scroll/snap.js';
import { initMotionBlur } from './gl/motionBlur.js';
import { initFinale } from './scroll/finale.js';
import { createFanLine } from './gl/fanLine.js';
import { createPhoneWall } from './gl/phoneWall.js';
import { createStadium } from './gl/stadium.js';
import { createGridScan } from './gl/gridScan.js';
import { createTicketStadium } from './gl/ticketStadium.js';
import { initTickets } from './ui/tickets.js';
import { createFeedPhone } from './gl/feedPhone.js';
import { initFeed } from './ui/feed.js';
import { createLoyaltyFan } from './gl/loyaltyFan.js';
import { createSponsorBoards } from './gl/sponsorBoards.js';
import { createMerchStore } from './gl/merchStore.js';
import { createFantasyPitch } from './gl/fantasyPitch.js';
import { REVENUE } from './content/content.js';

gsap.registerPlugin(ScrollTrigger);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || window.matchMedia('(max-width: 700px)').matches;
if (reduced) document.documentElement.classList.add('no-intro');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

buildPage(document.querySelector('#app'));
initTheme({ reduced });
initMusic();
const cursor = initCursor({ reduced });
initTargetCursor();
initGlass();
const scroller = initSmoothScroll({ reduced });

// WebGL decoration (skipped without WebGL: the page is complete without it)
const stage = createStage(document.querySelector('#gl'), { lowPower });
let hero = null, wall = null, tickets = null, feed = null;
if (stage) {
  stage.add(createStadium(stage, { reduced })); // first: drawn under everything else (behind the Solutions section)
  stage.add(createGridScan(stage, { reduced })); // the grid room behind the Challenges, also under everything
  const fluid = !reduced && window.matchMedia('(pointer: fine)').matches ? stage.add(createFluid(stage)) : null;
  hero = stage.add(createHero(stage, { reduced, fluid }));
  stage.add(createFanLine(stage, { reduced }));
  wall = stage.add(createPhoneWall(stage, { reduced }));
  tickets = createTicketStadium(stage, { reduced, colors: Object.fromEntries((REVENUE.items.find((it) => it.tiers)?.tiers.items || []).map((s) => [s.id, s.color])) }); // Revenue 01: the stadium with a price per section
  if (tickets) stage.add(tickets);
  feed = createFeedPhone(stage, { reduced }); // Revenue 02: the phone swiping through the club feed clips
  if (feed) stage.add(feed);
  const loyal = createLoyaltyFan(stage, { reduced }); // Revenue 05: the fan in blue dither, gold under the pointer
  if (loyal) stage.add(loyal);
  const spons = createSponsorBoards(stage, { reduced, boards: REVENUE.items.find((it) => it.sponsors)?.sponsors.boards }); // Revenue 03: the sponsor boards
  if (spons) stage.add(spons);
  const merch = createMerchStore(stage, { reduced, store: REVENUE.items.find((it) => it.store)?.store }); // Revenue 04: the club store
  if (merch) stage.add(merch);
  const fantasy = createFantasyPitch(stage, { reduced, fantasy: REVENUE.items.find((it) => it.fantasy)?.fantasy }); // Revenue 05: the fantasy pitch
  if (fantasy) stage.add(fantasy);
  ScrollTrigger.addEventListener('refresh', () => stage.layout());
  if (import.meta.env.DEV) Object.assign(window, { __stage: stage, __scroller: scroller, __hero: hero, __tickets: tickets, __feed: feed });
} else {
  document.querySelector('#gl').remove();
  document.documentElement.classList.add('no-webgl');
}

initDashboard({ reduced });                                 // the platform's tilted Back Office dashboard (pointer parallax)
initChalScenes({ reduced, enabled: false }); // (the hover scenes in the landed stadium: off, the challenges are a carousel now)
initChalCarousel({ reduced });                              // the Challenges as a rounded carousel (src/ui/chalCarousel.js)
initChapters({ reduced, onFeature: (i) => wall?.show?.(i) });
initDepth({ heroState: hero?.state });
initRevenue({ reduced, scroller });
initTickets({ stadium: tickets });
initFeed({ phone: feed, reduced });
initRoadmap({ reduced });
const globe = initCobeGlobe({ reduced });
const galaxy = initFanGalaxy({ reduced, insights: REVENUE.items.find((it) => it.insights)?.insights }); // Revenue 08: the fan galaxy
const reachGlobe = initReachGlobe({ reduced, reach: REVENUE.items.find((it) => it.reach)?.reach }); // Revenue 07: the globe from space
initFinale({ reduced });
initAnimatedContent({ reduced }); // anything marked data-animate (src/ui/animatedContent.js)
const heroVideo = initHeroVideo({ reduced, heroState: hero?.state });
const motionBlur = { update() {} };   // the motion blur (src/gl/motionBlur.js) is off for now (asked for); initMotionBlur({ canvas: document.querySelector('#gl'), heroState: hero?.state, reduced })   // blur along the motion of the stadium transition
const snap = initSnap({ scroller, reduced }); if (import.meta.env.DEV) window.__snap = snap;                                                                              // paged scrolling: each gesture goes to the next scene

// one loop: GSAP's ticker (which also drives Lenis); it stops by itself while the tab is hidden
gsap.ticker.add((t, dms) => {
  cursor.update();
  globe.update(Math.min(0.05, dms / 1000));
  reachGlobe.update(Math.min(0.05, dms / 1000));
  galaxy.update(Math.min(0.05, dms / 1000));
  heroVideo.update();
  motionBlur.update(Math.min(0.05, dms / 1000));
  stage?.frame();
});

scroller.stop();
window.scrollTo(0, 0);
// the hero comes in as the loader reveals the page; scrolling starts only once the loader is fully gone,
// always from the top of the hero
let revealed = false;
const reveal = () => {
  if (revealed) return;
  revealed = true;
  ScrollTrigger.refresh();
  revealHero({ reduced });
  if (hero && !reduced) gsap.to(hero.state, { intro: 1, duration: 2.4, ease: 'power2.out' }); // the ink wash spreads in
};
Promise.all([document.fonts.ready, playLoader({ reduced, stage, onReveal: reveal })]).then(() => {
  window.scrollTo(0, 0);
  scroller.lenis?.scrollTo(0, { immediate: true, force: true });
  scroller.start();
  reveal();
});
window.addEventListener('load', () => ScrollTrigger.refresh());
