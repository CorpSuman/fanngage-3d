// The depth move after the hero: scrolling lifts the hero copy away and travels into the picture to the stadium (hero.js),
// which ends in the middle of the challenges as they arrive from depth. On narrow screens the hero simply scrolls away and the image fades.
import { gsap } from 'gsap';
import { setChapter } from './chapters.js';
import { ccarIntro } from '../ui/chalCarousel.js';

const BLINK = 0.75;  // seconds the landed stadium's lights blink (hero.js LIGHTS) before the cards rise out of it

export function initDepth({ heroState }) {
  const sec = document.querySelector('.depth');
  const state = heroState || { zoom: 1, fade: 1, travel: 0 };
  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true,   // (no extra lag: the page's own glide is already smooth)
        onUpdate: (st) => { if (st.progress < 1) setChapter(st.progress > 0.6 ? 'fan-engagement' : 'hero'); },
      },
    });
    // one continuous move (hero.js travel, frames rendered from Ice_hockey_stadium.blend): the stadium zooms in, turns and
    // becomes the ice hockey arena in the middle of the screen (travel 0.5, a scroll stop: data-mid, snap.js) with the
    // Scalable to Sports heading over it; the next scroll turns it back into the soccer stadium and carries it down to the
    // foot of the Challenges, whose heading comes in as it lands
    tl.to('.hero-layer', { yPercent: -55, autoAlpha: 0, ease: 'power2.in', duration: 0.08 }, 0)
      .to(state, { travel: 1, ease: 'none', duration: 1 }, 0)
      .fromTo('.sports-layer', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.1 }, 0.37)
      .to('.sports-layer', { autoAlpha: 0, y: -40, ease: 'power2.in', duration: 0.09 }, 0.53)
      .fromTo('.challenges-layer', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.12 }, 0.9)
      .to({}, { duration: 0.12 });
    sec.dataset.mid = String(0.5 / tl.duration());   // the mid stop, as a share of the scroll through the section
    // landed: the stadium's lights blink on (hero.js), then the cards rise out of it revolving and spread to their places
    // (chalCarousel.js ccarIntro), then the arrows and count; scrolling back up before the landing hides them again
    const ui = gsap.utils.toArray('.ccar__btn, .ccar__count');
    gsap.set(ui, { autoAlpha: 0, y: 16 });
    ccarIntro.hide();
    let shown = false, rev = null;
    const from = () => {   // the stadium's middle, in px below the carousel's centre
      const v = document.querySelector('.ccar__view')?.getBoundingClientRect();
      return v ? window.innerHeight * 0.86 - (v.top + v.height / 2) : 300;
    };
    const watch = () => {
      const landed = state.travel > 0.985;
      if (landed && !shown) {
        shown = true; rev?.kill();
        rev = gsap.timeline({ delay: BLINK })
          .add(() => { ccarIntro.play(from()); })
          .to(ui, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, (ccarIntro.total || 3.6) - 0.4);
      } else if (!landed && shown && state.travel < 0.9) {
        shown = false; rev?.kill();
        ccarIntro.hide();
        rev = gsap.to(ui, { autoAlpha: 0, y: 16, duration: 0.35, ease: 'power2.in' });
      }
    };
    gsap.ticker.add(watch);
    return () => { gsap.ticker.remove(watch); rev?.kill(); gsap.set(ui, { clearProps: 'all' }); ccarIntro.show(); delete sec.dataset.mid; gsap.set(state, { zoom: 1, fade: 1, travel: 0 }); };
  });

  mm.add('(max-width: 900px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '.hero-layer', start: 'top top', end: 'bottom top', scrub: true, onLeave: () => setChapter('fan-engagement'), onEnterBack: () => setChapter('hero') } })
      .to(state, { fade: 0, zoom: 1.35, ease: 'none' }, 0);
    return () => { gsap.set(state, { zoom: 1, fade: 1 }); };
  });
}
