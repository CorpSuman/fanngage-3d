// Why FanNgage as a roadmap on the ice. The road is built from the stops' layout positions (rebuilt on
// ScrollTrigger.refresh): it winds between the stops, which alternate left and right (one column on narrow screens).
// The blue N of the logo rides the road with scroll, hopping as it goes and drawing the trail behind it; each stop
// appears when the N reaches it. At the end the N lands exactly on the N of the full logo, the logo opens out and
// "Start the Journey" appears.
// Perspective: the road, the stops and the logo lie on one plane tilted back like the rink behind them. Every piece
// projects around the same vanishing point (the road centre, at the middle of the viewport), so they stay aligned.
// Hovering (or focusing) a stop enlarges it while an ink wash in the page colour hides everything else.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const NS = 'http://www.w3.org/2000/svg';
const N_CX = 133.6 / 309; // the N's centre across the full logo (svg units)

let trig = null, rd = null;
// the scroll positions where the rider stands on each stop, then at the landing: the paged scrolling (snap.js) stops on each
export function roadStops() {
  if (!trig || !rd || !rd.len) return [];
  const at = (l) => trig.start + (l / rd.len) * (trig.end - trig.start);
  return [...rd.stopAt.map((l) => at(l + 2)), trig.end];
}

export function initRoadmap({ reduced }) {
  const sec = document.querySelector('.why');
  const road = sec?.querySelector('.road');
  if (!road) return;
  const svg = road.querySelector('.road__svg');
  const bed = svg.querySelector('.road__bed'), lane = svg.querySelector('.road__lane'), trail = svg.querySelector('.road__trail');
  const nodesG = svg.querySelector('.road__nodes'), rider = svg.querySelector('.road__rider'), shadow = svg.querySelector('.road__shadow');
  const stops = [...road.querySelectorAll('.stop')];
  const arts = [...road.querySelectorAll('.stop-art')]; // the 3D infographic shown opposite each stop on hover
  const end = road.querySelector('.road__end'), logo = road.querySelector('.road__logo');
  const art = (el, show) => arts[stops.indexOf(el)]?.classList.toggle('is-on', show);
  stops.forEach((s) => s.setAttribute('tabindex', '0'));

  let len = 0, stopAt = [], nodes = [], progress = 0, shown = 0, bounceT = 0, nH = 30, arrived = false;
  let hot = null, off = () => {};

  // layout position inside the road (ignores transforms, so the tilt and the reveal offsets don't disturb it)
  const pos = (el) => { let x = 0, y = 0, e = el; while (e && e !== road) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
  // a smooth curve through the points (Catmull-Rom as cubic Beziers)
  const spline = (pts) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d;
  };

  function build() {
    const W = road.offsetWidth, H = road.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    road.style.setProperty('--pcx', `${W / 2}px`);
    const one = W < 760;
    const pts = [[one ? 22 : W / 2, 0]];
    nodes = stops.map((s) => {
      const [sx, sy] = pos(s), w = s.offsetWidth, h = s.offsetHeight;
      const left = sx + w / 2 < W / 2;
      // the stop scales from its inner edge; its perspective is shifted to the shared vanishing point
      s.style.setProperty('--ex', `${left ? sx + w : sx}px`);
      s.style.setProperty('--ey', `${sy + h / 2}px`);
      const x = one ? 22 : W / 2 + (left ? -1 : 1) * Math.min(46, W * 0.03); // the road leans towards each stop
      return [x, sy + h / 2];
    });
    nodes.forEach((n) => pts.push(n));
    // the road ends under the N of the full logo, where the rider lands
    const [lx, ly] = pos(logo), lw = logo.offsetWidth, lh = logo.offsetHeight;
    nH = lh;
    const [ex, ey] = pos(end);
    end.style.setProperty('--ex', `${ex + end.offsetWidth / 2}px`);
    end.style.setProperty('--ey', `${ey + end.offsetHeight / 2}px`);
    const landing = [lx + lw * N_CX, ly + lh];
    pts.push([landing[0], landing[1] - lh * 2.2], landing);
    const d = spline(pts);
    [bed, lane, trail].forEach((p) => p.setAttribute('d', d));
    len = trail.getTotalLength();
    trail.style.strokeDasharray = `${len} ${len}`;
    // where along the road each stop sits
    const samples = [];
    for (let l = 0; l <= len; l += 4) { const p = trail.getPointAtLength(l); samples.push([l, p.x, p.y]); }
    stopAt = nodes.map(([x, y]) => samples.reduce((b, s) => ((s[1] - x) ** 2 + (s[2] - y) ** 2 < b[1] ? [s[0], (s[1] - x) ** 2 + (s[2] - y) ** 2] : b), [0, Infinity])[0]);
    nodesG.replaceChildren(...nodes.map(([x, y]) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 6); c.setAttribute('class', 'road__node'); return c; }));
    tilt();
    draw();
  }

  // the shared vanishing line follows the middle of the viewport, so whatever is on screen lies on the same tilted plane
  function tilt() { road.style.setProperty('--py', `${(window.innerHeight * 0.5 - road.getBoundingClientRect().top).toFixed(1)}px`); }

  function draw() {
    if (!len) return;
    const l = progress * len;
    trail.style.strokeDashoffset = len - l;
    const p = trail.getPointAtLength(l), q = trail.getPointAtLength(Math.min(len, l + 6));
    const landing = Math.max(0, 1 - (len - l) / 140); // the hops die away as it comes in to land
    const hop = reduced ? 0 : (Math.abs(Math.sin((l / 120) * Math.PI)) * 30 + Math.abs(Math.sin(bounceT * 3.2)) * 8) * (1 - landing);
    const squash = reduced ? 1 : 1 - Math.max(0, 0.2 - hop / 60);
    const lean = landing >= 1 ? 0 : Math.max(-14, Math.min(14, Math.atan2(q.x - p.x, 6) * 20)) * (1 - landing); // leans into the bends
    const s = nH / 60; // the mark is 60 units tall; it rides at the size of the logo's N
    rider.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - hop).toFixed(1)}) rotate(${lean.toFixed(1)}) scale(${(s * (2 - squash)).toFixed(4)} ${(s * squash).toFixed(4)}) translate(-54 -60)`);
    shadow.setAttribute('cx', p.x);
    shadow.setAttribute('cy', p.y + 2);
    shadow.style.opacity = ((0.45 - hop / 110) * (1 - landing)).toFixed(3);
    shadow.setAttribute('rx', (14 - hop / 6).toFixed(1));
    let n = 0;
    stopAt.forEach((st, i) => { if (l >= st - 30) n = i + 1; });
    if (n !== shown) {
      shown = n;
      stops.forEach((st, i) => st.classList.toggle('is-reached', i < n));
      nodesG.querySelectorAll('.road__node').forEach((c, i) => c.classList.toggle('is-reached', i < n));
      if (hot && !hot.classList.contains('is-reached')) off(hot); // the hovered stop went back under the rider
    }
    // the landing: the N settles into the logo, which opens out around it, then the button rises
    const now = progress > 0.995;
    if (now !== arrived) { arrived = now; road.classList.toggle('is-arrived', arrived); }
  }

  trig = ScrollTrigger.create({
    trigger: road, start: 'top 62%',
    end: () => `top+=${pos(logo)[1] + logo.offsetHeight} 55%`, // lands when the logo is near the middle of the screen
    scrub: reduced ? true : 0.8,
    onUpdate: (st) => { progress = st.progress; draw(); },
  });
  rd = { get len() { return len; }, get stopAt() { return stopAt; } };
  ScrollTrigger.addEventListener('refresh', build);
  build();
  gsap.ticker.add((t, dt) => {
    tilt(); // every frame: a stale vanishing line would throw the tilted pieces out of place (cheap: one rect read)
    const r = road.getBoundingClientRect();
    if (reduced || r.bottom < -200 || r.top > window.innerHeight + 200) return;
    bounceT += dt / 1000;
    draw();
  });

  // the stadium pitch picture behind: faded, drifting in perspective through the section (parallax)
  const bg = sec.querySelector('.why__bg-img');
  if (bg && !reduced) {
    gsap.fromTo(bg, { z: -120, yPercent: 3, rotateX: 3 }, { z: 60, yPercent: -3, rotateX: -1.5, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 1 } });
  }

  // the ink wash: a soft-edged circle in the page colour grows from the hovered stop and hides the rest
  const wash = sec.querySelector('.why__wash');
  if (!wash) return;
  const ink = { r: 0, o: 0 };
  const paint = () => { wash.style.setProperty('--wr', `${ink.r.toFixed(1)}px`); wash.style.opacity = ink.o.toFixed(3); };
  let tw;
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const place = (el) => { const [x, y] = centre(el); wash.style.setProperty('--wx', `${x}px`); wash.style.setProperty('--wy', `${y}px`); };
  const maxR = () => Math.hypot(window.innerWidth, window.innerHeight) * 1.25;
  const on = (el) => {
    stops.forEach((s) => { if (s !== el) { s.classList.remove('is-hot'); art(s, false); } });
    if (!el.classList.contains('is-reached')) { if (hot) off(hot); return; }
    hot = el;
    el.classList.add('is-hot');
    art(el, true);
    place(el);
    tw?.kill();
    tw = gsap.to(ink, { r: maxR(), o: 1, duration: reduced ? 0.01 : 1.2, ease: 'power3.out', onUpdate: paint });
  };
  off = (el) => {
    if (hot !== el) return;
    hot = null;
    el.classList.remove('is-hot');
    art(el, false);
    tw?.kill();
    tw = gsap.to(ink, { r: 0, o: 0, duration: reduced ? 0.01 : 0.8, ease: 'power2.inOut', onUpdate: paint });
  };
  // scrolling away while hovering: wash back once the pointer is no longer over the hot stop
  let px = -1, py = -1;
  window.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
  window.addEventListener('scroll', () => {
    if (!hot || document.activeElement === hot) return;
    const r = hot.getBoundingClientRect();
    if (px < r.left || px > r.right || py < r.top || py > r.bottom) off(hot);
  }, { passive: true });
  stops.forEach((s) => {
    s.addEventListener('pointerenter', () => on(s));
    s.addEventListener('pointerleave', () => off(s));
    s.addEventListener('focus', () => on(s));
    s.addEventListener('blur', () => off(s));
  });
}
