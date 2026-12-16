// Hovering (or focusing) the hero "Book a Demo" button fades the hero picture out and a looping film in; leaving
// fades back. The film is decoration (aria-hidden). Off for reduced motion, touch-only devices and narrow screens.
import { gsap } from 'gsap';

export function initHeroVideo({ reduced, heroState }) {
  const wrap = document.querySelector('.hero__video');
  const video = wrap?.querySelector('video');
  const btn = document.querySelector('.hero__copy .btn');
  const copy = document.querySelector('.hero-layer'); // carries --video for the copy and the scroll cue
  const state = heroState || { fade: 1, video: 0 };
  const can = window.matchMedia('(hover: hover) and (min-width: 901px)');
  if (!wrap || !video || !btn || reduced) { wrap?.remove(); return { update() {} }; }

  // only the first 6 seconds of the film are used: jump back to the start there (the end of the file is cut)
  const LOOP_END = 6;
  video.addEventListener('timeupdate', () => { if (video.currentTime >= LOOP_END) video.currentTime = 0; });
  const tick = () => { if (!video.paused) { if (video.currentTime >= LOOP_END - 0.05) video.currentTime = 0; requestAnimationFrame(tick); } };
  video.addEventListener('play', () => requestAnimationFrame(tick));

  let tween;
  const show = () => {
    if (!can.matches) return;
    video.play().catch(() => {});
    tween?.kill();
    tween = gsap.to(state, { video: 1, duration: 0.9, ease: 'power2.out' });
  };
  const hide = () => {
    tween?.kill();
    tween = gsap.to(state, { video: 0, duration: 0.7, ease: 'power2.inOut', onComplete: () => video.pause() });
  };
  btn.addEventListener('pointerenter', show);
  btn.addEventListener('pointerleave', hide);
  btn.addEventListener('focus', show);
  btn.addEventListener('blur', hide);

  let last = -1;
  return {
    // the film follows the hero out on scroll: its opacity is the hover amount times the hero's scroll fade
    update() {
      const o = Math.round(state.video * (state.fade ?? 1) * 1000) / 1000;
      if (o === last) return;
      last = o;
      wrap.style.opacity = o;
      wrap.style.visibility = o > 0 ? 'visible' : 'hidden';
      copy?.style.setProperty('--video', o); // the heading leaves completely while the film plays; only the button stays
    },
  };
}
