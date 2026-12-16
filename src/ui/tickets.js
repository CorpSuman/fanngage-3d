// Revenue 01, Ticket Booking System: the price pill and the section buttons for the stadium (src/gl/ticketStadium.js).
// Hovering a section of the stadium shows its name and price by the pointer and marks its button; hovering or focusing
// a button lifts that section in the stadium and shows the pill above it. Without WebGL the buttons still list every
// section with its price.
export function initTickets({ stadium }) {
  const root = document.querySelector('.tiers');
  if (!root) return;
  const pop = root.querySelector('.tiers__pop');
  const popName = pop.querySelector('.tiers__pop-name'), popPrice = pop.querySelector('.tiers__pop-price');
  const btns = [...root.querySelectorAll('.tiers__btn')];
  const byId = new Map(btns.map((b) => [b.dataset.tier, b]));
  if (!stadium) { root.classList.add('is-flat'); return; } // no WebGL: the list alone

  const place = (x, y) => {
    const r = root.getBoundingClientRect();
    pop.style.transform = `translate(${x - r.left}px, ${y - r.top}px) translate(-50%, calc(-100% - 18px))`;
  };
  // the glass card hovers: it tilts a little against the pointer (and its price and name sit at different depths, CSS 3D),
  // and it is liquid glass (src/ui/glass.js: its edges bend what is behind it, a little colour split, a frosted blur)
  const stage = root.querySelector('.tiers__stage');
  const tilt = (e) => {
    const r = stage.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    pop.style.setProperty('--rx', nx.toFixed(3));
    pop.style.setProperty('--ry', ny.toFixed(3));
  };
  // a glass shine sweeps across the card each time it appears or moves to another section
  const shine = () => { pop.classList.remove('is-shine'); void pop.offsetWidth; pop.classList.add('is-shine'); };
  let last = null;
  let fromPointer = false; // a button pick keeps the pill on its section, not on the pointer
  stadium.onPick((id, at) => {
    fromPointer = !!at;
    btns.forEach((b) => b.classList.toggle('is-on', b.dataset.tier === id));
    root.classList.toggle('is-picking', !!id);
    if (!id) { pop.classList.remove('is-on'); last = null; return; }
    const b = byId.get(id);
    popName.textContent = b.querySelector('.tiers__name').textContent;
    popPrice.textContent = b.dataset.price;
    if (b.dataset.color) pop.style.setProperty('--tc', b.dataset.color);
    if (id !== last) shine();
    last = id;
    const p = at || stadium.project(id);
    if (p) place(p.x, p.y);
    pop.classList.add('is-on');
  });
  // the pill follows the pointer while it is over the stadium
  stage.addEventListener('pointermove', (e) => { tilt(e); if (fromPointer && pop.classList.contains('is-on')) place(e.clientX, e.clientY); });
  btns.forEach((b) => {
    const on = () => stadium.force(b.dataset.tier);
    const off = () => stadium.force(null);
    b.addEventListener('pointerenter', on);
    b.addEventListener('pointerleave', off);
    b.addEventListener('focus', on);
    b.addEventListener('blur', off);
    b.addEventListener('click', on);
  });
}
