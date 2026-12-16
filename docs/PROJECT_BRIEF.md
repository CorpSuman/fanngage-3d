# Project Brief: FanNgage 3D Website

> **SUPERSEDED (2026-12-07).** This brief describes the old 3D stadium site (branch `stadium-3d`). The current site
> follows `docs/NEW_SITE_CONCEPT.md`. Section 3 (content) still describes the copy that lives in `src/content/content.js`.

Source of truth: this repo copy (`docs/PROJECT_BRIEF.md`). After big changes, re-upload it to the Claude Project.
Content and motive come from the current site (fanngage.com). **No visual reference is taken from it.**
Last decision pass: venue-led scroll story (ice hockey first), UI palette blue / white / black only, revised budgets.

---

## 1. Concept
- **Product:** FanNgage, a white-label fan engagement platform for sports clubs, teams and leagues: a branded club app for fans plus an admin dashboard for the club. Powered by Geotech Infoservices.
- **Site type:** single-page B2B product site; its job is lead generation.
- **Primary audience:** decision makers at clubs, teams and leagues (commercial, marketing, digital, partnerships). Fans are the product's users, not the site's audience.
- **Markets:** UK, DACH, Nordics, Benelux; HQ in India. Language: English.
- **Sports (venues):** ice hockey, soccer, basketball, rugby. The visitor can switch the sport and the whole 3D venue changes; **the content never changes**. Ice hockey is built first. (Rugby replaces American football from the earlier brief; confirm if American football is still wanted.)
- **Devices:** desktop-leaning (B2B), but mobile must work fully on the low quality tier.
- **Motive:** fan passion exists but clubs fail to turn it into loyalty and revenue. FanNgage is the one platform that does.
- **One-line message:** Turn fan passion into lasting loyalty and measurable revenue, with one club app.
- **Primary CTA:** Book a Demo (also "Schedule a Call"; both go to the contact section).
- **Success metric:** demo requests / contact form submissions.
- **Mood:** a realistic night arena. Floodlit, quiet, cinematic; the venue is the stage for the story.
- **Reference sites:** none. The venue models are the visual reference.

## 2. Narrative arc
**Problem → Transformation → Product → Value → Trust → Action**

The 8 challenges map onto the 6 solutions. This pairing is the core of the story.

| Challenge | Solved by |
|-----------|-----------|
| Low Engagement Platforms | Exclusive Content Hub |
| One-Sided Communication | Global Community Spaces |
| Fragile Loyalty | Loyalty & Rewards |
| Game Day Gaps | Exclusive Content Hub |
| Limited Monetization | Unified Commerce Platform + Sponsorship Activations |
| Global Fan Disconnect | Global Community Spaces |
| Scattered Digital Channels | Unified Commerce Platform |
| Low Data Visibility | Real-Time Insights |

## 3. Content architecture
Keep the current anchor IDs so existing links still work.

| # | Section | Anchor | Content | Items |
|---|---------|--------|---------|-------|
| 1 | Hero | `#hero` | Headline "Ngage with Fans / Boost your Fanbase"; subline on engagement, loyalty programs and unified experiences; CTA Book a Demo; sport switcher | 4 sports |
| 2 | Challenges | `#fan-engagement` | "Why Fan Engagement Still Remains a Challenge" + intro | 8 challenges |
| 3 | Solutions | `#solutions` | "FanNgage is Redefining Clubs & Fans Connections" | 6 solutions |
| 4 | Admin dashboard | `#platform` (new, add a nav item) | "Your Club App, Ready in Moments": campaigns, fan journeys, performance from one dashboard; CTA Schedule a Call | 1 product view |
| 5 | Key features | `#key-features` | App features | 8 features |
| 6 | Revenue | `#revenue` | "Driving Revenue via Digital Fan Engagement" | 8 revenue streams |
| 7 | Why FanNgage | `#feature-services` | "Designed for the Game, Built for the Fans" | 7 differentiators |
| 8 | About | `#about-us` | Intro, Mission, Vision | 2 statements |
| 9 | Contact | `#contact-us` | "How can we Help?", form, HQ address, regional contacts | 1 form, 5 offices |
| 10 | Footer | – | Tagline, nav, legal links, socials, copyright | – |

