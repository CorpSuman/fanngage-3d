// The depth move after the hero: scrolling lifts the hero copy away and travels into the picture to the stadium (hero.js),
// which ends in the middle of the challenges as they arrive from depth. On narrow screens the hero simply scrolls away and the image fades.
import { gsap } from 'gsap';
import { setChapter } from './chapters.js';

const REVEAL = 3; // seconds for all the challenge cards to come in, once the stadium has landed

export function initDepth({ heroState }) {
  const sec = document.querySelector('.depth');
  const state = heroState || { zoom: 1, fade: 1, travel: 0 };
  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onUpdate: (st) => { if (st.progress < 1) setChapter(st.progress > 0.34 ? 'fan-engagement' : 'hero'); },
      },
    });
    // the picture travels to the stadium (hero.js: the fly-in past the fans, the background goes, then the camera turns and
    // rises to a drone shot from the top) and the stadium settles in the middle of the Challenges, the infographic in its
    // pitch; the Challenges (heading and all) only come in as that turn ends, so the transition itself is the turn
    tl.to('.hero-layer', { yPercent: -55, autoAlpha: 0, ease: 'power2.in', duration: 0.10 }, 0)   // the heading and the button are gone early: by the first stop (the zoom to the fans' chest height)
      .to(state, { travel: 1, ease: 'none', duration: 0.85 }, 0)   // the fly-in past the fans, then the travel (hero.js)
      .fromTo('.challenges-layer', { autoAlpha: 0, scale: 0.78 }, { autoAlpha: 1, scale: 1, ease: 'power2.out', duration: 0.22 }, 0.78)
      .to({}, { duration: 0.38 });
    // the challenge cards wait for the stadium to land, then come in one after the other (in their numbered order),
    // a smooth timed reveal of REVEAL s; scrolling back up before the landing hides them again
    const items = gsap.utils.toArray('.challenges__grid .ccol > li');
    gsap.set(items, { autoAlpha: 0, y: 26 });
    let shown = false, rev = null;
    const watch = () => {
      const landed = state.travel > 0.985;
      if (landed && !shown) {
        shown = true; rev?.kill();
        const each = 0.9;
        rev = gsap.to(items, { autoAlpha: 1, y: 0, duration: each, ease: 'power3.out', stagger: (REVEAL - each) / Math.max(1, items.length - 1) });
      } else if (!landed && shown && state.travel < 0.9) {
        shown = false; rev?.kill();
        rev = gsap.to(items, { autoAlpha: 0, y: 26, duration: 0.35, ease: 'power2.in' });
      }
    };
    gsap.ticker.add(watch);
    return () => { gsap.ticker.remove(watch); rev?.kill(); gsap.set(items, { clearProps: 'all' }); gsap.set(state, { zoom: 1, fade: 1, travel: 0 }); };
  });

  mm.add('(max-width: 900px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '.hero-layer', start: 'top top', end: 'bottom top', scrub: true, onLeave: () => setChapter('fan-engagement'), onEnterBack: () => setChapter('hero') } })
      .to(state, { fade: 0, zoom: 1.35, ease: 'none' }, 0);
    return () => { gsap.set(state, { zoom: 1, fade: 1 }); };
  });
}
