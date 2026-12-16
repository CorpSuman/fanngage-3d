// Why FanNgage as a walk into a stadium tunnel. The section pins (a tall `.tunnel`, one screenful of scroll per step, with a sticky
// stage) and the camera moves forward with scroll: arched rings of the tunnel rush past the viewer while a light at the far end
// grows. Each reason comes out of that light (small, faint, blurred, at the vanishing point), grows to its place and holds on
// screen (text on one side, graphic on the other, swapping every step), then keeps coming and passes overhead as the next one
// emerges. The last "step" is the logo and "Start the Journey", the tunnel opening onto the pitch.
// Depth model: p is the camera position in steps (0..n, eased); for step i, d = p - i is how far it is from us (negative: still ahead
// in the tunnel). Scale, opacity and blur follow d around the shared vanishing point (the stage centre), with a short hold at d = 0.
// Paged scrolling (snap.js) stops on each integer p: `roadStops()`.
// Reduced motion: no pinning, no rings: the steps are a plain list (`.is-flat`).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initTunnelGL } from '../gl/tunnelScan.js';
import { initSportIcon } from '../gl/sportIcon.js';

const HOLD = 0.12;      // share of a step the content rests on screen without moving
const FAR = 5;          // how small it starts: scale = 1 / (1 + FAR * distance)
const PASS = 2.6;       // how much it grows as it passes overhead
const EASE_T = 110;     // ms: how loosely the camera follows the scroll

const GLOBE_S = 2.8;          // how big the About globe starts as it zooms out of the dark after the tunnel
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

let trig = null, count = 0, total = 0;
// the scroll positions where each step rests (then the landing): the paged scrolling (snap.js) stops on each
export function roadStops() {
  if (!trig || !count) return [];
  return Array.from({ length: count }, (_, k) => trig.start + (k / total) * (trig.end - trig.start));   // each step; the next stop is About (the globe lands there)
}

