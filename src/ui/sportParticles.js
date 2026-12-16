// The Multi-sport display in the Why FanNgage tunnel: a cloud of blue particles that forms each sport in turn (football > ice hockey
// puck > basketball > baseball). Each shape (`sportPaths()` in tunnelArt.js) is drawn offscreen and sampled: most particles sit on
// its outline and seams, the rest lightly fill it. Between sports the particles burst out on curved paths and regather (staggered),
// then shimmer while it holds. The list beside it (`.hm__item`, `.hm__mark`) follows. 2D canvas, drawn only while it is on screen.
import { sportPaths } from './tunnelArt.js';

const N = 1100;                  // particles
const LINE_SHARE = 0.74;         // share on the outline and seams (the rest fill the shape)
const HOLD = 2.4, MOVE = 1.5;    // s: each sport holds, then the particles travel to the next
const BURST = 34;                // how far they fly out between shapes (viewBox units)
const VIEW = 236, CX = 118, CY = 112;   // the canvas covers x 0..236 of the 360 x 230 display; the shape's centre

// sample a shape: points on its strokes and inside its fill, sorted by angle so particles travel roughly round, not across
function sample({ shape, lines }) {
  const S = 3, size = 200 * S, c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const read = (draw) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, size, size); x.setTransform(S, 0, 0, S, size / 2, size / 2);
    draw(); const d = x.getImageData(0, 0, size, size).data, out = [];
    for (let i = 0; i < size * size; i += 2) if (d[i * 4 + 3] > 128) out.push([(i % size) / S - 100, Math.floor(i / size) / S - 100]);
    return out;
  };
  const sh = new Path2D(shape), ln = new Path2D(lines);
  const edge = read(() => { x.lineWidth = 2.2; x.strokeStyle = '#fff'; x.stroke(sh); x.stroke(ln); });
  const fill = read(() => { x.fillStyle = '#fff'; x.fill(sh); });
  const pick = (arr, n) => Array.from({ length: n }, () => arr[(Math.random() * arr.length) | 0]);
  const ang = (p) => Math.atan2(p[1], p[0]);
  const nl = Math.round(N * LINE_SHARE);
  return [...pick(edge, nl).sort((a, b) => ang(a) - ang(b)), ...pick(fill, N - nl).sort((a, b) => ang(a) - ang(b))];
}

export function initSportParticles(reduced) {
  const cv = document.querySelector('.hm__cv'); if (!cv) return;
  const svg = cv.parentElement.querySelector('svg');
  const items = [...svg.querySelectorAll('.hm__item')], mark = svg.querySelector('.hm__mark');
  const step = cv.closest('.tstep');
  const ctx = cv.getContext('2d');
  const T = sportPaths().map(sample);
  const P = Array.from({ length: N }, (_, i) => ({
    line: i < N * LINE_SHARE, d: Math.random() * 0.35, a: Math.random() * Math.PI * 2, r: 0.4 + Math.random() * 0.6,
    ph: Math.random() * 6.28, s: i < N * LINE_SHARE ? 0.9 + Math.random() * 0.7 : 0.6 + Math.random() * 0.5,
  }));
  let W = 0, k = 1, raf = 0, shown = false, t0 = performance.now(), cur = -1;
  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);      // layout size (the step's own scale is a transform)
    W = cv.offsetWidth; cv.width = Math.round(W * dpr); cv.height = Math.round(cv.offsetHeight * dpr); k = cv.width / VIEW;
  };
  const ease = (e) => (e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2);
  const setItem = (s) => {
    if (s === cur) return; cur = s;
    items.forEach((g, i) => g.classList.toggle('is-on', i === s));
    mark.style.transform = `translateY(${s * 36}px)`;
  };
  const draw = (now) => {
    raf = 0;
    if (step && step.style.visibility === 'hidden') { if (shown && !reduced) raf = requestAnimationFrame(draw); return; }   // another step is on
    if (!W) size();
    const t = reduced ? HOLD * 0.5 : (now - t0) / 1000, cyc = HOLD + MOVE;
    const n = Math.floor(t / cyc), u = t - n * cyc, from = n % 4, to = (n + 1) % 4;
    const m = u < HOLD ? 0 : (u - HOLD) / MOVE;          // 0 holding, 0..1 travelling
    setItem(m > 0.5 ? to : from);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, CX * k, CY * k);
    ctx.globalCompositeOperation = 'lighter';
    // a soft blue glow behind the shape, breathing a little while the particles fly
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 80);
    g.addColorStop(0, `rgba(0, 123, 255, ${0.16 + 0.1 * Math.sin(Math.PI * m)})`); g.addColorStop(1, 'rgba(0, 123, 255, 0)');
    ctx.fillStyle = g; ctx.fillRect(-90, -90, 180, 180);
    const A = T[from], B = T[to];
    for (let i = 0; i < N; i++) {
      const p = P[i], a = A[i], b = B[i];
      const e = m <= 0 ? 0 : ease(Math.min(1, Math.max(0, (m - p.d) / (1 - 0.35))));
      const fly = Math.sin(Math.PI * e) * BURST * p.r;    // out and back: a curved path through a point away from the centre
      const ox = Math.cos(p.a), oy = Math.sin(p.a);
      const sw = reduced ? 0 : Math.sin(t * 1.6 + p.ph) * 0.5;
      const x = a[0] + (b[0] - a[0]) * e + ox * fly + sw, y = a[1] + (b[1] - a[1]) * e + oy * fly + Math.cos(t * 1.3 + p.ph) * 0.5 * (reduced ? 0 : 1);
      const tw = p.line ? 0.7 + 0.3 * Math.sin(t * 3 + p.ph * 3) : 0.35;
      ctx.fillStyle = p.line ? `rgba(143, 196, 255, ${tw * (1 - 0.3 * Math.sin(Math.PI * e))})` : `rgba(77, 140, 255, ${tw})`;
      ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (shown && !reduced) raf = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([en]) => {
    shown = en.isIntersecting;
    if (shown && !raf) raf = requestAnimationFrame(draw);
  }).observe(step || cv);
  window.addEventListener('resize', () => { W = 0; if (!raf) raf = requestAnimationFrame(draw); });
}
