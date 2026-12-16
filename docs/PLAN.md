# Build Plan: "One Season" scroll site

The stadium plan (phases 0 to 7) is archived with the old site on the `stadium-3d` branch.

**Current phase:** 2 (review and polish).

## Phase 1: Rebuild (2026-12-06/07)
- [x] Study pcmp.jp and d-a-d.gr; write `docs/NEW_SITE_CONCEPT.md`
- [x] Save the 3D stadium site on branch `stadium-3d`; remove the 3D code, models and stadium docs on `fanngage-scroll`
- [x] Lenis + GSAP ScrollTrigger, one WebGL canvas, the page built from `content.js` (10 chapters, one scroll flow)
- [x] Fan line: heartbeat, rail, strands, knots, screen frame, phone, streams, constellation, orbit, end point
- [x] Cursor trail, hero stand wave, cursor label pill
- [x] Chapters styled: condensed type and whitespace, numbered rows, sticky Platform and Features with steps,
      blue Revenue chapter, night chapters (Why, About, Contact, footer)
- [x] Desktop and phone check, no console errors, share file rebuilt

**Done when:** the owner has reviewed the full scroll.

## Phase 2: Review and polish
- [ ] Owner review of each chapter
- [ ] Contact form backend (not connected yet; the form says so)
- [ ] Real-phone test (`npm run dev -- --host`), performance pass on low-end laptops
- [ ] Proofread copy and the HQ address against fanngage.com (TODOs in `content.js`)
- [ ] Hosting, analytics, deploy
