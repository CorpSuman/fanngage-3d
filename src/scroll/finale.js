// The footer finale: the big FanNgage wordmark over a living crowd. The crowd is a field of blue dots laid out in
// perspective like stands seen from the pitch; a Mexican wave rolls across it again and again (dots lift and light
// up towards white as it passes), with a gentle ripple underneath. Moving the pointer over it sends rings out through
// the crowd from the pointer. The wordmark rises in with scroll and then floats.
// Plain 2D canvas, drawn from the shared GSAP ticker only while on screen (decoration only, aria-hidden).
import { gsap } from 'gsap';

export function initFinale({ reduced }) {
  const el = document.querySelector('.finale');
  if (!el) return;
  const canvas = el.querySelector('.finale__wave'), logo = el.querySelector('.finale__logo');
  const ctx = canvas?.getContext('2d');

  if (reduced) gsap.set(logo, { yPercent: 0, autoAlpha: 1 });
  else {
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 1 } })
      .fromTo(logo, { yPercent: 340, autoAlpha: 0, scale: 0.8 }, { yPercent: 0, autoAlpha: 1, scale: 1, ease: 'power2.out' }, 0.1);
  }
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0, cols = 0, t = 0, visible = false;
  const ROWS = 38, Z0 = 1, DZ = 0.2; // nearest row at depth 1, each row further back
  const ripples = [];

  function size() {
    W = el.clientWidth; H = el.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cols = Math.round(Math.min(90, Math.max(26, W / 17)));
    if (reduced) draw();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const horizon = H * 0.46, F = H * 0.56;
    const waveX = ((t * 0.12) % 1.6) - 0.3; // the Mexican wave's centre, sweeping left to right across the screen
    for (let r = ROWS - 1; r >= 0; r--) { // far rows first
      const z = Z0 + r * DZ;
      const depthFade = 1 - (r / ROWS) * 0.75;
      const baseY = horizon + F / z;
      const n = Math.round(cols * (0.7 + (r / ROWS) * 0.9)); // rows further back hold more, smaller fans
      for (let c = 0; c < n; c++) {
        const u = (c + 0.5 + (r % 2) * 0.5) / n;        // 0..1 across the screen
        const sx = u * W;
        // the Mexican wave (a lifted band, leaning slightly with depth) plus a soft ripple
        const d = u - waveX + r * 0.004;
        let h = Math.exp(-(d * d) / 0.0045) * 1.0 + Math.sin(u * 22 + r * 0.6 + t * 1.6) * 0.07;
        // pointer rings
        for (const p of ripples) {
          const dist = Math.hypot(sx - p.x, baseY - p.y), front = p.age * 420;
          const k = dist - front;
          if (k > -160 && k < 160) h += Math.cos(k * 0.045) * Math.exp(-(k * k) / 6000) * Math.exp(-p.age * 1.4) * 0.7;
        }
        const lift = Math.max(0, h);
        const sy = baseY - (h * H * 0.09) / z;
        const rad = Math.max(0.6, (2.6 + lift * 1.6) / z);
        const wht = Math.min(1, lift * 0.9);
        const a = (0.45 + lift * 0.55) * depthFade;
        ctx.fillStyle = `rgba(${Math.round(0 + 255 * wht)},${Math.round(123 + 132 * wht)},255,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  size();
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(el);
  if (reduced) return;

  gsap.ticker.add((time, dt) => {
    if (!visible) return;
    const s = Math.min(dt, 50) / 1000;
    t += s;
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].age += s; if (ripples[i].age > 2.6) ripples.splice(i, 1); }
    gsap.set(logo, { y: Math.sin(t * 1.1) * 8 }); // the wordmark floats
    draw();
  });

  // the pointer sends rings through the crowd (one every so often while it moves)
  let last = 0;
  el.addEventListener('pointermove', (e) => {
    if (t - last < 0.35) return;
    last = t;
    const r = el.getBoundingClientRect();
    ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, age: 0 });
    if (ripples.length > 6) ripples.shift();
  });
  el.addEventListener('pointerdown', (e) => { const r = el.getBoundingClientRect(); ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, age: 0 }); });
}