**Item lists**
- **Challenges (8):** Low Engagement Platforms, One-Sided Communication, Fragile Loyalty, Game Day Gaps, Limited Monetization, Global Fan Disconnect, Scattered Digital Channels, Low Data Visibility.
- **Solutions (6):** Unified Commerce Platform, Sponsorship Activations, Global Community Spaces, Real-Time Insights, Loyalty & Rewards, Exclusive Content Hub.
- **Key features (8):** News, Squads & Rosters, Schedule, Standings, Statistics, Gamification, Merchandise Store, Ticketing.
- **Revenue streams (8):** Game Day Sales, Streaming & Media, Sponsorships, Merchandising, Digital Channels, Loyalty Programs, Global Reach, Data Insights.
- **Differentiators (7):** Flexible Plans, Ongoing Support, Custom Branding, Sports Expertise, Revenue-Driven, Data Insights, Multi-Sport Ready.
- **Contacts:** India HQ (Kolkata address), UK (David Holdcroft), DACH (Norbert Watermann), Nordics (Jesper Wieder), Benelux (Martijn Hekkenberg). Phone and email exactly as on the current site.
- **Footer legal pages (plain HTML pages, outside the 3D experience):** Terms & Conditions, Privacy Policy, Shipping Policy, Intellectual Property Policy, EULA, Disclaimer, Data Deletion Policy, Refund Policy.
- **Socials:** LinkedIn, Facebook, Instagram, X.

Full copy for each item: pull from the current site during build; edit per section 4.

## 4. Content notes (fix during the revamp)
- **Decided:** use "matchday" (not "Game Day") everywhere in new copy. Keep the brand spelling "FanNgage" and the "Ngage" wordplay. Keep both CTA labels (Book a Demo, Schedule a Call); both go to `#contact-us`. The admin dashboard section gets `#platform` and a nav item.
- **Repetition:** "Data insights" appears in Challenges, Solutions, Revenue and Why FanNgage. Keep it strong in Solutions and the dashboard beat; shorten elsewhere.
- **Reused intro:** Solutions reuses the Challenges intro text. Write a new intro for Solutions.
- **Duplicated blocks:** the current page repeats Challenges and Why FanNgage (desktop/mobile variants). The new site has one version of each.
- **Kept separate for now:** Revenue and Why FanNgage stay as two beats.
- **Storyboard copy policy:** display headings and short sublines follow the storyboard; items, counts, names and contacts follow the real site (section 3). The storyboard's invented figure ("+42%") is not used.

## 5. Scene story
**The visual spec for every beat is `docs/STORYBOARD.md` (with `docs/reference/storyboard.png`). Where this table and that file differ on layout, type or UI, the storyboard spec wins; facts and copy come from section 3.**

One continuous camera path through one venue. The camera is driven by **named anchors** in the venue file (section 7), never by hard-coded coordinates, so every sport can reuse the same path.
Scroll lengths: total **1,200 vh** (the earlier draft said 1,300; the rows add up to 1,200).

