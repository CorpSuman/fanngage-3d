// Revenue 02, Personalised Club Feed: the landscape phone (src/gl/feedPhone.js) plays the hero's clip (only that one now) and the
// portrait phone beside it (`.pfeed`, CSS 3D, in the admin panel's style) plays its own clip and tilts with the pointer; nothing is clickable. Without WebGL the clips play in a CSS phone
// frame and change the same way (not with reduced motion).
import gsap from 'gsap';

const EVERY = 6000;
const BASE = [8, -20, 4], TILT = [6, 9], EASE = 4, RISE = 40;   // the portrait phone's resting turn (x, y, z deg), how far the pointer turns it, easing, scroll rise (px)
export function initFeed({ phone, reduced }) {
  const root = document.querySelector('.feed');
  if (!root) return;
  const videos = [...root.querySelectorAll('.feed__video')];
  videos.forEach((v) => { const end = +v.dataset.end; if (end) v.addEventListener('timeupdate', () => { if (v.currentTime >= end) v.currentTime = 0; }); });
  portrait(root, reduced);

  if (phone) return;
  // no WebGL: the plain picture
  root.classList.add('is-flat');
  let cur = 0, on = false;
  const show = (i) => {
    videos[cur].pause();
    videos[cur].classList.remove('is-on');
    cur = i;
    const v = videos[cur];
    v.classList.add('is-on'); v.currentTime = 0;
    if (on && !reduced) v.play()?.catch?.(() => {});
  };
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !reduced) videos[cur].play()?.catch?.(() => {}); else videos[cur].pause();
  }).observe(root);
  if (!reduced) setInterval(() => { if (on && !document.hidden) show((cur + 1) % videos.length); }, EVERY);
}

// the portrait phone: its clip plays while the scene is on screen; it turns a little with the pointer and drifts up as it scrolls (like the admin panel)
function portrait(root, reduced) {
  const fig = root.querySelector('.pfeed');
  if (!fig) return;
  const video = fig.querySelector('.pfeed__video'), tilt = fig.querySelector('.pfeed__tilt');
  // the notifications pop only while the pointer is on the phone (they start over each time it comes on, and go when it leaves)
  fig.addEventListener('pointerenter', () => { fig.classList.remove('is-pop'); void fig.offsetWidth; fig.classList.add('is-pop'); });
  fig.addEventListener('pointerleave', () => fig.classList.remove('is-pop'));
  // plays while its scene is the one showing (the stack keeps every scene in the viewport, so the scene's own opacity says), paused otherwise
  const scene = root.closest('.rscene');
  let shown = false, probe = 0;
  const check = (dt) => {
    probe += dt; if (probe < 0.25) return; probe = 0;
    const r = root.getBoundingClientRect();
    const on = !reduced && r.bottom > 0 && r.top < innerHeight && (!scene || +getComputedStyle(scene).opacity > 0.6);
    if (on === shown && (!on || !video.paused)) return;
    shown = on;
    if (on) video.play()?.catch?.(() => {}); else video.pause();
  };
  gsap.ticker.add((_, dt) => check(dt / 1000));
  const set = (x, y, rise) => { tilt.style.transform = `translateY(${rise.toFixed(1)}px) rotateX(${(BASE[0] - y * TILT[0]).toFixed(2)}deg) rotateY(${(BASE[1] + x * TILT[1]).toFixed(2)}deg) rotateZ(${BASE[2]}deg)`; };
  if (reduced) { set(0, 0, 0); return; }
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { target.x = (e.clientX / innerWidth) * 2 - 1; target.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  gsap.ticker.add((_, dt) => {
    const r = fig.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const k = Math.min(1, dt / 1000 * EASE);
    cur.x += (target.x - cur.x) * k; cur.y += (target.y - cur.y) * k;
    set(cur.x, cur.y, Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)) * RISE);
  });
}
