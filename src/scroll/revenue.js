// Revenue. 1) The root map: a blue dot under the word "Revenue" of the heading sends a line straight down; the page
// follows it (Lenis, locked while it runs), and above the names it splits into eight strings spread out like roots, one
// to each revenue stream's circle. Desktop: the names in two tiers (alternating), so each keeps one line; phones: a
// column, the roots run down the left. Built from DOM positions (the words, the circles; rebuilt on ScrollTrigger refresh).
// 2) The stack: one scene per stream, all in the same sticky stage. Scrolling never moves them up: the current scene
// zooms out and fades back into the depth while the next one arrives from in front of it (larger, fading in) and
// settles; later scenes sit above earlier ones (z-index). Each step holds a moment before it glides on.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const SVG = 'http://www.w3.org/2000/svg';
const narrow = () => window.matchMedia('(max-width: 700px)').matches;
// the depth move (tune here): the outgoing scene shrinks to OUT_SCALE and blurs; the incoming one starts at IN_SCALE
const OUT_SCALE = 0.62, IN_SCALE = 1.45, BLUR = 10;

export function initRevenue({ reduced, scroller }) {
  const sec = document.querySelector('#revenue');
  if (!sec) return;
  initRoots(sec, { reduced, scroller });
  initStack(sec, { reduced });
}

