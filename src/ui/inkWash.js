// The ink-wash exit of the opening, on a 2D overlay so the page (and its WebGL hero picture) is live underneath: a
// snapshot of the loader lifts away while a noisy blot, growing from the centre, erases it. Runs on the GSAP ticker.
// Used by the video loader (src/ui/videoLoader.js) and the 3D fallback loader (src/gl/logoLoader.js).
import { gsap } from 'gsap';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const quint = (p) => { p = clamp01(p); return p < 0.5 ? 16 * p ** 5 : 1 - (-2 * p + 2) ** 5 / 2; };
const vh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(vh(i, j), vh(i + 1, j), fx), lerp(vh(i, j + 1), vh(i + 1, j + 1), fx), fy); };
const fbm = (x, y) => { let v = 0, a = 0.5; for (let o = 0; o < 5; o++) { v += a * vnoise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return v; };

export function inkWashOut(snapshot, { duration = 1.5 } = {}) {
  const W = window.innerWidth, H = window.innerHeight;
  const out = document.createElement('canvas');
  out.className = 'intro-wash';
  out.width = W; out.height = H;
  document.body.appendChild(out);
  const g = out.getContext('2d');
  // the blot is computed small (one cell per 4 px) and drawn scaled up, which softens its edge
  const mw = Math.ceil(W / 4), mh = Math.ceil(H / 4);
  const mask = document.createElement('canvas'); mask.width = mw; mask.height = mh;
  const mg = mask.getContext('2d'), img = mg.createImageData(mw, mh);
  const dist = new Float32Array(mw * mh), n1 = new Float32Array(mw * mh), n2 = new Float32Array(mw * mh);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const px = (x - mw / 2) / mh, py = (y - mh / 2) / mh, i = y * mw + x;
    dist[i] = Math.hypot(px, py); n1[i] = fbm(px * 3.2 + 7, py * 3.2 + 3) - 0.5; n2[i] = fbm(px * 11 + 1, py * 11 + 9) - 0.5;
  }
  const t0 = performance.now();
  return new Promise((resolve) => {
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / (duration * 1000)), e = quint(p);
      const R = e * 1.5, k = Math.min(1, R * 2.5);
      for (let i = 0; i < dist.length; i++) {
        const edge = dist[i] + n1[i] * 0.45 * k + n2[i] * 0.12 * k;
        const a = 1 - clamp01((edge - (R - 0.16)) / 0.16);
        img.data[i * 4 + 3] = (a * a * (3 - 2 * a)) * 255;
      }
      mg.putImageData(img, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, W, H);
      const sc = 1 + e * 0.12;
      g.setTransform(sc, 0, 0, sc, (W - W * sc) / 2, (H - H * sc) / 2 - e * H * 0.04);
      g.drawImage(snapshot, 0, 0, W, H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      g.imageSmoothingEnabled = true;
      g.drawImage(mask, 0, 0, W, H);
      if (p >= 1) { gsap.ticker.remove(tick); out.remove(); resolve(); }
    };
    gsap.ticker.add(tick);
    tick();
  });
}

// resolves once the wheel/touch gesture that opened the page has died away (so the page lands at the top of the hero)
export function gestureQuiet() {
  let last = performance.now();
  const quiet = () => { last = performance.now(); };
  window.addEventListener('wheel', quiet, { passive: true });
  window.addEventListener('touchmove', quiet, { passive: true });
  return () => new Promise((ok) => {
    const t0 = performance.now();
    const check = () => { const now = performance.now(); if (now - last > 350 || now - t0 > 2000) ok(); else setTimeout(check, 80); };
    check();
  }).then(() => { window.removeEventListener('wheel', quiet); window.removeEventListener('touchmove', quiet); });
}