| # | Section | Scroll (vh) | Camera and venue action | Anchors used | On-screen content |
|---|---------|-------------|-------------------------|--------------|-------------------|
| 1 | Hero | 100 | Ngage Blue field with white display type irises open onto the dark arena. Floodlights power on in sequence from the overview pose. Sport switcher visible. | `ANCHOR_Overview` | Headline, subline, Book a Demo, sport switcher |
| 2 | Challenges | 200 | Slow orbit of the upper bowl in 8 stops. Each challenge picks one sector: its lights flicker and its crowd fades out. Upper stands start sparse. | `ANCHOR_Sector_01..08` | 8 challenges, one per sector |
| 3 | Solutions | 200 | Camera drops to the rinkside pose. Sectors relight and refill in Ngage Blue; thin lines connect the crowd into a network. Each solution lights its part of the venue (see mapping below). | `ANCHOR_Rinkside`, sectors | 6 solutions |
| 4 | Admin dashboard | 100 | Fly-up to the centre-hung scoreboard. The scoreboard screen becomes the dashboard, then the HTML panel cross-fades in. | `ANCHOR_Scoreboard` | Section copy, Schedule a Call |
| 5 | Key features | 150 | Over-the-shoulder shot of the hero fan in the lower bowl. The venue dims; the phone screen swaps through 8 feature screens. | `ANCHOR_FanPhone` | 8 features |
| 6 | Revenue | 150 | High roof-level camera looking down. Each of the 8 sectors gets a rising Ngage Blue light column; scoreboard counts up. | `ANCHOR_RoofHigh`, sectors | 8 revenue streams |
| 7 | Why FanNgage | 100 | Calm slow arc over centre ice. Venue lights ease down. A pool of light on the faceoff circle with 7 markers floating around it. | `ANCHOR_CenterIce` | 7 differentiators |
| 8 | About | 100 | The camera rises through the roof as the venue fades to dark navy; a dotted globe (cobe) fades in on the right with a marker per region and arcs from Kolkata HQ. | `ANCHOR_RoofOpen` | Mission, vision |
| 9 | Contact | 100 | Descent back into the quiet arena. One spotlight on centre ice; the form sits beside it. | `ANCHOR_CenterIce` | Form, offices |

**Solution to venue mapping (hockey):** Unified Commerce Platform → concourse portals; Sponsorship Activations → LED boards; Global Community Spaces → the crowd network; Real-Time Insights → scoreboard; Loyalty & Rewards → lower-bowl seating; Exclusive Content Hub → upper LED ribbon.
**Challenge and revenue stream i → `ANCHOR_Sector_0i`.**
**Reduced motion:** camera moves become crossfades between still frames taken at each anchor.
**Players:** ten stylised skaters (5 Home in Ngage Blue and white, 5 Away in white and black) skate loops on the ice in beats 1, 3 and 7 and idle in beat 9. They are built in the crowd's blocky style (`assets.md`).

## 6. Non-goals
- The site is not the fan app: no logins, live sports data, ticketing or payments.
- Legal pages are not part of the 3D experience.
- No CMS in v1. English only in v1.
- No visual reference from the current site (layout, colors, imagery, hero video).
- **The 3D venue's colours are never edited by the website code.** (The model keeps its own colours; the UI palette rule in section 9 applies to HTML only.)

## 7. Stack and venue system
- **Stack decided:** vanilla Three.js + Vite + GSAP ScrollTrigger. `CLAUDE.md` already matches.
- **Smooth scrolling:** native scroll first. Lenis is an optional later addition and needs approval as a new dependency.
- **Approved dependency for the globe beat:** `cobe` (about 5 KB, no dependencies), used directly from vanilla JS. Details in `docs/STORYBOARD.md` section 4.
- **Venue contract (the same for all four sports):**
  - One venue file per sport: `SM_Venue_Hockey.glb`, `SM_Venue_Soccer.glb`, `SM_Venue_Basketball.glb`, `SM_Venue_Rugby.glb`.
  - Required anchor empties: `ANCHOR_Overview`, `ANCHOR_Rinkside` (pitch-side / courtside in other sports), `ANCHOR_Scoreboard`, `ANCHOR_CenterIce` (centre of play), `ANCHOR_RoofHigh`, `ANCHOR_RoofOpen`, `ANCHOR_FanPhone`, `ANCHOR_Sector_01` to `ANCHOR_Sector_08`.
  - Sector 01 is the stand at the centre of the long side nearest the overview camera; sectors run clockwise seen from above.
  - Named screen meshes: `SCREEN_Scoreboard_Main`, `SCREEN_LED_Boards`, `SCREEN_LED_Ribbon`.
  - Crowd and seats are not baked into the GLB: they ship as a small instance-data file (`venue_<sport>_instances.bin`) plus source meshes, rebuilt as `InstancedMesh` in code. Each fan carries a sector id so beats can fade, light or sway whole sectors.
  - A small per-venue config (JSON) holds a size scale for camera offsets and the light-rig values.
- **Switching flow:** choose sport, lights fade to dark, old venue is disposed, new venue loads, lights power on, camera restarts the current beat. Only the chosen sport downloads; the others preload on hover of the switcher. The choice is remembered in `localStorage` and can be set with `?sport=`.

