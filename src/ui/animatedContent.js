// AnimatedContent (after React Bits' AnimatedContent, ported to plain JS: no React, the GSAP and ScrollTrigger the site already
// has). An element starts offset along one axis, scaled and faded, and when it scrolls into view it eases into place, once.
// The options are the component's props: distance, direction ('vertical' | 'horizontal'), reverse, duration, ease,
// initialOpacity, animateOpacity, scale, threshold (how much of the viewport it has to be inside before it plays), delay,
// blur (px: it starts blurred and sharpens as it arrives), stagger (seconds: with it, the element's children animate in
// turn instead of the element itself).
//
//   animatedContent(el, { distance: 100, blur: 10, stagger: 0.25 })   from code
//   <div data-animate data-animate-distance="80" data-animate-direction="horizontal" data-animate-delay="0.2">   from markup
//     (data-animate-reverse, -duration, -ease, -initial-opacity, -animate-opacity="false", -scale, -threshold, -blur, -stagger)
//
// Reduced motion: nothing is hidden and nothing moves.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const ANIMATED_DEFAULTS = {
  distance: 60, direction: 'vertical', reverse: false, duration: 0.9, ease: 'power3.out',
  initialOpacity: 0, animateOpacity: true, scale: 1, threshold: 0.1, delay: 0, blur: 0, stagger: 0,
};

export function animatedContent(el, opts = {}) {
  const o = { ...ANIMATED_DEFAULTS, ...opts };
  const axis = o.direction === 'horizontal' ? 'x' : 'y';
  const offset = o.reverse ? -o.distance : o.distance;
  const targets = o.stagger > 0 && el.children.length ? [...el.children] : [el];   // stagger: each child in turn
  gsap.set(targets, { [axis]: offset, scale: o.scale, opacity: o.animateOpacity ? o.initialOpacity : 1, filter: o.blur ? `blur(${o.blur}px)` : 'none' });
  return gsap.to(targets, {
    [axis]: 0, scale: 1, opacity: 1, filter: o.blur ? 'blur(0px)' : 'none', duration: o.duration, ease: o.ease, delay: o.delay, stagger: o.stagger,
    onComplete: () => { if (o.blur) gsap.set(targets, { clearProps: 'filter' }); },   // no leftover filter (it would make a stacking context)
    scrollTrigger: { trigger: el, start: `top ${(1 - o.threshold) * 100}%`, toggleActions: 'play none none none', once: true },
  });
}

const num = (v, d) => (v == null || v === '' || Number.isNaN(+v) ? d : +v);
// every [data-animate] element in the page
export function initAnimatedContent({ reduced }) {
  if (reduced) return;
  document.querySelectorAll('[data-animate]').forEach((el) => {
    const d = el.dataset, D = ANIMATED_DEFAULTS;
    animatedContent(el, {
      distance: num(d.animateDistance, D.distance), direction: d.animateDirection || D.direction, reverse: d.animateReverse != null && d.animateReverse !== 'false',
      duration: num(d.animateDuration, D.duration), ease: d.animateEase || D.ease, initialOpacity: num(d.animateInitialOpacity, D.initialOpacity),
      animateOpacity: d.animateAnimateOpacity !== 'false', scale: num(d.animateScale, D.scale), threshold: num(d.animateThreshold, D.threshold), delay: num(d.animateDelay, D.delay),
      blur: num(d.animateBlur, D.blur), stagger: num(d.animateStagger, D.stagger),
    });
  });
}
