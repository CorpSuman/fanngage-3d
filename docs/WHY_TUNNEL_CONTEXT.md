# Why FanNgage "stadium tunnel": session context (hand-off)

Branch: `why-tunnel` (cut from `fanngage-scroll`; nothing committed yet: the working tree holds all of this work).
Project rules: see `CLAUDE.md` (no commits unless asked, no new dependencies, no deleting files without asking, verify at 1440x900 and phone width).

## What was asked, in order
1. Add a nav link "Why Us ?" -> `#feature-services`; make the Why section's road stop at every step (done earlier).
2. Redesign Why FanNgage as a **stadium tunnel**: each reason comes out of the tunnel and holds on screen one at a time (text one side, graphic the other, swapping each step); scrolling goes deeper into the tunnel.
3. Tunnel looked childish -> **modelled in Blender**; graphics redesigned to fit the tunnel.
4. Too bright -> **dark, low-poly, web-optimised**, in the look of React Bits' GridScan (lines `#4d4757`, scan `#7dd3fc`), zoom closer with scroll, content speed vs tunnel zoom = parallax.
5. Rounder top, lines properly connected / perspective-mapped, pulse **only on scroll** (not periodic), lower intensity, more glow, motion blur on the pulse.
6. Logo + "Start the Journey" must appear **after exiting the tunnel**, and **no arrow** in that button.

## What exists now
- `src/gl/tunnelScan.js`: own three.js canvas. Loads `public/why/tunnel/tunnel.glb` (Blender, ~1.25k tris, 25 KB: round-topped arch, ribs, portal cap; UVs in square 0.8 m grid units). Shader draws grid lines with real width (`THICK`, tapers in perspective), depth fade, floor reflection. Pulse driven by scroll speed (ring + wide glow + smeared tail; fades when scroll stops). `frame(walk, t, dt, still, steps)`: walk 0..1 = tunnel, >1 = out through the portal. Pointer parallax.
- `src/scroll/roadmap.js`: pinned stage (`.tunnel`, height `(n+1)*100vh`, n = steps + 1). Eased camera `p`; each step's text and display scale/blur/fade about the stage centre (emerge, hold, pass overhead). After the last step: `.tunnel__exit` light floods, then dark logo + CTA fade in. `roadStops()` = steps + exit (skips the empty far end) for `snap.js`. Reduced motion: `.is-flat` plain list.
- `src/ui/tunnelArt.js` + `.hud*` CSS: 7 glass "display" graphics (plans, support, brand kit, pitch 4-3-3, revenue streams, insights, sports); no invented figures. `roadArt.js` (old isometric art) kept, unused.
- `src/ui/page.js`: Why markup (`.tunnel`, `.tstep`, `.tunnel__film`, `.tunnel__exit`, `.tunnel__end`); CTA has no arrow.
- `src/styles/site.css`: `.tunnel*`, `.tstep*`, `.hud*` appended at the end; old road CSS removed. Stage is always dark.
- Blender source script (scratchpad, not in repo): `C:\Users\RajdeepRouth\AppData\Local\Temp\claude\s\097770628046\scratchpad\tunnel_lp.py` (run: `blender -b -P tunnel_lp.py -- out.glb`). `tunnel.py` there is the old rendered-frame version (unused).
- `CLAUDE.md` roadmap entry is up to date.

## Verified / not verified
Verified in the browser at 1440x900: steps, exit light, logo + button, no console errors.
Not verified: phone width, light theme, real wheel/trackpad paging, reduced motion, pulse feel on real scroll.

## Likely next tweaks
Pulse strength/length (`PULSE_*` in tunnelScan.js), resting grid brightness, exit light look, `FAR`/`PASS`/`HOLD`/`EASE_T` in roadmap.js, phone layout check.
