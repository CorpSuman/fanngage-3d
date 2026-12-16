// Pointer state shared with the WebGL layer, and the small label pill that trails the pointer over elements with
// data-cursor="<label>" (pcmp style). Fine pointers only; the pill is decoration (the label is never the only cue).
export const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, moved: 0 };

export function initCursor({ reduced }) {
  const fine = window.matchMedia('(pointer: fine)').matches;
  window.addEventListener('pointermove', (e) => {
    pointer.vx = e.clientX - (pointer.active ? pointer.x : e.clientX);
    pointer.vy = e.clientY - (pointer.active ? pointer.y : e.clientY);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    pointer.moved = performance.now();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.active = false; });

  const pill = document.querySelector('#cursor-pill');
  if (!fine || !pill) return { update() {} };
  const text = pill.querySelector('span');
  let px = 0, py = 0, label = '';
  document.addEventListener('pointerover', (e) => {
    const host = e.target.closest('[data-cursor]');
    const next = host ? host.dataset.cursor : '';
    if (next === label) return;
    label = next;
    if (label) text.textContent = label;
    pill.classList.toggle('is-on', !!label);
  });

  return {
    // called every frame from the main loop
    update() {
      const k = reduced ? 1 : 0.18;
      px += (pointer.x + 18 - px) * k;
      py += (pointer.y + 18 - py) * k;
      pill.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    },
  };
}
