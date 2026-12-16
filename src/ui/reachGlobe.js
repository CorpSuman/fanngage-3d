// Revenue 07, Global Reach: a globe seen from space, drawn with cobe (the globe library behind the React "globe" widgets;
// its own canvas inside the scene's host, updated from the shared GSAP ticker). Only the top of it shows (`CAP`, the top
// 25% of its height) rising from the bottom of the scene under the heading, fading out below (CSS mask on the host).
// Just the globe: no markers and no connection lines. Its dots are grey; hovering turns the dots round the pointer Ngage Blue, and
// the blue slowly spreads outward (`SPREAD`) until every dot is blue; leaving resets it to grey. It is a second, blue cobe globe
// over the grey one, shown inside a soft circle that grows from the pointer (made on the first hover, updated only while it shows). It turns slowly on its own, and you can drag it to turn it yourself (with a little
// momentum). Reduced motion: still. Colours follow the theme.
import createGlobe from 'cobe';
import { theme } from './theme.js';

const CAP = 0.25;                 // the share of the globe's height that shows (its top)
const SPAN = 1.12, SPAN_NARROW = 1.7;   // the globe's diameter as a multiple of the host's width (phones: larger, so the cap is not a sliver)
const TOP = 24;                   // headroom above the globe's top edge, px (room for its rim light)
const TILT = -0.62;               // resting tilt (radians): negative leans the north away, so the mid latitudes rise to the top rim
const IDLE = 0.07;                // rad/s, the slow turn away from it
const START_R = 90, SPREAD = 0.16;   // the blue circle starts at START_R px and grows SPREAD x the host's width per second
const D2R = Math.PI / 180;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// cobe turns the globe by phi (about its axis) and theta (its tilt): the phi that puts a longitude in the middle
const phiFor = (lng) => -Math.PI / 2 - lng * D2R;