## 8. Look: realistic night arena
- **Tone mapping:** ACESFilmic, exposure 0.9 (review in the polish phase; AgX is the fallback).
- **Environment lighting:** an equirectangular panorama rendered from centre ice in the Night scene (`env_hockey_centerice_*.hdr`), converted with PMREMGenerator. RoomEnvironment is only the Phase 2 placeholder.
- **Lighting:** baked night irradiance (vertex colours, see `assets.md`) on the static structure, emissive LED boards, scoreboard and stair lights, plus at most 4 real spotlights on the ice. No real-time shadows.
- **Post-processing:** subtle bloom on the high tier only. Off on the low tier.
- **Ice:** glossy physical material using the environment for reflections.
- **Never recolour the model.** The asset keeps the colours it was built with.

## 9. Style guide (website text and UI)
Source: `FanNgage-DESIGN-SYSTEM.md`, with these **overrides**:
- **Palette: blue, white and black only.** Ngage Blue `#007BFF`, near-black `#171819`, white `#FFFFFF` and `#FCFCFC`, neutral greys for borders and panels (`#F8F8F8`, `#E4E4E6`). **No pink, no red, no other colors in text or UI.**
- The pink accent (`#FFBCBC`) and the red colorway from the design system are **not used**.
- Hero: Ngage Blue field, white heavy uppercase display type, one outlined (stroke-only) white line.
- **Fonts (default, override any time):** headings and display Poppins; body and UI Mulish. Load only the weights used.
- **Spacing base:** 8px (4/8 rhythm, as in the design system).
- **Text contrast:** WCAG 2.2 AA. White on Ngage Blue only for large bold text (24px+, or 18.66px+ bold). Body copy is near-black on white or on overlay panels.
- Logo from the official asset only, correct variant per background, no distortion (design system section 4).
- UI over the 3D scene sits on solid or lightly translucent white or near-black panels, never directly on busy parts of the scene.

## 10. Performance budget and quality tiers

| Item | High tier (desktop) | Low tier (mobile / weak GPU) |
|------|--------------------|------------------------------|
| Target fps | 60 | 30+ |
| Pixel ratio cap | 2 | 1.5 |
| Scene triangles | 650k | 150k |
| Draw calls | < 100 | < 50 |
| Max texture size | 2048 | 1024 |
| Crowd | about 5,500 fans (near and far tiers) | near tier thinned, far tier as simple cards |
| Post-processing | subtle bloom | off |
| Total download (first load) | < 6 MB, venue shell first, crowd second | same files |

- **Tier detection:** low tier if screen width is under 768, or `navigator.hardwareConcurrency` is 4 or less, or average fps in the first 2 seconds is under 40.
- **Texel density:** set during Blender prep and recorded in `assets.md`.
- Per-asset limits live in `docs/assets.md`.

## 11. SEO, analytics and forms
- All copy is real HTML text (headings in order, one H1), so search engines and screen readers read it. The 3D is a layer on top.
- Keep the page title and meta description ("FanNgage - Engage Your Fanbase") unless rewritten during copy work.
- Track: Book a Demo clicks, Schedule a Call clicks, form submissions, sport switches. Analytics tool: decide before the launch phase.
- **Contact form:** reuse the existing backend; confirm fields and endpoint when the form is built.

## 12. Accessibility
- WCAG 2.2 AA contrast, full keyboard navigation (including the sport switcher).
- HTML text equivalent for anything shown only in 3D.
- `prefers-reduced-motion` support, no-WebGL fallback (the full content still reads as a normal page).

## 13. Hosting
- **Target:** decide before the launch phase.
- Serve `.glb`, `.bin`, `.wasm` and decoder files with compression and long cache headers.

## 14. Open items (not blocking)
1. Confirm rugby replaces American football.
2. Analytics tool and hosting target (needed before launch).
3. Optional: branding the LED ad boards for FanNgage (the model is unchanged for now).
4. Skaters are now in scope (stylised, 10 on the ice); goalies and extra player types are optional later.