export function initRoadmap({ reduced }) {
  const sec = document.querySelector('.why');
  const tun = sec?.querySelector('.tunnel');
  if (!tun) return;
  const stage = tun.querySelector('.tunnel__stage');
  const film = tun.querySelector('.tunnel__film');
  const steps = [...tun.querySelectorAll('.tstep')];
  const fill = tun.querySelector('.tunnel__rail b');
  const exit = tun.querySelector('.tunnel__exit');
  count = steps.length; total = count + 1;   // the walk through the tunnel, then one more screenful: out through the portal, into the dark where the About globe zooms out

  // the bg picture keeps its slow perspective drift
  const bg = sec.querySelector('.why__bg-img');
  if (bg && !reduced) {
    gsap.fromTo(bg, { z: -120, yPercent: 3, rotateX: 3 }, { z: 60, yPercent: -3, rotateX: -1.5, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 1 } });
  }
  if (reduced) { tun.classList.add('is-flat'); count = 0; return; }
  initSportIcon(false);              // the Multi-sport display's 3D morphing icon (src/gl/sportIcon.js)

  // each moving piece: a text block and a graphic per step, then the end. They scale about the stage centre (the vanishing point):
  // their transform-origin is the stage centre in their own coordinates
  const pieces = [];
  steps.forEach((li, i) => pieces.push({ li, i, parts: [{ el: li.querySelector('.tstep__text'), lead: 0 }, { el: li.querySelector('.tstep__art'), lead: 0.1 }] }));

  // the tunnel itself: the Blender model drawn live (src/gl/tunnelScan.js); no WebGL: the page's black stands in
  const gl = initTunnelGL(film);
  let target = 0, p = -1, W = 0, H = 0, last = -9;
  function build() {
    W = stage.offsetWidth; H = stage.offsetHeight;
    gl?.resize(W, H);
    pieces.forEach(({ li, parts }) => parts.forEach((pt) => {
      let x = 0, y = 0, e = pt.el;
      while (e && e !== li) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      pt.el.style.transformOrigin = `${W / 2 - x}px ${H / 2 - y}px`;
    }));
    last = -9; render(p < 0 ? 0 : p);
  }

  function render(pos) {
    if (Math.abs(pos - last) < 0.0004) return;
    last = pos;
    stage.style.setProperty('--lg', clamp(pos / count, 0, 1).toFixed(3));
    fill.style.transform = `scaleX(${clamp(pos / total, 0, 1).toFixed(4)})`;
    // out of the tunnel: the stage fades to black (the About globe zooms out of it, below)
    const fl = sm(count + 0.15, count + 0.55, pos);
    exit.style.opacity = fl.toFixed(3);
    stage.classList.toggle('is-out', fl > 0.5);

    pieces.forEach(({ li, i, parts }) => {
      let any = false;
      parts.forEach(({ el, lead }) => {
        const d = pos - i + lead;
        const e = d < 0 ? Math.min(0, d + HOLD) / (1 - HOLD) : Math.max(0, d - HOLD) / (1 - HOLD); // -1..0 ahead, 0..1 passing
        let s, o, b;
        if (e < 0) { s = 1 / (1 + FAR * -e); o = sm(-0.8, -0.08, e); b = 9 * -e; }
        else { s = 1 + PASS * Math.pow(e, 1.35); o = 1 - sm(0.12, 0.7, e); b = 12 * e; }
        const on = o > 0.01;
        any = any || on;
        el.style.opacity = o.toFixed(3);
        el.style.transform = `scale(${s.toFixed(4)})`;
        el.style.filter = b > 0.25 ? `blur(${b.toFixed(1)}px)` : '';
      });
      li.style.visibility = any ? 'visible' : 'hidden';
      li.classList.toggle('is-now', Math.abs(pos - i) < 0.5);
    });
  }

  trig = ScrollTrigger.create({
    trigger: tun, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (st) => { target = st.progress * total; if (p < 0) { p = target; } },
  });
  ScrollTrigger.addEventListener('refresh', build);
  p = target = trig.progress * total;
  build();
  // the camera follows the scroll loosely, so each glide into the tunnel feels like moving, not stepping
  gsap.ticker.add((t, dt) => {
    const r = tun.getBoundingClientRect();
    if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
    p += (target - p) * (1 - Math.exp(-dt / EASE_T));
    if (Math.abs(target - p) < 0.0003) p = target;
    render(p);
    gl?.frame(p <= count ? p / count : 1 + (p - count), t, dt / 1000, false, p);
  });

  // out of the tunnel, the About globe zooms out into its place: from the middle of the screen, big, dim and soft (as if we came out
  // right up against it) down to its own spot in the About grid, arriving at About's first stop. Its layout box never moves: only a
  // transform, so the globe (cobe) and the page are untouched once it lands.
  const globe = document.querySelector('.about__globe'), about = document.querySelector('#about-us');
  if (!globe || !about) return;
  let s0 = 0, s1 = 1, gx = 0, gy = 0, lastY = -1;
  const docTop = (el) => { let y = 0, x = 0; for (let e = el; e; e = e.offsetParent) { y += e.offsetTop; x += e.offsetLeft; } return [x, y]; };
  const measure = () => {
    const vh = window.innerHeight, L = trig.end - trig.start;
    s0 = trig.start + ((count + 0.2) / total) * L;
    const at = docTop(about)[1], ah = about.offsetHeight;
    s1 = at + (ah <= 1.25 * vh ? Math.max(0, (ah - vh) / 2) : 0);         // About's first stop (as snap.js works it out)
    const [x, y] = docTop(globe); gx = x + globe.offsetWidth / 2; gy = y + globe.offsetHeight / 2;
    lastY = -1;
  };
  ScrollTrigger.addEventListener('refresh', measure); measure();
  gsap.ticker.add(() => {
    const y = window.scrollY; if (y === lastY) return; lastY = y;
    const e = clamp((y - s0) / Math.max(1, s1 - s0), 0, 1);
    if (e >= 1 || y < s0 - 10) { globe.style.transform = globe.style.opacity = globe.style.filter = ''; globe.classList.remove('is-zoom'); return; }
    const k = 1 - Math.pow(1 - e, 2.2), kp = sm(0.35, 1, e);           // it shrinks from the start; it stays in the middle, then glides to its place
    const dx = window.innerWidth / 2 - gx, dy = y + window.innerHeight / 2 - gy;
    globe.classList.add('is-zoom');
    globe.style.transform = `translate(${(dx * (1 - kp)).toFixed(1)}px, ${(dy * (1 - kp)).toFixed(1)}px) scale(${(GLOBE_S + (1 - GLOBE_S) * k).toFixed(4)})`;
    globe.style.opacity = sm(0, 0.3, e).toFixed(3);
    globe.style.filter = k < 0.97 ? `blur(${((1 - k) * 8).toFixed(1)}px)` : '';
  });
}
