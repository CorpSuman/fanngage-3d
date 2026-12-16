// Target brackets (after React Bits' TargetCursor, plain JS, no React): the normal system cursor stays; over a button,
// link, form field or interactive card, four corner brackets spring out from the pointer and snap around the element
// (matching its corner radius), lean a little toward the pointer, and squeeze on press. Away from targets nothing is
// drawn. Fine pointers only (touch keeps the native behaviour). Springs, stepped from the GSAP ticker (the one loop);
// the ticker callback does nothing while the brackets are at rest. Decoration: aria-hidden.
import { gsap } from 'gsap';

// buttons, links, form fields and the interactive cards (challenge cards, roadmap stops, feature and screen pickers)
export const TARGETS = 'a[href], button, [role="button"], input, textarea, select, .ccard, .stop';

const CORNERS = [0, 90, 180, 270];
const S = {
  hoverDuration: 0.2,  // snap time onto a target
  size: 14,            // bracket box at the pointer, where the brackets spring out from
  cornerSize: 11,
  thickness: 2,
  padding: 7,          // gap between the target and the brackets
  lean: 0.08,          // how far the brackets lean toward the pointer
};

const spring = (st, goal, k, c, dt) => {
  const h = dt / 2;
  for (let i = 0; i < 2; i++) { st.v += (k * (goal - st.x) - c * st.v) * h; st.x += st.v * h; }
};

export function initTargetCursor() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const root = document.createElement('div');
  root.className = 'target-cursor';
  root.setAttribute('aria-hidden', 'true');
  root.style.opacity = '0';
  const corners = CORNERS.map(() => root.appendChild(Object.assign(document.createElement('span'), { className: 'target-cursor__corner' })));
  document.body.appendChild(root);
  corners.forEach((c) => {
    c.style.width = c.style.height = `${S.cornerSize}px`;
    c.style.borderWidth = `${S.thickness}px 0 0 ${S.thickness}px`;
  });

  const pointer = { x: 0, y: 0, inside: false, pressed: false };
  const cx = { x: 0, v: 0 }, cy = { x: 0, v: 0 }, hw = { x: 0, v: 0 }, hh = { x: 0, v: 0 }, rad = { x: 0, v: 0 };
  const lock = { x: 0, v: 0 }, press = { x: 0, v: 0 };
  let target = null, targetRadius = 0, awake = false;

  const lockOn = (next) => {
    if (next === target) return;
    target = next;
    if (target) targetRadius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
  };
  // the target under the pointer, unless it is not shown yet (e.g. a roadmap stop before the N reaches it)
  const find = (x, y, el) => {
    const t = (el || document.elementFromPoint(x, y))?.closest?.(TARGETS);
    if (!t) return null;
    const cs = getComputedStyle(t);
    return cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.2 ? null : t;
  };

  function frame(time, deltaMs) {
    if (!awake) return;
    const dt = Math.min(0.05, (deltaMs || 16.7) / 1000);
    if (target && !target.isConnected) lockOn(null);
    const rect = target ? target.getBoundingClientRect() : null;
    const locked = !!rect && pointer.inside;
    const snapW = 4.6 / S.hoverDuration, snapK = snapW * snapW, snapC = 2 * 0.62 * snapW;

    spring(lock, locked ? 1 : 0, snapK, 2 * snapW, dt);
    spring(press, pointer.pressed ? 1 : 0, 900, 40, dt);

    // free: a small box riding on the pointer (invisible), so the brackets spring out from where the pointer is
    let gx = pointer.x, gy = pointer.y, gw = S.size / 2, gh = S.size / 2, gr = 0;
    if (locked) {
      const mx = rect.left + rect.width / 2, my = rect.top + rect.height / 2;
      gx = mx + (pointer.x - mx) * S.lean;
      gy = my + (pointer.y - my) * S.lean;
      gw = rect.width / 2 + S.padding;
      gh = rect.height / 2 + S.padding;
      gr = Math.min(targetRadius + S.padding, S.cornerSize);
    }
    if (lock.x < 0.01 && !locked) { cx.x = gx; cy.x = gy; hw.x = gw; hh.x = gh; cx.v = cy.v = hw.v = hh.v = 0; }
    spring(cx, gx, snapK, snapC, dt); spring(cy, gy, snapK, snapC, dt);
    spring(hw, gw, snapK, snapC, dt); spring(hh, gh, snapK, snapC, dt);
    spring(rad, gr, snapK, 2 * snapW, dt);

    const squeeze = 1 - press.x * 0.14;
    const w = Math.max(0, hw.x) * squeeze, h = Math.max(0, hh.x) * squeeze;
    const local = [[-w, -h], [w, -h], [w, h], [-w, h]];
    const r = Math.max(0, Math.min(rad.x, S.cornerSize));
    corners.forEach((c, i) => {
      c.style.transform = `translate3d(${(cx.x + local[i][0]).toFixed(2)}px, ${(cy.x + local[i][1]).toFixed(2)}px, 0) rotate(${CORNERS[i]}deg)`;
      c.style.borderTopLeftRadius = `${r.toFixed(2)}px`;
    });
    root.style.opacity = Math.max(0, Math.min(1, lock.x)).toFixed(3);

    // sleep once the brackets are gone or settled
    const moving = Math.abs(cx.v) + Math.abs(cy.v) + Math.abs(hw.v) + Math.abs(hh.v) > 0.01
      || Math.abs(lock.v) + Math.abs(press.v) > 0.001 || Math.abs(gx - cx.x) + Math.abs(gy - cy.x) > 0.05;
    if (!locked && lock.x < 0.002 && press.x < 0.002) awake = false;
    else if (!moving && !locked) awake = false;
  }
  gsap.ticker.add(frame);
  const wake = () => { awake = true; };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true;
    lockOn(find(pointer.x, pointer.y, e.target));
    wake();
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => { if (!e.pointerType || e.pointerType === 'mouse') { pointer.pressed = true; wake(); } }, { passive: true });
  window.addEventListener('pointerup', () => { pointer.pressed = false; wake(); }, { passive: true });
  // content scrolls under a still pointer: pick up whatever is under it now
  window.addEventListener('scroll', () => { if (pointer.inside) { lockOn(find(pointer.x, pointer.y)); wake(); } }, { passive: true, capture: true });
  const leave = () => { pointer.inside = false; pointer.pressed = false; lockOn(null); wake(); };
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);
}
