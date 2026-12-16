// About: an earth globe drawn with cobe (its own small canvas inside the HTML host). It shows the continents as
// dots, turns slowly, and can be dragged to rotate (with a little momentum). Touching it sends slow connection lines
// out from the touched spot across the globe, in blues with a glow (a second, transparent cobe draws them wide and
// blurred, screen-blended on top). Colours follow the theme.
// Updated from the shared GSAP ticker (no second loop).
import createGlobe from 'cobe';
import { theme } from './theme.js';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// connection lines: blues only
const LINE_COLOURS = [[0.2, 0.58, 1], [0.5, 0.78, 1], [0.12, 0.45, 1]];
const R = 0.8; // cobe's globe radius in clip space (scale 1, square canvas)
const D2R = Math.PI / 180;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// the inverse of cobe's projection: a point on the canvas (0..1) to [lat, lng], or null off the globe
function pick(u, v, phi, theta) {
  const sx = u * 2 - 1, sy = 1 - v * 2, rr = sx * sx + sy * sy;
  if (rr > R * R) return null;
  const dz = Math.sqrt(R * R - rr);
  const ct = Math.cos(theta), st = Math.sin(theta), cp = Math.cos(phi), sp = Math.sin(phi);
  const X = sx, Y = ct * sy + st * dz, Z = -st * sy + ct * dz; // undo the tilt
  const x = cp * X - sp * Z, z = sp * X + cp * Z;               // undo the turn
  const lat = Math.asin(Math.max(-1, Math.min(1, Y / R))) / D2R;
  let lng = (Math.atan2(z, -x) + Math.PI) / D2R;
  lng = ((lng + 540) % 360) - 180;
  return [lat, lng];
}

export function initCobeGlobe({ reduced }) {
  const host = document.querySelector('[data-gl="globe"]');
  if (!host) return { update() {} };
  const canvas = document.createElement('canvas');
  canvas.className = 'about__canvas';
  host.appendChild(canvas);
  host.dataset.cursor = 'Drag to rotate';
  // the glow layer: same view, only the lines, wide and blurred (the transparent globe disc vanishes under screen blending)
  const glowBox = document.createElement('div');
  glowBox.className = 'about__glow';
  const glowCanvas = document.createElement('canvas');
  glowBox.appendChild(glowCanvas);
  host.appendChild(glowBox);
  let glow = null;

  let globe = null, size = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let phi = 2.4, theta = 0.32, vel = 0, drag = null, visible = false;

  const colours = (l) => ({
    dark: 1 - l,
    diffuse: 1.2 + l * 0.6,
    mapBrightness: 6 + l * 4,
    mapBaseBrightness: l * 0.04,
    baseColor: mix([0.16, 0.32, 0.62], [0.72, 0.82, 1.0], l),
    markerColor: [0.0, 0.48, 1.0],
    glowColor: mix([0.05, 0.25, 0.6], [0.78, 0.86, 1.0], l),
  });

  function make() {
    size = Math.round(host.clientWidth);
    if (size < 10) return;
    canvas.width = canvas.height = size * dpr;
    globe?.destroy();
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr, width: size * dpr, height: size * dpr, phi, theta,
        mapSamples: 20000, opacity: 0.95, scale: 1,
        markers: [], arcs: [], arcWidth: 0.9, arcHeight: 0.55, markerElevation: 0.005, // tall arcs: the lines lift off the globe and curve back down
        ...colours(theme.light),
      });
    } catch { globe = null; host.removeChild(canvas); }
    glow?.destroy();
    try {
      glowCanvas.width = glowCanvas.height = size;
      glow = createGlobe(glowCanvas, {
        devicePixelRatio: 1, width: size, height: size, phi, theta, mapSamples: 1000, mapBrightness: 0, mapBaseBrightness: 0,
        baseColor: [0, 0, 0], markerColor: [0.3, 0.65, 1], glowColor: [0, 0, 0], diffuse: 0, dark: 0, opacity: 0, scale: 1,
        markers: [], arcs: [], arcWidth: 3.4, arcHeight: 0.55, markerElevation: 0.005,
      });
    } catch { glow = null; }
  }
  make();
  new ResizeObserver(() => { if (Math.abs(host.clientWidth - size) > 2) make(); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  // drag to rotate
  // connection lines: each grows slowly from the touched spot to somewhere across the globe, holds, then its tail
  // follows it in and it is gone
  let lines = [], pulses = [], colour = 0, drawn = false;
  const spawn = (from, n) => {
    for (let k = 0; k < n; k++) {
      const lat = Math.max(-58, Math.min(70, from[0] + (Math.random() - 0.5) * 90));
      const lng = from[1] + (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 95); // mostly on the visible side, so the rise reads
      lines.push({ from, to: [lat, ((lng + 540) % 360) - 180], color: LINE_COLOURS[colour++ % LINE_COLOURS.length],
        t: -k * 0.35, grow: 3.4 + Math.random() * 1.8, stay: 1.6 + Math.random(), fade: 2.2 });
    }
    pulses.push({ at: from, t: 0 });
    if (lines.length > 40) lines.splice(0, lines.length - 40);
  };
  const touchAt = (e) => { const b = canvas.getBoundingClientRect(); return pick((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, phi, theta); };
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable */ } canvas.classList.add('is-drag');
    const at = touchAt(e);
    if (at) spawn(at, 3); // one small burst per touch
  });
  const end = () => { drag = null; canvas.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    vel = dx / 180;
    phi += vel;
    theta = Math.max(-0.6, Math.min(0.9, theta + dy / 300));
  });

  let lastLight = -1;
  return {
    update(dt) {
      if (!globe || !visible) return;
      if (!drag) {
        vel *= Math.pow(0.04, dt); // momentum dies away
        phi += vel + (reduced ? 0 : dt * 0.18);
      }
      const state = { phi, theta };
      if (lines.length || pulses.length || drawn) {
        drawn = lines.length + pulses.length > 0; // one last update clears them
        lines.forEach((l) => { l.t += dt; });
        lines = lines.filter((l) => l.t < l.grow + l.stay + l.fade);
        pulses.forEach((p) => { p.t += dt; });
        pulses = pulses.filter((p) => p.t < 2.4);
        state.arcs = lines.filter((l) => l.t > 0).map((l) => {
          const head = ease(l.t / l.grow), tail = ease((l.t - l.grow - l.stay) / l.fade);
          return { from: l.from, to: l.to, color: l.color, progress: [tail, Math.max(tail + 0.001, head)] };
        });
        state.markers = pulses.map((p) => ({ location: p.at, size: 0.01 + 0.012 * Math.sin(Math.min(1, p.t / 2.4) * Math.PI), color: [0.6, 0.85, 1] })); // a small touch point
        glow?.update({ phi, theta, arcs: state.arcs, markers: state.markers.map((m) => ({ ...m, size: m.size * 1.8 })) });
      }
      if (theme.light !== lastLight) { lastLight = theme.light; Object.assign(state, colours(theme.light)); }
      globe.update(state);
    },
  };
}
