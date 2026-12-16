// The opening: the loader film (public/loader/loader.mp4, the sports ball warping football > baseball > rugby >
// basketball > puck, the puck tossed like a coin, the 3D N swinging out of its edge), full screen over the dark. It
// plays with its sound when the browser allows it (otherwise muted, with a sound toggle), holds on the N with a scroll
// cue until scroll/swipe/click/key, then the same 2D ink wash as before reveals the live page.
// A click, key or scroll while it plays skips to the N. Rejects if the film can't play (the caller falls back).
import { inkWashOut, gestureQuiet } from './inkWash.js';

const SRC = '/loader/loader.mp4';
const BG = '#030a14'; // the film's own backdrop at its edges

export function playVideoLoader({ onReveal } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'vloader';
  wrap.setAttribute('aria-hidden', 'true');
  const video = document.createElement('video');
  video.className = 'vloader__film';
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('playsinline', '');
  video.src = SRC;
  wrap.appendChild(video);
  document.body.appendChild(wrap);

  const sound = document.createElement('button'); // real HTML, so it is keyboard reachable
  sound.type = 'button';
  sound.className = 'vloader__sound';
  const cue = document.createElement('button');
  cue.type = 'button';
  cue.className = 'intro-cue';
  cue.innerHTML = '<span class="intro-cue__mouse" aria-hidden="true"><i></i></span><span>Scroll to enter</span>';
  document.body.append(sound, cue);
  const label = () => { sound.textContent = video.muted ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-pressed', String(!video.muted)); };

  let ended = false, held = 0, leaving = false;
  const cleanup = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); cleanup.push(() => el.removeEventListener(ev, fn, opt)); };

  return new Promise((resolve, reject) => {
    const fail = () => { if (leaving) return; leaving = true; cleanup.forEach((f) => f()); wrap.remove(); sound.remove(); cue.remove(); reject(new Error('loader film')); };
    const timeout = setTimeout(() => { if (video.readyState < 3) fail(); }, 8000); // too slow to load: show the page another way
    on(video, 'error', fail);

    const hold = () => {
      if (ended) return;
      ended = true;
      video.pause();
      held = performance.now();
      setTimeout(() => { if (!leaving) cue.classList.add('is-on'); }, 350);
      sound.classList.add('is-off');
    };
    on(video, 'ended', hold);
    const skip = () => { if (ended) return; if (video.duration) video.currentTime = Math.max(0, video.duration - 0.12); hold(); };

    const go = () => {
      if (!ended) return skip();
      if (leaving || performance.now() - held < 500) return;
      leaving = true;
      cue.classList.remove('is-on');
      // snapshot what is on screen (the film's N on its backdrop), take the film away, wash the snapshot off the page
      const W = window.innerWidth, H = window.innerHeight, snap = document.createElement('canvas');
      snap.width = W; snap.height = H;
      const g = snap.getContext('2d'), r = video.getBoundingClientRect();
      g.fillStyle = BG; g.fillRect(0, 0, W, H);
      try { g.drawImage(video, r.left, r.top, r.width, r.height); } catch { /* the backdrop alone still washes away */ }
      cleanup.forEach((f) => f());
      const quiet = gestureQuiet();
      const washed = inkWashOut(snap, { duration: 1.5 });
      wrap.remove(); sound.remove(); cue.remove();
      onReveal?.();
      washed.then(quiet).then(resolve);
    };

    on(sound, 'click', (e) => { e.stopPropagation(); video.muted = !video.muted; label(); });
    on(sound, 'pointerdown', (e) => e.stopPropagation());
    on(cue, 'click', go);
    on(window, 'pointerdown', (e) => { if (e.target !== cue && !cue.contains(e.target)) go(); });
    on(window, 'keydown', (e) => {
      if (e.target === sound) return;
      if (['ArrowDown', 'PageDown', ' ', 'Enter', 'End'].includes(e.key)) { e.preventDefault(); go(); } else if (!ended) skip();
    });
    on(window, 'wheel', (e) => { if (e.deltaY > 0) go(); }, { passive: true });
    let ty = null;
    on(window, 'touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
    on(window, 'touchmove', (e) => { if (ty !== null && ty - e.touches[0].clientY > 30) { ty = null; go(); } }, { passive: true });

    // with its sound if the browser lets it autoplay that way, else muted (the toggle turns the sound on)
    const start = () => {
      clearTimeout(timeout);
      video.muted = false;
      video.play().catch(() => { video.muted = true; return video.play(); }).catch(fail).finally(label);
    };
    if (video.readyState >= 3) start(); else on(video, 'canplay', start, { once: true });
  });
}
