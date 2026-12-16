// Lenis smooth scroll driven by the GSAP ticker, so ScrollTrigger, Lenis and the WebGL frame share one loop.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initSmoothScroll({ reduced }) {
  let lenis = null;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // in-page links: a near target scrolls smoothly; a far one warps: the page zooms out into a glass pane (a shine
  // sweeps across it), fades out, jumps, and fades back in as the pane zooms out to full screen at the target.
  // Native jump without Lenis (reduced motion). Focus moves to the target for keyboard users.
  const warp = makeWarp();
  let warping = false;
  const go = async (target) => {
    if (!lenis) { target.scrollIntoView(); return; }
    const y = target.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(y - window.scrollY) < window.innerHeight * 1.5) {
      lenis.scrollTo(target, { duration: 1.7, easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) });   // the same cubic ease-in-out as the paged glides (snap.js)
      return;
    }
    if (warping) return;
    warping = true;
    lenis.stop();
    await warp.out();
    lenis.start();
    lenis.scrollTo(target, { immediate: true, force: true });
    ScrollTrigger.update();
    await new Promise((r) => setTimeout(r, 160)); // let scrubbed scenes catch up under the cover
    await warp.in();
    warping = false;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    go(target);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  return {
    lenis,
    warpTo: go,
    scrollTo(y) { if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo(0, y); },
    stop() { lenis?.stop(); },
    start() { lenis?.start(); },
  };
}

// The warp cover: a glass pane the size of the screen. Its backdrop shows the page (blurred); everything outside it
// is the page colour (a huge shadow), so shrinking the pane reads as the page zooming out behind glass.
function makeWarp() {
  const el = document.createElement('div');
  el.className = 'warp';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="warp__pane"><i class="warp__fill"></i><i class="warp__shine"></i></div>';
  document.body.appendChild(el);
  const pane = el.firstChild, fill = pane.querySelector('.warp__fill'), shine = pane.querySelector('.warp__shine');
  const sweep = (from, to, d) => gsap.fromTo(shine, { xPercent: from, autoAlpha: 1 }, { xPercent: to, duration: d, ease: 'power2.inOut' });
  return {
    out: () => new Promise((resolve) => {
      gsap.set(el, { autoAlpha: 1 });
      gsap.timeline({ onComplete: resolve })
        .fromTo(pane, { scale: 1, borderRadius: 0, '--wb': '0px' }, { scale: 0.8, borderRadius: 28, '--wb': '10px', duration: 0.7, ease: 'power3.inOut' }, 0)
        .add(sweep(-120, 120, 0.8), 0.05)
        .fromTo(fill, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.in' }, 0.42);
    }),
    in: () => new Promise((resolve) => {
      gsap.timeline({ onComplete: () => { gsap.set(el, { autoAlpha: 0 }); resolve(); } })
        .fromTo(pane, { scale: 0.8, borderRadius: 28, '--wb': '10px' }, { scale: 1, borderRadius: 0, '--wb': '0px', duration: 0.8, ease: 'power3.inOut' }, 0.1)
        .to(fill, { opacity: 0, duration: 0.55, ease: 'power1.out' }, 0)
        .add(sweep(120, -120, 0.8), 0.05);
    }),
  };
}