function initRoots(sec, { reduced, scroller }) {
  const roots = sec.querySelector('.roots');
  const svg = roots.querySelector('.roots__svg'), g = roots.querySelector('.roots__strings');
  const dot = roots.querySelector('.roots__dot');
  const words = sec.querySelector('.opener .display .line > span'); // the blue words: "Driving Revenue"
  const items = [...roots.querySelectorAll('.roots__item')];
  let shown = reduced, trunk = null, strings = [], tl = null;
  // never leave the names hidden: finish the reveal (a re-layout mid-drive, a paused tab, a jump past it)
  const finish = () => { if (tl && tl.progress() < 1) tl.progress(1); gsap.set(dot, { scale: 1 }); gsap.set(tipsEl, { clearProps: 'transform' }); gsap.set(labels.flat(), { opacity: 1, y: 0 }); };

  const tipsEl = items.map((it) => it.querySelector('.roots__tip'));
  const labels = items.map((it) => [...it.querySelectorAll('.row__no, .roots__name')]);

  const build = () => {
    const box = roots.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
    // the start: straight under the word "Revenue" (above the roots box, so negative y; the svg overflows), towards
    // its end so the drop clears the heading lines below it. Measured from the line boxes and the words' layout
    // positions, never their reveal transform
    const lineEls = [...words.closest('.display').querySelectorAll('.line')];
    const leftOf = (l) => l.getBoundingClientRect().left - box.left;
    const rightOf = (l) => leftOf(l) + l.firstElementChild.offsetWidth;
    const rev = [...words.querySelectorAll('em')].pop() || words;
    const revL = leftOf(lineEls[0]) + rev.offsetLeft, revR = revL + rev.offsetWidth;
    const clear = Math.max(0, ...lineEls.slice(1).map((l) => rightOf(l) + 16));
    const x0 = Math.min(revR - rev.offsetWidth * 0.1, Math.max(revL + rev.offsetWidth / 2, clear));
    const y0 = lineEls[0].getBoundingClientRect().bottom - box.top + 10;
    dot.style.left = `${x0}px`; dot.style.top = `${y0}px`;
    // the tips: their layout centres (a tip only scales in, so its centre never moves)
    const tips = tipsEl.map((t) => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    const phone = narrow();
    // where the line splits: above the middle of the names (desktop), or at the top of the column (phone)
    const y1 = Math.min(...tips.map((t) => t[1])); // the first tier
    const sx = phone ? tips[0][0] - 44 : box.width / 2;
    const sy = phone ? y1 - 34 : y1 - Math.min(150, Math.max(90, (y1 - y0) * 0.35));
    g.textContent = '';
    const add = (d, cls) => { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); g.appendChild(p); return p; };
    // the line: straight down from "Revenue", past the heading, then easing over to the split point
    // (below the subline too where it sits under the heading, as on phones; on desktop it is off to the right)
    const sub = sec.querySelector('.opener .aside'), subR = sub?.getBoundingClientRect();
    const under = subR && subR.left < x0 + 20 && subR.right > Math.min(x0, sx) - 20 ? [subR.bottom - box.top + 24] : [];
    const yd = Math.max(y0 + 20, ...under, ...lineEls.map((l) => l.getBoundingClientRect().bottom - box.top + 24));
    const my = yd + (sy - yd) * 0.5;
    trunk = add(`M${x0},${y0} V${yd} C${x0},${my} ${sx},${my} ${sx},${sy}`, 'roots__trunk');
    // the strings, each ending in its name's circle. Desktop: down from the split and swinging out to the name's
    // column, reaching it at the first tier; a second-tier string then drops straight on between the first-tier names.
    // Phone: down the left, then out to the right onto each name
    strings = tips.map(([x, y], i) => ({
      p: add(phone
        ? `M${sx},${sy} C${sx},${sy + (y - sy) * 0.75} ${sx + (x - sx) * 0.2},${y} ${x},${y}`
        : `M${sx},${sy} C${sx},${sy + (y1 - sy) * 0.6} ${x},${sy + (y1 - sy) * 0.3} ${x},${y1}${y > y1 + 1 ? ` L${x},${y}` : ''}`, 'roots__string'),
      dist: phone ? i : Math.abs(i - (items.length - 1) / 2),
    }));
    if (shown && tl && tl.progress() < 1) finish(); // rebuilt mid-drive: the new strings are drawn, so show the names too
    [trunk, ...strings.map((s) => s.p)].forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = shown ? 0 : L; });
  };

  // the drive: the line runs down from the words and the page follows it (Lenis scrolls, locked, as the line draws),
  // then it splits into the strings; each circle pops in as its string reaches it, then its name
  const DRIVE = 1.8;
  const drive = () => {
    if (shown) return;
    shown = true;
    const lenis = scroller?.lenis;
    // follow only when the words are on screen (arriving from below, or by a jump, it just draws)
    // (and not while a link is already scrolling the page there)
    const follow = lenis && lenis.isScrolling !== 'smooth' && words.getBoundingClientRect().top > -40;
    const lastY = Math.max(...tipsEl.map((t) => t.getBoundingClientRect().top)) + window.scrollY;
    const target = lastY - window.innerHeight * (narrow() ? 0.82 : 0.7);
    tl = gsap.timeline();
    setTimeout(finish, (0.3 + DRIVE + 3) * 1000); // a safety net once it should long be done
    tl.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' }, 0)
      .to(trunk, { strokeDashoffset: 0, duration: DRIVE, ease: 'power2.inOut' }, 0.3);
    if (follow && target > window.scrollY + 4) tl.call(() => lenis.scrollTo(target, { duration: DRIVE, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), lock: true }), null, 0.3);
    const split = 0.3 + DRIVE - 0.1;
    strings.forEach(({ p, dist }, i) => {
      const at = split + dist * 0.07;
      tl.to(p, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' }, at)
        .to(tipsEl[i], { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' }, at + 0.6)
        .to(labels[i], { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 }, at + 0.7);
    });
  };

  if (!reduced) {
    gsap.set(dot, { scale: 0 });
    gsap.set(tipsEl, { scale: 0 });
    gsap.set(labels.flat(), { opacity: 0, y: 12 });
    // active from the words down to the page end, so landing below it (a link, a reload) still draws the roots
    // the trigger is the line box (the words inside it are shifted by their reveal), so a jump to #revenue lands past it
    ScrollTrigger.create({ trigger: words.closest('.line'), start: matchMedia('(min-width: 901px) and (pointer: fine)').matches ? 'top 5%' : 'top 55%', end: 'max', onEnter: (self) => { self.kill(); drive(); },
      onRefresh: (self) => { if (self.progress > 0 && !shown) { self.kill(); drive(); } } });
  }
  ScrollTrigger.addEventListener('refresh', build);
  build();
}

function initStack(sec, { reduced }) {
  const stack = sec.querySelector('.rstack');
  const scenes = [...stack.querySelectorAll('.rscene')];
  const count = stack.querySelector('.rstack__count .cur');
  const n = scenes.length;
  if (reduced) { stack.classList.add('is-flat'); return; } // reduced motion: the scenes are a plain column
  scenes.forEach((s, i) => { s.style.zIndex = String(i + 1); });

  // each step: a short hold, then a glide to the next scene (smootherstep over 70% of the step)
  const stepEase = (f) => { const i = Math.floor(f), t = f - i; const s = Math.min(1, Math.max(0, (t - 0.15) / 0.7)); return i + s * s * s * (s * (s * 6 - 15) + 10); };
  const place = (p) => {
    const f = Math.min(n - 1, stepEase(p * (n - 1) * 1.0001));
    scenes.forEach((s, i) => {
      const d = i - f; // < 0: gone back into the depth; 0: in focus; > 0: still to come (in front)
      let scale, op, blur;
      if (d <= 0) { const k = Math.min(1, -d); scale = 1 - (1 - OUT_SCALE) * k; op = 1 - Math.min(1, k * 1.25); blur = BLUR * k; }
      else { const k = Math.min(1, d); scale = 1 + (IN_SCALE - 1) * k; op = 1 - Math.min(1, k * 1.15); blur = BLUR * 0.6 * k; }
      s.style.transform = `scale(${scale.toFixed(4)})`;
      s.style.opacity = op.toFixed(3);
      s.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      s.style.visibility = op > 0.002 ? 'visible' : 'hidden';
      s.toggleAttribute('inert', Math.abs(d) > 0.5);
    });
    count.textContent = String(Math.round(f) + 1).padStart(2, '0');
  };
  const P = { p: 0 };
  ScrollTrigger.create({
    trigger: stack, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => gsap.to(P, { p: st.progress, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: () => place(P.p) }),
    onRefresh: (st) => { P.p = st.progress; place(P.p); },
  });
  place(0);
}
