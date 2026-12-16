// Motion blur for the hero's 3D stadium transition (the fly-in past the fans, the turn and the rise to the top view, then back).
// The transition is driven by scroll, so its speed is the speed of `heroState.travel`; while it moves fast the whole 3D canvas is
// blurred along the motion (mostly vertical, a little sideways, like a camera moving past) by an SVG blur whose strength follows that
// speed, smoothed. It is applied only while it matters (no filter at rest, so there is no cost then). Not with reduced motion.
const MAX_Y = 6, MAX_X = 1.5;      // px of blur at the fastest (soft: a hint of motion, not a smear)
const FULL = 0.55;                 // the travel speed (per second) that is the fastest (the transition takes about 6 s)
const FOLLOW = 0.07;               // seconds: how quickly the blur follows the speed
const NS = 'http://www.w3.org/2000/svg';

export function initMotionBlur({ canvas, heroState, reduced }) {
  if (!canvas || !heroState || reduced) return { update() {} };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  svg.innerHTML = '<filter id="hero-motion" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur id="hero-motion-b" stdDeviation="0 0" edgeMode="duplicate"/></filter>';
  document.body.appendChild(svg);
  const blur = svg.querySelector('#hero-motion-b');
  let prev = heroState.travel ?? 0, speed = 0, on = false;
  return {
    update(dt) {
      const t = heroState.travel ?? 0;
      const v = dt > 0 ? Math.abs(t - prev) / dt : 0;
      prev = t;
      speed += (v - speed) * (1 - Math.exp(-dt / FOLLOW));
      const amt = Math.min(1, speed / FULL) * (t > 0.002 && t < 0.998 ? 1 : 0.6);   // a little carries over just before and after
      if (amt < 0.03) { if (on) { canvas.style.filter = ''; on = false; } return; }
      blur.setAttribute('stdDeviation', `${(amt * MAX_X).toFixed(2)} ${(amt * MAX_Y).toFixed(2)}`);
      if (!on) { canvas.style.filter = 'url(#hero-motion)'; on = true; }
    },
  };
}
