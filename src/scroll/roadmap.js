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
import { initSportPitch } from '../ui/sportPitch.js';

const HOLD = 0.12;      // share of a step the content rests on screen without moving
const FAR = 5;          // how small it starts: scale = 1 / (1 + FAR * distance)
const PASS = 2.6;       // how much it grows as it passes overhead
const EASE_T = 200;     // ms: how loosely the camera follows the scroll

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
  initSportPitch();                  // the Sports Expertise display's morphing pitch (src/ui/sportPitch.js)
  if (reduced) { tun.classList.add('is-flat'); count = 0; return; }
  initSportIcon(false);              // the Multi-sport display's 3D morphing icon (src/gl/sportIcon.js)

  // the text-to-graphic gap (and the left-text steps centred as a whole): on the flipped steps (graphic left, text right: Ongoing Support...) it falls out of the grid; the others'
  // graphic is placed the same distance from the end of its own text (the heading's box is wider than its wrapped words, so this is
  // measured from the words themselves). Desktop only; measured in layout px (the pieces are scaled while they travel)
  const words = (box, el) => {   // left / right of an element's words, in box's layout px
    const r = document.createRange(); r.selectNodeContents(el);
    const rs = [...r.getClientRects()], br = box.getBoundingClientRect(), k = br.width / box.offsetWidth || 1;
    return [(Math.min(...rs.map((q) => q.left)) - br.left) / k + box.offsetLeft, (Math.max(...rs.map((q) => q.right)) - br.left) / k + box.offsetLeft];
  };
  const hudSpan = (art) => {     // the glass display's left / right inside its .tstep__art, in layout px
    const ar = art.getBoundingClientRect(), hr = (art.querySelector('.hud') || art).getBoundingClientRect(), k = ar.width / art.offsetWidth || 1;
    return [(hr.left - ar.left) / k, (hr.right - ar.left) / k];
  };
  const textSpan = (li) => { const t = li.querySelector('.tstep__text'); const w = [...t.querySelectorAll('h3, p')].map((e) => words(t, e)); return [Math.min(...w.map((q) => q[0])), Math.max(...w.map((q) => q[1]))]; };
  const gaps = () => {
    const wide = innerWidth > 900;
    steps.forEach((li) => { if (!li.classList.contains('tstep--flip')) { li.querySelector('.tstep__art').style.marginLeft = ''; li.querySelector('.tstep__text').style.marginLeft = ''; } });
    if (!wide) return;
    const flip = steps.find((li) => li.classList.contains('tstep--flip')); if (!flip) return;
    const fa = flip.querySelector('.tstep__art');
    const gap = textSpan(flip)[0] - (fa.offsetLeft + hudSpan(fa)[1]);
    steps.forEach((li) => {
      if (li.classList.contains('tstep--flip')) return;
      const art = li.querySelector('.tstep__art'), text = li.querySelector('.tstep__text'), [h0, h1] = hudSpan(art);
      // text + gap + display centred across the step (like the flipped steps), then the display placed from the text
      const [t0, t1] = textSpan(li), group = t1 - t0 + gap + (h1 - h0);
      text.style.marginLeft = Math.max(0, (li.clientWidth - group) / 2 - t0) + 'px';
      art.style.marginLeft = (textSpan(li)[1] + gap - h0 - art.offsetLeft) + 'px';
    });
  };
  gaps(); document.fonts?.ready.then(gaps); ScrollTrigger.addEventListener('refreshInit', gaps);

  // each moving piece: a text block and a graphic per step, then the end. They scale about the stage centre (the vanishing point):
  // their transform-origin is the stage centre in their own coordinates
  const pieces = [];
  steps.forEach((li, i) => pieces.push({ li, i, parts: [{ el: li.querySelector('.tstep__text'), lead: 0 }, { el: li.querySelector('.tstep__art'), lead: 0.03 }] }));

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
    // out of the tunnel: the blurred light at the far end opens up round us (the escape), then it all fades to black (the About
    // globe zooms out of it, below)
    stage.style.setProperty('--esc', Math.pow(sm(count - 0.1, count + 0.5, pos), 1.4).toFixed(3));
    const fl = sm(count + 0.35, count + 0.8, pos);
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

  // out of the tunnel, the About globe zooms out of the dark: from the middle of the screen, big, dim and soft (as if we came out
  // right up against it), it shrinks to its own size while it stays in the middle (scroll-driven, arriving at About's first stop).
  // Once the page has arrived it glides slowly right to its place in the About grid (time-based, `SLIDE` s), and About's text fades in
  // after it (`.about.is-arriving` hides it until then). Scrolling back up sends it back to the middle. Its layout box never moves:
  // only a transform, so the globe (cobe) and the page are untouched once it lands. Phones (one column): the old scroll-driven glide.
  const globe = document.querySelector('.about__globe'), about = document.querySelector('#about-us');
  if (!globe || !about) return;
  const SLIDE = 2.2;
  let s0 = 0, s1 = 1, gx = 0, gy = 0, lastY = -1, slide = { v: 0 }, tw = null, dir = 0;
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
  const slideTo = (v) => {
    const d = v > slide.v ? 1 : -1; if (d === dir && tw) return; dir = d; tw?.kill();
    if (v < 1) about.classList.add('is-arriving');     // (the text stays hidden until is-in, part way through the glide)
    tw = gsap.to(slide, { v, duration: v > slide.v ? SLIDE : 0.7, ease: v > slide.v ? 'power2.inOut' : 'power2.out', onUpdate: () => { lastY = -1; },
      onComplete: () => { tw = null; if (v >= 1) about.classList.remove('is-arriving'); } });
    if (v >= 1) gsap.delayedCall(SLIDE * 0.45, () => { if (dir === 1) about.classList.add('is-in'); });
    else about.classList.remove('is-in');
  };
  about.classList.add('is-arriving');
  gsap.ticker.add(() => {
    const y = window.scrollY; if (y === lastY && !tw) return; lastY = y;
    const wide = window.innerWidth > 900;
    const e = clamp((y - s0) / Math.max(1, s1 - s0), 0, 1);
    if (y < s0 - 10) { globe.style.transform = globe.style.opacity = globe.style.filter = ''; globe.classList.remove('is-zoom'); if (slide.v || dir === 1) { tw?.kill(); tw = null; dir = 0; slide.v = 0; about.classList.add('is-arriving'); about.classList.remove('is-in'); } return; }
    if (!wide) {     // one column: shrink and glide down to its place with the scroll, the text shown
      about.classList.remove('is-arriving'); about.classList.add('is-in');
      if (e >= 1) { globe.style.transform = globe.style.opacity = globe.style.filter = ''; globe.classList.remove('is-zoom'); return; }
    }
    // arrived (or scrolled on past): glide to its place; back up into the zoom: back to the middle
    if (wide) { if (y >= s1 - 3) slideTo(1); else if (y < s1 - 60) slideTo(0); }
    const k = 1 - Math.pow(1 - e, 2.2);
    const m = wide ? slide.v : sm(0.35, 1, e);                            // 0 = in the middle of the screen, 1 = in its place
    if (wide && m >= 1 && e >= 1) { globe.style.transform = globe.style.opacity = globe.style.filter = ''; globe.classList.remove('is-zoom'); return; }
    const dx = window.innerWidth / 2 - gx, dy = y + window.innerHeight / 2 - gy;
    globe.classList.add('is-zoom');
    globe.style.transform = `translate(${(dx * (1 - m)).toFixed(1)}px, ${(dy * (1 - m)).toFixed(1)}px) scale(${(GLOBE_S + (1 - GLOBE_S) * k).toFixed(4)})`;
    globe.style.opacity = sm(0, 0.35, e).toFixed(3);
    globe.style.filter = k < 0.97 ? `blur(${((1 - k) * 8).toFixed(1)}px)` : '';
  });
}