export function initReachGlobe({ reduced, reach }) {
  const host = document.querySelector('[data-gl="reach"]');
  if (!host || !reach) return { update() {} };
  const scene = host.closest('.rscene');
  const canvas = document.createElement('canvas');
  canvas.className = 'reach__canvas';
  host.appendChild(canvas);
  host.dataset.cursor = reach.cursor || 'Drag to rotate';
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let globe = null, W = 0, H = 0, phi = phiFor(40), theta = TILT, visible = false, lastLight = -1;

  // the grey globe (a faint blue rim), and the blue one that shows under the pointer (it carries the bright blue glow)
  const common = (l) => ({ dark: 1 - l, diffuse: 1.2 + l * 0.6, mapBrightness: 5 + l * 4, mapBaseBrightness: l * 0.04, markerColor: [0.2, 0.6, 1.0] });
  const dim = (l) => ({ mapBrightness: 3 + l * 6 });   // the grey globe is darker (its dots are dimmer), the blue spot keeps its full brightness
  const colours = (l) => ({ ...common(l), ...dim(l), baseColor: mix([0.3, 0.32, 0.36], [0.5, 0.55, 0.66], l), glowColor: mix([0.03, 0.09, 0.2], [0.8, 0.84, 0.9], l) });   // the grey globe's rim: only a faint blue
  const coloursBlue = (l) => ({ ...common(l), baseColor: mix([0.08, 0.42, 1.0], [0.2, 0.5, 1.0], l), glowColor: mix([0.06, 0.38, 0.95], [0.8, 0.88, 1.0], l) });   // the blue layer carries the strong blue glow, so it shows where the cursor's circle is
  // the globe's disk: diameter D (css px), its top HEAD below the host's top, centred across. cobe draws the disk at 0.8 of
  // a square canvas, so the canvas is D / 0.8 wide, centred on the disk and clipped by the host (only the top shows);
  // it renders at `RES` of its css size (the glow is soft, so the upscale does not show)
  const RES = 0.8;
  const span = () => (W < 700 ? SPAN_NARROW : SPAN);
  const place = (cv) => {
    const D = W * span(), S = D / 0.8;
    cv.style.width = cv.style.height = S + 'px';
    cv.style.left = (W - S) / 2 + 'px';
    cv.style.top = (TOP - (S - D) / 2) + 'px';
    return Math.round(S * RES * dpr);
  };
  // the blue globe: the same view, on its own canvas over the grey one, made when the pointer first comes
  let blue = null, blueCanvas = null, hover = false, blueLive = 0, blueLight = theme.light, spread = START_R;
  const setR = (r) => host.style.setProperty('--hr', r.toFixed(0) + 'px');
  const makeBlue = () => {
    if (!blueCanvas) { blueCanvas = document.createElement('canvas'); blueCanvas.className = 'reach__canvas reach__canvas--blue'; host.appendChild(blueCanvas); }
    const px = place(blueCanvas);
    blueCanvas.width = blueCanvas.height = px;
    blue?.destroy();
    try { blue = createGlobe(blueCanvas, { devicePixelRatio: 1, width: px, height: px, phi, theta, mapSamples: 34000, opacity: 0.95, scale: 1, markers: [], arcs: [], ...coloursBlue(theme.light) }); } catch { blue = null; }
  };
  function make() {
    W = Math.round(host.clientWidth);
    if (W < 10) return;
    // the host is as tall as the visible cap: CAP of the globe's height, and the headroom above it (never taller than 56% of the screen)
    H = Math.round(Math.min(W * span() * CAP + TOP, window.innerHeight * 0.56));
    host.style.height = H + 'px';
    const px = place(canvas);
    canvas.width = canvas.height = px;
    globe?.destroy();
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: 1, width: px, height: px, phi, theta,
        mapSamples: 34000, opacity: 0.95, scale: 1,
        markers: [], arcs: [],
        ...colours(theme.light),
      });
    } catch { globe = null; host.classList.add('is-failed'); }
    if (blue) makeBlue();
  }
  make();
  new ResizeObserver(() => { if (Math.abs(host.clientWidth - W) > 2) make(); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
  // drag to rotate (a little momentum)
  let drag = null, vel = 0;
  const radius = () => (W * span()) / 2;
  host.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY }; vel = 0;
    try { host.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    host.classList.add('is-drag');
  });
  const end = () => { drag = null; host.classList.remove('is-drag'); };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);
  // hover: the blue shows in a soft circle round the pointer
  host.addEventListener('pointerenter', () => { hover = true; spread = START_R; setR(spread); if (!blue) makeBlue(); blueCanvas?.classList.add('is-on'); host.classList.add('is-hover'); });
  host.addEventListener('pointerleave', () => { hover = false; blueCanvas?.classList.remove('is-on'); host.classList.remove('is-hover'); });
  host.addEventListener('pointermove', (e) => {
    if (blueCanvas) {
      const r = blueCanvas.getBoundingClientRect();
      // on the host, so both globes (same box) read it: the blue shows in the circle, the grey dots give way inside it
      host.style.setProperty('--hx', (e.clientX - r.left).toFixed(0) + 'px');
      host.style.setProperty('--hy', (e.clientY - r.top).toFixed(0) + 'px');
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    vel = dx / radius();
    phi += vel;
    theta = Math.max(-1.2, Math.min(-0.05, theta + dy / radius()));
  });

  return {
    update(dt) {
      if (!globe) return;
      const op = scene ? +getComputedStyle(scene).opacity : 1;
      if (!visible || op < 0.01) return;
      if (hover) { blueLive = 0.7; if (!reduced) { spread = Math.min(spread + dt * W * SPREAD, W * 1.4); setR(spread); } }
      else { blueLive = Math.max(0, blueLive - dt); if (blueLive === 0 && spread !== START_R) { spread = START_R; setR(spread); } }   // keeps drawing while it fades out; then reset to grey
      if (reduced) { globe.update({ phi, theta }); if (blue && blueLive > 0) blue.update({ phi, theta }); return; }
      // the view: it turns slowly on its own, settles back to its tilt, and is in your hand while you drag it
      let tp = phi + dt * IDLE, tt = theta + (TILT - theta) * Math.min(1, dt * 1.5);
      if (drag) { tp = phi; tt = theta; }
      else if (Math.abs(vel) > 1e-4) { vel *= Math.pow(0.05, dt); tp = phi + vel; }   // momentum dies away
      phi = tp; theta = tt;
      const state = { phi, theta };
      if (theme.light !== lastLight) { lastLight = theme.light; Object.assign(state, colours(theme.light)); }
      globe.update(state);
      if (blue && blueLive > 0) {
        const bs = { phi, theta };
        if (theme.light !== blueLight) { blueLight = theme.light; Object.assign(bs, coloursBlue(theme.light)); }
        blue.update(bs);
      }
    },
  };
}
