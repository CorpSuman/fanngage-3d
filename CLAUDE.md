# FanNgage scroll site ("One Season")

Single scroll flow website for fanngage.com. Vanilla three.js + Vite + GSAP ScrollTrigger + Lenis. Inspired by
pcmp.jp (cursor trail, springy hero object, huge condensed type, whitespace) and d-a-d.gr (one spine that carries the
story, light-to-night arc, chapter openers, framed cards, pinned step chapters). The old 3D stadium site is kept on
the git branch `stadium-3d`.

## Commands
- `npm run dev`          dev server (`npm run dev -- --host` to test on a phone)
- `npm run build`        production build
- `npm run preview`      preview the build
- `npm run build:share`  single self-contained file: `share/fanngage-preview.html`

## Structure
- `src/content/content.js`  ALL copy and the chapter list (the information architecture). Change text here only.
- `src/ui/page.js`          builds the page HTML from content; `src/ui/cursor.js` pointer state and the label pill
- `src/ui/targetCursor.js`  target brackets (after React Bits TargetCursor, fine pointers only, system cursor kept): corner brackets that snap
  around anything in `TARGETS` (links, buttons, form fields, `.ccard`, `.stop`); add new interactive cards to that selector
- Landed in the Challenges (desktop), nothing hovered, the stadium is the dim, soft frames; while a challenge is hovered it is the
  live 3D Solutions stadium (stadium.js at the Blender end camera, `landState.live` eases in over `LIVE_T`; hero.js lets it show through the frames' own silhouette and oval
  fade, `uLive`/`cov`), in the Solutions' navy duotone (the frames take that look first, `uLook` from `LOOK0` of the travel,
  `LOOK_K`/`LOOK_G`), so the hand-over to Solutions has no change of colour or model: it only dives. Reduced motion keeps the frames
- `src/ui/chalScenes.js`  the Challenges told by the landed stadium (desktop >= 901px with WebGL; phones and no-WebGL keep the SVG
  infographics): hovering/focusing a challenge eases in its scene (fade out 0.22 s, in 0.5 s, loops while hovered) and a caption on the
  darkened pitch (`CHALLENGES.items[i].scene` in content.js; white on near-black). Half in the stadium's shaders (stadium.js composite on the live model, and hero.js's frames for the hand-in; `uChal`: index, strength,
  time, param; `chalLook()` in the stadium's own frame from the end frame s_39: stadium 700 x 869 px, pitch 0.451 x 0.54, roof inner
  edge 0.714 x 0.748): greys/dims the stands, darkens the pitch, colours its quarters (Scattered,
  stadium.js), hazes it (Data). Half on a 2D canvas centred on the figure (pointer parallax and the landing offset
  from hero.js through `chalState`): post cards, broadcast rings, fans drifting to TV/gaming/music/streaming badges on the corners of the stadium's roof, the week strip
  (`DAYS`/`MATCH`/`DAY_T`), revenue bars, a dotted globe on the pitch whose fans' lines stop short of the club, app badges, a radar. Reduced motion: a still moment (`STILL`)
- `src/ui/glass.js`        glass cards (after React Bits GlassSurface): every card in `GLASS_CARDS` (`.spanel__icon`,
  `.stop`, `.tiers__card`, the Revenue 01 price card) gets its own SVG displacement filter as a backdrop-filter in Chromium, a frosted blur elsewhere; add new cards there
- `src/scroll/smooth.js`    Lenis on the GSAP ticker, in-page links
- `src/scroll/snap.js`      paged scrolling (desktop, fine pointer, not reduced motion): each wheel/trackpad gesture or PageDown/Space/arrow key glides (Lenis `scrollTo`, cubic ease-in-out, 1.2 to 2.2 s; between two Why FanNgage tunnel steps slower and softer: `TUNNEL_S` 2.6 s on a sine ease, and the tunnel camera follows more loosely (`EASE_T` in roadmap.js); the hero's stadium transition `HERO_S` ~6 s with its own ease `heroEase`: gentle start, long soft landing as the stadium settles in as the Challenges' base) to the next scene and stops; no resting in between. Stops: the hero, then the Challenges landed (`.depth` end: one scroll carries the whole stadium transition, no mid stop), each Solutions step, the Platform and Key Features, the Revenue opener (the heading), the root names (the drive starts on the scroll past the heading, desktop: `top 5%`), and each `.rstack__anchor` (the first is Ticket Booking System), Why FanNgage (opening, then each step of the tunnel: `roadStops()` in roadmap.js), About, Contact (a stop per screenful of a tall section; or, if it has `data-snap="group"` elements, its top and then a stop that centres each group under the header). Wheel events are captured and stopped so Lenis does not also scroll; a gesture needs `QUIET` ms of no wheel events before it can start (a trackpad's tail never makes a second step); ignored while the loader (Lenis stopped) or a locked drive runs. Dev: `window.__snap.stops()`. Touch and narrow screens keep the normal scroll; in-page links use the same ease
- `src/gl/motionBlur.js`   motion blur for the hero's stadium transition (hero -> Challenges and back): an SVG blur on the `#gl` canvas (mostly vertical, a little sideways, up to 6 x 1.5 px, soft) following the speed of `heroState.travel`, smoothed; no filter at rest (no cost); not with reduced motion
- `src/scroll/chapters.js`  reveals, active chapter, challenge cards, solutions track (15deg rise), platform picker, loader
- `src/scroll/depth.js`     hero -> challenges depth move: the text lifts, `heroState.travel` 0..1 drives the stadium travel in hero.js
- `src/ui/animatedContent.js`  the scroll-in effect after React Bits' AnimatedContent, ported to plain JS (no React; the site is vanilla, so the `shadcn add` component was not installed): an element starts offset (`distance`, `direction`, `reverse`), scaled and faded and eases into place once when it scrolls in (`threshold`, `delay`, `ease` power3.out; `blur` px sharpens as it arrives; `stagger` s: the children animate in turn). `animatedContent(el, opts)` from code, or mark any element `data-animate` (+ `data-animate-distance|direction|reverse|duration|ease|delay|threshold|scale|initial-opacity|blur|stagger`). Used for the `data-reveal="fade"` and `"row"` blocks (chapters.js), the contact form and the offices (blurred, each column in turn); the heading line reveals and the stroke keep their own. Reduced motion: none
- `src/ui/theme.js`         dark (default, full black) / light toggle; `src/ui/infographics.js` SVG artwork
- `src/gl/filmLoader.js`    the opening (WebGL): the Higgsfield Seedance clip `public/loader/film.mp4` (1280x720, with sound) drawn full
  screen through a shader (light unsharp mask; the white rugby ball painted tan leather live, 2.22-3.45 s); at 5.9 s a real 3D puck
  (face `puck-face.jpg` cut from the film) is tossed like a coin over `plate.jpg` (the film's backdrop, puck painted out); edge-on at
  6.4 s the real 3D N (`src/gl/logo3d.js`) swings out and settles where the film's N stood, then slides into the full wordmark as the
  letters ease out; holds with the scroll cue, then the ink wash (`src/ui/inkWash.js`) reveals the page. Film rect = cover, max 180vw
  wide on portrait (feathered). Sound if autoplay allows, else muted with a "Sound on" toggle; click/key/scroll skips to the logo.
  Film-space constants (TOSS0, PUCK, NREST...) at its top. Dev: `window.__filmAt = 6.6` freezes, `window.__filmGhost = true` shows the
  film under the 3D, `localStorage.loaderFallback = 1` plays the 3D fallback. Assets come from the scratchpad editor (not in the repo)
- `src/ui/videoLoader.js`   no-WebGL opening: the pre-edited film `public/loader/loader.mp4` full screen, holds on the N, ink wash;
  else the DOM loader. The opening is OFF for now (`LOADER_ON = false` in chapters.js: the page opens on the hero; `?loader=...` still
  plays it); turn it on for the final site. Order in `playLoader` (chapters.js): `LOADER_STYLE` ('particles' now; `?loader=particles` / `wire` /
  `film` overrides) picks the particle or wireframe logo loader, or the film loader (> 3D logo loader if the film fails) >
  (no WebGL) video loader > DOM loader. The film version is also saved as `share/fanngage-preview-film-loader.html`
- `src/gl/particleBall.js`  the 'particles' style ball: Ngage Blue dots (a shell + each sport's seams from `SEAM_LINES` in wireBall.js),
  morphed on the GPU with the same springs; each sport change bursts and swirls them out and back (`burst` in logoLoader), and
  they blow away as the N takes over (`BLOW`)
- `src/gl/wireBall.js`      the 'wire' style ball: an Ngage Blue lat/long grid plus each sport's seams (thick LineSegments2), morphed
  with the same elastic springs as the solid ball; the far side is dimmed by facing (no depth test)
- `src/gl/logoLoader.js` fallback opening (kept calm): blue sports ball turns and warps (elastic springs that overshoot and wobble) football > baseball > rugby > basketball > puck; the
  puck stands up and is tossed like a coin (hop, 1.25 turns); edge-on, the solid 3D N (one mesh) takes over and swings out on a spring, then it slides into
  the wordmark as the letters ease out; the logo floats with a scroll cue until scroll/swipe/click/key, then a 2D ink wash
  reveals the live page. Owns the canvas via `stage.exclusive` while it plays. Dev: `localStorage.loaderSpeed = 0.1` for slow motion, `window.__loaderAt = 2.4` freezes it at a time
- `src/gl/stage.js`         the one renderer, ortho camera in CSS px, one frame function
- `src/gl/hero.js`          hero picture: 5 real depth layers (city, stadium, roof, fans in their haze, flag) moved by depth with the
  pointer (parallax) and zoomed by depth on scroll, ink-wash reveal; `fluid.js` cursor ink. The city is `far-clean.webp`: a Higgsfield
  GPT Image 2.6 (high, 4K) re-render of the old background with the 3D stadium composited in, the ground redesigned as its precinct
  (plaza, roads, roundabouts, car park), scaled to 2560 x 1256; the 3D stadium layer sits over the one painted in it. The
  stadium is `stadium.webp` (rect 1126,0,1229,628): the Solutions stadium GLB rendered in background Blender (Cycles, camera matched to the
  picture: lens 50, el 30, az 76, dist 17.6, shift -0.17/-0.13, so it sits inside the plate's lit ring road; floodlights, lit window
  band, blue crowd, a roof canopy with a light strip on its inner edge, no apron now: the plate has its own lit plaza; a lit glass concourse at its foot, warm plaza uplights,
  window brightness varied per pane; no gate, N or shadow catcher (tried, removed: the catcher left a dark rectangle)),
  graded (light grain to match the plate) into the
  art's hazy blue (soft, haze by height, bloom); its floodlights breathe slightly in the shader. The clouds drift slowly left to right
  (`farLayer()`: a two-phase flow map + mist wisps, only where `far-clouds.webp` (a 640 px cloud mask made from the picture:
  smooth, unlit, blue-grey, low in the frame) is white, so the city and roads never move; `CLOUD_T`/`CLOUD_SLIDE`/`CLOUD_MIST`; still with reduced motion).
  `far.webp` is kept, unused. The scroll into the Challenges (`travel()` + `seqLayer()`): first a fly-in (`FLY_T` of the move, `uFly`): nothing fades,
  the picture zooms in about the stadium, nearer layers faster, so the roof, fans and flag rush past out of frame (parallax) and
  the stadium comes up `FLY` times larger (frames and ground use the stadium layer's zoom power `ST_K`). On the first zoom the city darkens to `CITY_DIM` (0.2, `uCityDim`, by `CITY_DIM_E`) so only the fans and the stadium stay lit. Then the background goes (roof, fans and flag fade, the city
  only fades, from the second half of the fly-in, its edges melting; no blur (`uBlur` kept at 0: a sharp stadium on a blurred
  city looked fake)) by `ROT0`; only then does the stadium turn; the picture scales about the stadium's axis point `ZC` (the render's lens shift)
  and carries it on a curve to land in the middle between the card columns (live DOM rect of the infographic, so it scrolls away
  with the stage; seen from the top, sized and centred so the infographic box (the middle grid column, `min(22vw, 33vh)`) is
  its pitch: `PITCH_W` of the stadium's width, `ROOF_W` of the render's, `ST_ASPECT`; dimmed to `ST_DIM`; it fades out all round in an oval from `EDGE_FADE` of its half-size outwards, so it can be large
  and run off the screen,
  over a faint navy pool of light (`POOL`), `uFoot`); landed, it stands on a grid floor drawn in hero.js through the stadium's
  own end camera (`groundHit()`, `CAM_END`: StadiumCam frame 40, so the lines match the stadium; `GROUND_Z`, `GRID_CELL`, `GRID_FAR` (distance fade), GridScan's
  line colour/opacity, blue glow round the pointer); gridScan.js steps back as it comes (`groundState`). The stadium is
  dimmed in colour only. In the hero the 3D stadium thins towards its foot (`HERO_LOW`) so it
  settles into the stadium painted in the plate; its base comes to full opacity exactly as the city fades (`1 - uCity`), and from the fly-in on the city moves at the stadium's
  depth (`farD()`), so the painted stadium stays under the 3D one and the realism holds until the fade. No caption under the infographic. Desktop (WebGL): no infographics at all; hovering/focusing a
  challenge plays its scene in the landed stadium (`src/ui/chalScenes.js`). The challenge titles: left column flush left, right column flush right. The Challenges layer (heading and all) only comes in as the turn to the top view ends (depth.js, at 0.78 of the timeline), so the
  transition itself is the turn. The cards wait for the landing, then come in one by one in `REVEAL` s
  (depth.js), and hide again if you scroll back before it. The stadium itself plays a camera move rendered in Blender:
  `public/hero/seq/s_00..39.webp` (1600 x 1000, the middle of a 2812 x 1380 frame, `SEQ_K`), from the hero's own view, turning
  and rising to a drone shot straight down, the pitch upright (dist 17.6 > 9, az 76 > 0, el 30 > 89.5, eased; lens scaled with distance
  (x 0.78 by the end) so the stadium keeps about its size and the page does the zoom; scratchpad `cam_top.py`); two neighbouring frames cross-fade, the still layer hands over in the first 6 %. The scene lives in the user's
  `Blender Works/FanNgage_Scene.blend` (collection `FanNgage_Stadium`, camera `StadiumCam` keyframed 1..40, aim `StadiumAim`;
  built by scratchpad scripts, never saved by us); frames are rendered from a saved copy in background Cycles and graded like
  stadium.webp. Phones keep the plain fade
- `src/gl/gridScan.js`      behind the Challenges (after React Bits GridScan, no scan pulse/pings/sparks): a faint grid room whose eye
  follows the pointer (depth parallax), lines warm to blue where the pointer looks; shown with `.challenges-layer`'s opacity
  (`S.opacity` 0.22 dark, `S.lightOpacity` 0.16 light)
- `src/ui/dashboard.js`    the platform chapter's one stylised Back Office screen (no screen picker now; the admin-*.jpg screens are kept,
  unused): a tilted panel with cards floating in front of it in CSS 3D (`dashboard()` in page.js, styles `.dash*` in site.css,
  sized in em from the figure's width), styled after the Back Office Figma ("Fan Engagement Back Office", zP2T2h6Yk1Ascl2eWMvf4Y:
  blue rail with the N, grouped side menu, search, table rows with status chips, the blue button; the file has no chart
  components, so the charts follow the reference in the same style). Sample numbers in `PLATFORM.dash` (content.js). The
  pointer turns it a little (`TILT`, eased) so the floating cards slide against the panel; it drifts up as it scrolls (`RISE`).
  A blurred blue glow behind it (`.dash__glow`) and two very blurred, faint admin screens far behind on each side
  (`PLATFORM.dash.ghosts`, admin-*.jpg, mirrored, turned inward; outside the tilt, they move faster than the panel on scroll
  and against the pointer: `GHOST`). Hovering it brings it to life: the screen
  loops through `PLATFORM.dash.views` (overview, news articles, standings; `VIEW_S` each; title, side-menu item follow), the
  percentages count up from zero and keep climbing a little (`CLIMB`), the donut fills with its number, the loyalty tiers'
  numbers tick up, the activity bars breathe; leaving resets it. Reduced motion: the resting tilt (`BASE`), no hover
  animation. One role="img" with a text alternative
- `src/ui/heroVideo.js`     hero Book a Demo hover: picture fades out, `public/hero/hero-video.mp4` loops in
- `src/gl/phoneWall.js`     Key Features 3D phone wall (offscreen, composited with feathered edges)
- `src/scroll/revenue.js`   Revenue: the root map (a blue dot under the word "REVENUE" of "DRIVING REVENUE" (kept on one line:
  `opener(..., { split: true })`; towards its end so the drop clears the lines below); the line drops straight down past the
  heading and the page follows it (Lenis scrollTo, locked, DRIVE s) to the names, where it splits into 8 strings like roots,
  each ending in its name's circle; desktop names in 2 tiers (odd/even, `--c` column) so each stays on one line; built from DOM
  positions; a column with the roots down the left on phones <= 700px; each name links to `#revenue-N`), then the stack: 8 scenes (heading + subheading for now) in one sticky stage (`.rstack`, n x 100vh; anchors mark
  each scene). Scrolling zooms the current scene out (OUT_SCALE, blur) and fades it while the next comes in from in front
  (IN_SCALE), later scenes above (z-index); each step holds before it glides. Reduced motion: a plain column (`.is-flat`)
- `src/gl/ticketStadium.js` Revenue 01 "Ticket Booking System": the ice hockey arena `public/revenue/hockey-arena.glb` (~480 KB, 16.9k faces, no normals: flat shaded), exported in background Blender by `scripts/blender/hockey_arena_export.py` from the user's `Blender Works/Ice_hockey_stadium.blend` (never saved by us; its textures folder is missing, hence the magenta there: the export drops all its materials, lights, crowd/seat instancers, railings and stair lights). Its two stepped bowls (+ aisle steps) are split by face centre into the price sections: beyond the rink's sides = north (Blender +Y) / south, beyond its ends = east (+X) / west, split diagonally from the rink corners; `seat_vip_boxes` = the lower north rows at centre ice (|x| < 11). Other meshes: `bowl_structure`, `concourse`, `led_ribbon`, `accent_blue`, `glass`, `rink_boards`, `rink_goals`, `rink_ice` (UV 0..1 over 60 x 30 m). The ice markings are drawn on a canvas (`rinkTexture()`: IIHF lines, circles, spots, creases; blue lines Ngage Blue, the red ones light grey, the FanNgage mark at centre ice). The old `stadium-tiers.glb` is kept, unused. Drawn into the full-width `[data-gl="tiers"]`, edges faded by an oval vignette,
  faded with its scene's opacity. The camera sits high in the bowl and drifts round it (portrait hosts: from an end stand, wider fov).
  Meshes named `seat_*` are pickable; the sections rest in the usual grey-blue; each price band has its own colour (`color` in `REVENUE.items[0].tiers.items`: VIP amber, lower north/south cyan, lower east/west blue, upper north/south violet, upper east/west teal) shown only on hover: the hovered one lifts and glows in it, the others dim. `src/ui/tickets.js` shows the name + price as a glass card (frosted, lit in the section's colour `--tc`: it floats, tilts against the pointer with its text at different depths, and its edges refract what is behind it: liquid glass) (follows
  the pointer; on a button pick it sits on the section). The section buttons are visually hidden (keyboard/screen readers; focus =
  pick). Sections and (sample) prices: `REVENUE.items[0].tiers` in content.js. No WebGL: the buttons shown as a list
- `src/gl/feedPhone.js`    Revenue 02 "Personalised Club Feed": a 3D iPhone on its side, built from rounded shapes (Ngage Blue metal frame,
  black glass, Dynamic Island cut in the screen shader), RoomEnvironment reflections, a #007BFF glow behind. Its screen plays
  the clips `public/revenue/feed/feed-{1,2,3}.mp4` (1280x720, 6 s, no sound; encoded from the 4K sources with Blender's
  ffmpeg, `blender.exe -b -P script.py`, since there is no ffmpeg here) from the page's hidden `<video>`s and swipes UP to the
  next on its own, a clip every 6 s; nothing is clickable (no dots under it). A
  feed action rail on the screen (heart, comment, share, save + counts; fixed, it does not swipe). Hovering the screen likes
  whatever clip is on (raycast on the screen mesh): tap ripples and the big 3D heart `public/revenue/feed/heart.webp`
  (no border) in the middle of the screen, a flow of red/white
  hearts, and the rail heart turns red until the next clip (`RED`, the one red in the site,
  asked for by the client). 2D canvases over the clip. Each visit starts the clip over. Videos play only while it shows. No
  WebGL: the clips in a CSS phone frame. Clips: `REVENUE.items[1].feed`. Dev: `window.__feedP = 0.45` freezes the swipe
  Now a pair: this landscape phone plays only the hero's clip (`public/hero/hero-video.mp4`, `REVENUE.items[1].feed.videos`, only its first 6 s, `feed.end`, like the hero's hover: it jumps back to the start there; feed-1..3.mp4 are kept in the folder, unused, so there is no swipe), and apart from it on the right (z-order above it, in case they meet) a bigger portrait phone (`.pfeed`, CSS 3D in `src/ui/feed.js` + styles at the end of site.css) in the admin panel's style: a 3D slab (14 stacked metal layers for its edge, side buttons, a glass sheen), tilted, turning with the pointer and drifting on scroll, a blurred blue glow behind both (`.feed__glow`); the clip is shown whole (`object-fit: contain`, not cropped) two iOS-style notifications pop down its screen in turn only while the pointer is on the phone (played once from the start each time, gone when it leaves; `feed.portrait.notes`, sample copy), and two white cards float round it (live viewers, engagement; `feed.portrait.live`/`stat`), playing `public/revenue/feed/portrait.mp4` (576 x 1024, 3.3 MB, no sound, encoded with Blender from the supplied 1080 x 1920 clip) only while the scene shows
- `src/gl/sponsorBoards.js` Revenue 03 "Sponsorships": the Solutions stadium (`loadStadiumModel()`, its own board material) seen
  from the grass at eye height (`EYE`), looking along the west touchline (`CAM`/`CAM_NARROW`, `LOOK_Z`, `LOOK_UP`): the LED
  boards stand at the pitch edge and run off into the distance. The sponsors' banners `public/revenue/sponsorship/board-*.jpg`
  (cropped in background Blender from the client's banner sheet; list in `REVENUE.items[2].sponsors`) joined into one canvas
  strip that scrolls along the boards on a loop (`SPEED` s per banner). The stadium's own crowd is removed; in its place the
  Loyalty fans (fan_1..fan_4 and the Spanish fan full body from a background copy of the Meshy .blend) only in the part
  of the west stand this view sees: `public/revenue/sponsorship/stand-fans.glb` (the five at three levels of detail,
  meshes `<lod>_<variant>`: `near` = full models (about 3.4-4k faces) with 1024 px textures for the lower tier within
  0.75 of the camera, `mid` 1700 faces / 512 px for the rest of the lower tier, `far` 900 faces / 256 px for the upper
  tier; human size: 1 unit is about 40 m, so 1.75 m = 0.044) + `stand-fans.bin`/`.json` (1120 fans: x, y, z, yaw,
  scale, variant, lod; lower tier on about every other seat with random gaps, upper tier (z > 0.14) thinned to 3 in 10),
  built in the open `rft ball.blend` (collections `SponsorFans_Source`, `SponsorFans_LOD3` (export), `SponsorFans_View`
  (the mid set the `CrowdSponsor` nodes show on `SM_Crowd_Sponsor`); `SM_Crowd` hidden; never saved by us) and instanced
  in `standFans()`. Each fan's clothes get their own hue (`aHue` per instance, `hueShift()` in the material: saturated,
  non-skin colours only, kept between orange and violet so no reds or pinks). Seats lighter (`SEATS`). Only the boards keep colour, desaturated (`SAT`;
  found by a mask pass: the board meshes on layer 1 drawn white at half size); everything else is the Solutions stadium's
  blue duotone at `AWAY` opacity; the whole scene at `OPACITY`, with long fades and an oval on every side. The pointer
  reveals the real colours (gaussian brush with a soft fade, trailing mask, `RADIUS`/`LINGER`/`RIM`). A gentle depth of
  field from the depth buffer (focus on the board ahead, `APERTURE`, half + quarter size blurred copies). Clicking a board
  sends green dollar signs up (`.spons__plus`, DOM; `PLUS`).
  Slight pointer turn (`PAR`). No WebGL: the banners as a plain row of images
- `src/gl/merchStore.js`   Revenue 04 "Merchandising": a row of two in 3D: on the left the sports merchandise display
  `public/revenue/merch/sports-display.glb` (~1 MB: the user's Meshy "Low Poly Sports Display", one fused mesh, ~10k faces, its own
  textures: colour 2048 px, normal and roughness/metal 1024 px, JPEG; its items are painted on, not separate); on its right the Meshy "Urban Runner" `urban-runner.glb` (~1.3 MB, ~28k faces; his head is painted black in the model itself). All
  exported from background copies of the .blends in Downloads (never saved by us). List and heights: `REVENUE.items[3].store`
  (`model`, `figures: [{ model, h }]`, h = share of the display's height). Each stands on y 0, spaced `GAP`; the camera frames the
  row from its bounding box (`FOV`, `FIT`, `EYE_H`), pointer parallax (`PAR`) or a slow sway. The athletes tilt a little toward
  the pointer (`TILT`, eased); no zoom or spin (asked for). A soft light on each face (`FACE`); a short top fade. Unlike the other revenue scenes it keeps its real colours (no blue duotone, no pointer reveal; `SAT` a touch richer), dimly lit with ambient lights (kept low and moody: a faint warm sky and key, a cool fill, Ngage Blue rim lights from behind, a soft warm spot over the display). Oval fades, `OPACITY`. The old store (`store.glb`)
  is kept in the folder, unused. No WebGL: the stage is hidden (`html.no-webgl`), the copy alone
  (The Ice Hockey Player, `hockey-player.glb`, was taken out of the row on request and is kept in the folder, unused; the runner is now 1.2 x the display's height; the stage sits up under the heading, `margin-top` on `.merch__stage`.)
  The runner's vest carries the FanNgage "N" mark (blue) over the white wordmark (`jerseyDecal()`: a canvas picture on a plane laid on his chest, found by raycasting from the front at chest height; `figures[].jersey` in content.js; `CHEST`/`DECAL_W`).
  Hovering an item on the display (shirts, boots, balls, helmet, caps, hoodie...: `store.items` in content.js, 14 of them, sample prices and garment details) shows a Ticketing-style glass card (`.tiers__pop.merch__pop`, refraction from glass.js) above it with the name, price and details, and a soft blue frame round the item (`.merch__hit`). The display is one mesh with its items painted on (its texture is a fragmented atlas, so UVs are no use): the pointer is raycast onto it and its spot on the display's front face (fx across, fy up, 0..1) is matched against each item's `box` [x0, y0, x1, y1] (measured with the dev helpers `window.__merchAt(x, y)` / `__merchGrid(true)`). The items are also a visually hidden list
- `src/gl/fantasyPitch.js` Revenue 05 "Digital Channels": the fantasy game in 3D, played on the Solutions stadium itself
  (`loadStadiumModel()`, `ST_SCALE`): its own pitch is the fantasy pitch (no separate slab), in the Solutions duotone
  (`BG_OPACITY`): the pitch lit in the middle, the stands round it faded (`EDGE`), an oval fade at the host's edges. Eleven extruded 3D jerseys (small and elegant: `PS`, the whole player group; the name tag keeps its sprite shape) in a 4-3-3 on it (`SPOTS`, stadium pitch x -3..3, z -4.38..4.38) with
  name tags (made-up names: `REVENUE.items[4].fantasy.players`) over blue light columns, dropping in one by one (`IN_T`/
  `DROP`/`STAGGER`). The jerseys follow the user's Kit Room jersey maker artifact: its shirt outline (`SHIRT_R`/`TORSO_R`, its
  1920 px space, mirrored about x 928), its kit spec ({ body, pat, sleeve, pattern, scale }, `KITS`: loud colours that stand out from the blue: red, pink,
  magenta, yellow, orange, cyan, neon greens, violet, asked for by the client; the revealed kit glows a little) and its
  patterns (`PAT`, a subset) painted like its renderKit (sleeves, body clipped to the torso + pattern, then shading; its
  template photo is not used). Blue duotone at rest; hovering shows the real kit (`uReal`), it hops and spins once with a
  ripple in its colour (`HOP`), floats (`LIFT`), the colour lingers (`LINGER`); a stats card (DOM `.fantasy__card`, sample numbers in `fantasy.stats`/`statLabels`) sits right above the hovered jersey, centred on it, joined to it by a short dotted line
  (SVG `.fantasy__line`). Hits on fixed boxes at each rest spot (no
  flicker). The pointer tilts stadium and players together (`PAR`). Reduced motion: no drop or hop. No WebGL: the copy alone
- `src/gl/loyaltyFan.js`   Revenue 06 "Loyalty Recognition": four cheering fans, full length, `public/revenue/loyalty/rally-fans.glb`
  (meshes `fan_1..fan_4`, each origin at its centre, baked in by the loader; exported in background `blender.exe -b` from the
  user's edited Meshy "Winter Rally Cheers" .blend (separate fan objects, fan_4's flag blue with the white N, heads subdivided
  and re-unwrapped into the `fans_atlas` texture on `UVMap_new`; the export keeps only that UV map and scales the atlas to 2048
  JPEG; the .blend is never saved by us)) as a fine 1-bit dither of Ngage Blue round dots (Bayer threshold on the lit models, `FLOOR` keeps
  dark clothes dotted, a slow shimmer, appears from the middle out); the pointer burns a trail through to the fans in their real
  colours (their own textures, lit), knitting back in Bayer order with a light blue rim. Ported from React Bits DitherVeil
  (React + ogl, not installed): the trailing mask ping-pong at half res, `CELL` (3 px, 2.4 on hosts < 600 px)/`RADIUS`/
  `LINGER`/`RIM` at the top. Parallax: the scene turns around the front fan (pivot at his depth, so he barely moves and the
  four and the stadium swing gently behind him), `PAR_YAW`/`PAR_PITCH`/`PAR_EASE`/`PAR_DRIFT`; framed from the rest pose.
  The camera looks on from `CAM_H` fan heights up (about head height, so the stand rises behind them; `CAM_H_NARROW` higher),
  level, lens-shifted down onto them (framed from their projected box corners by bisection on the distance). The four stand
  back, two each side, near and far, the middle open (`SPOTS` / `SPOTS_NARROW`: x, z in fan heights, yaw). In front, in
  the middle (`BUST_Z`, `BUST_Z_NARROW`): `public/revenue/loyalty/fan-bust.glb`, the Meshy "Spanish Football Fan" head to
  chest (cut at z 0.15 and decimated to 60k faces in background Blender, full-body coordinates kept: `BUST_FEET`/`BUST_TALL`
  place it as tall as a person, `BUST_H`); its materials fade out over the bottom `BUST_FADE` (alpha by height), so its dots
  thin out; the pointer reveals it in its real texture like the four, and while the bust is hovered (raycast) its dots clear from the pointer outwards over the whole of it, in Bayer order (`BUST_IN` 1.6 s, back in `BUST_OUT`, `BUST_REACH`; a white mask pass of the bust and crown, `bustRT`, `uBust`, `uFrom`; dev: `window.__loyal()`), and a gold crown sits on his head (`makeCrown()`: a five-point band, balls, blue stones; `CROWN`, `GOLD`), in the fans' scene so it comes in as dots and turns gold as the reveal reaches it; its dots fade on leave). They stand on the pitch of the Solutions stadium (`loadStadiumModel()` from stadium.js, shared:
  scaled `ST_SCALE`, spot `ST_SPOT`, its long stand behind): drawn in its own scene with the same camera (turned with the
  fans), soft contact shadows at their feet, at half size, lightly gaussian-blurred (`BG_BLUR`, `BG_PASSES`: a soft depth of field), tinted navy >
  blue like behind Solutions but darker, faded at the edges, `BG_OPACITY` under the dots. No WebGL: the copy alone
- `src/scroll/roadmap.js`   Why FanNgage as a stadium tunnel: a tall `.tunnel` (one screenful per step) pins a sticky stage. The tunnel is `src/gl/tunnelScan.js`: the low-poly Blender model `public/why/tunnel/tunnel.glb` (~1.2k triangles, 25 KB; round-topped arch; the portal cap and ribs are not drawn; the model is drawn `TILES` times end to end so there is no end door: the lines run on until they meet, into a soft blurred light at the vanishing point (`.tunnel__glow`: a masked backdrop blur + light); shaded as a dark navy shape with only a few low-opacity perspective lines down it (floor edges, arch springs, crown; no arch outlines, removed on request) and faint lines across the floor every `RUNG` m (a path), all fixed-width hairlines so they never break up; built by a background `blender -b` script, never saved by us) drawn live on its own canvas in the look of React Bits' GridScan (near-black, `SCAN` #7dd3fc pulse driven by the scroll's speed (while the page moves a faint ring with a wide blue glow and a smeared tail runs down the tunnel, one ring per step scrolled; it fades when the scroll stops; nothing at rest), depth fade, floor reflection, pointer turn). The camera walks down it with scroll progress (`Z0`..`Z1`), so it zooms toward you slower than the content (parallax). Each reason comes out of the far end (scale `1/(1+FAR*d)`, blur, fade about the stage centre), holds (`HOLD`), then passes overhead (`PASS`); the camera position `p` is eased (`EASE_T`). Text one side, the glass display from `src/ui/tunnelArt.js` (`.hud*`, looping SVGs, no invented figures; Flexible Plans is three plan cards in CSS 3D instead, after the client's Freepik "Pricing Table" set (Downloads/pricing-table-set.zip: coloured header with streaks, flat white icon, white rule, name; light glass body with coloured dots and a pill button; the middle card taller): Monthly (orange, calendar), One Time (blue, coin), Custom (teal, sliders), colours asked for, no prices (`.pcard*`), shining once in turn when the step comes into focus, and on hover lifting, shining and turning round once (no loop); Sports Expertise is one isometric pitch that morphs from sport to sport instead (football > rugby > ice hockey > basketball, `T` s each; `src/ui/sportPitch.js`, JS-driven while the step shows): the layered slab (after the client's Freepik sports composition) changes size, corner rounding and surface colour; the markings draw back and the next ones draw in; goals / posts / hoops sink and rise; the players (client's Freepik EPS sets, `src/ui/sportFigures.js` generated by `scripts/eps/`: headsets, VR controllers, floor tiles removed, blue duotone; rugby and football get the ball drawn in) all at one size (`FIG_S`), placed so none overlaps another or a goal (dev: `window.__hxCheck()`), simply appear and go (no movement, asked for); the sport name top right. Revenue Driven (heading "Revenue" blue, "Driven" white) is a solid isometric growth desk instead, redrawn in the site's blues after the client's Freepik "Investment portfolio isometric landing page" (Downloads/investment-portfolio-isometric-landing-page-banner.zip; its EPS holds the picture only as a flattened raster, so it is redrawn from the JPG): a briefcase, a bar chart whose bars grow in turn (SMIL on the faces' points, `growBox()`, `RV` s), a card bobbing behind them, a clipboard whose donuts fill, a calculator with blinking keys, a magnifier swaying beside a rising zigzag arrow (extruded, it draws itself up and its head pops on), currency signs drifting up (`revenue()`, `.hrv*`). Ongoing Support is a solid isometric support hub instead, after the client's Freepik "Customer support isometric landing page" (Downloads/customer-support-isometric-landing-page.zip; its purple/magenta recoloured to the site's blues): a 3D gear turning in its own plane (SMIL) on a glowing node floor, four support desks with laptops and bobbing chat bubbles (question, headset, typing, resolved), pulses running to the gear (`support()`, `iso()`/`box()` helpers, `.hsp*`, `.hud__svg--solid`); the Multi-sport one is a glossy 3D icon, `src/gl/sportIcon.js` (own small WebGL canvas `.hm__3d`), that morphs its shape football > rugby > ice hockey puck > basketball (orange, asked for) > baseball: one sphere mesh with the rugby ball (an ellipsoid) and the puck (a rounded cylinder) as extra shapes blended in the shader, each surface procedural (panels, seams, stitches) and crossfaded, a squash and half a spin on each change, the list beside it following; drawn only while its step shows. The particle version `src/ui/sportParticles.js` is kept, unused) the other, swapping every step (`.tstep--flip`; on desktop the right-hand graphics are placed by `gaps()` in roadmap.js the same distance from the end of their words as the flipped steps' graphic is from theirs, so every step has the same gap, and the text moved in so text + gap + graphic sit centred); after the last reason the far light opens up round the camera and floods the screen (the escape, `--esc` set by roadmap.js), then the stage fades to black (`.tunnel__exit`); no logo/button end screen now: out of that dark the About globe (`.about__globe`) zooms out: from `GLOBE_S` times its size, dim and blurred, it shrinks to its own size while staying in the middle of the screen during the scroll to About's first stop (snap.js glides that one slower, 3 s); once there (desktop) it glides slowly right into its place in the About grid (time-based, `SLIDE` s) and About's text fades in part way through (`.about.is-arriving` / `.is-in`); scrolling back up sends it back to the middle. Phones keep the scroll-driven glide. A transform only, `.is-zoom` lifts it over the pinned stage; the tunnel has total = steps + 1 screenfuls and `roadStops()` gives only the steps (the next stop is About). The stage is always dark. `roadStops()` gives the steps' resting scroll positions for snap.js. Phones: text over display. Reduced motion: `.is-flat` plain list. `roadArt.js` (old isometric art) is kept, unused
- `src/ui/cobeGlobe.js`     About globe (cobe, drag to rotate; its own canvas, updated from the GSAP ticker). Touching it sends slow
  blue connection arcs from the touched spot (inverse of cobe's projection); a second transparent cobe draws them blurred as the glow
- `src/ui/reachGlobe.js`   Revenue 07 "Global Reach": a cobe globe (the library behind the React globe widgets; already installed) seen from space: only its top 25% shows (`CAP`/`SPAN`/`TOP`; the host's height is set from the globe: a canvas sized to the whole disk, centred on it and clipped by `.reach__stage`; cobe's own `offset` was not reliable), a glowing rim, fading out below (CSS mask), the heading above it. Plain globe: no markers, no connection lines (removed on request); grey dots; hovering turns the dots round the pointer Ngage Blue and the blue slowly spreads (`SPREAD`) until every dot is blue, leaving resets to grey (the rim glow is a faint blue all round and bright blue where the cursor's circle reaches it; a second blue cobe canvas over the grey one, masked to a growing circle at the pointer, made on the first hover, updated only while it shows). It turns slowly and can be dragged to rotate (momentum). Reduced motion: still
- `src/ui/fanGalaxy.js`      Revenue 08 "Data Insights": the fan galaxy, drawn with the rendering pipeline of React Bits' GhostFibers (MIT + Commons Clause), ported to plain JS: its WebGL2 shaders (instanced depth-of-field dots, dust, ribbons of fibers, five-level bloom, vignette and grain) are kept as they are in the first part of the file; no React, the component was not installed (own canvas, own context). The code under "The galaxy" drives them: a dot per fan (4200, 2000 on phones) in clusters, one per segment (`REVENUE.items[7].insights`: Superfans, Regulars, Casual, Lapsed, New; sample numbers; `CLUSTERS`), grey at rest, in a slowly turning constellation among dust and two faint ribbons (`RIBBONS`, `DUST`). Hovering a cluster pulls the focus onto it (the component's "focus" hover: the rest softens into bokeh), turns its dots Ngage Blue spreading out from its heart (`SPREAD_S`), and opens a user-profile card in the Ticketing glass (`.tiers__pop`/`.tiers__card.galaxy__profile`, refraction from glass.js): an avatar whose ring fills to the segment's share of revenue, the persona line, the share of revenue counting up, three stats, an engagement chart that draws itself (smooth line, area, pulsing end dot) and the next step (`persona`, `stats`, `trend` per segment in content.js, sample numbers); leaving lets the focus go and the blue drains back. Hovering a cluster also gathers its dots toward its heart (`PULL`) and the turn eases to a stop (and starts again when it is left). The pointer also tilts the scene. Touch: a tap picks, it stays. No WebGL2: the segments as a plain list (also a visually hidden list for screen readers). Reduced motion: still, instant blue
- `src/scroll/finale.js`    page end: the big wordmark rising over a crowd wave of blue dots (2D canvas in perspective, a
  Mexican wave rolls across, the pointer sends ripples). No picture
- `public/hero/layers/`     the hero layers (2560 x 1256 picture space, rects in `hero.js`), cut from `art/hero/fan cover.psd`
  (keep source art out of `dist/`: builds empty it); `public/hero/hero-fans.jpg` is the flat fallback
- `public/contact/helper.png` the coach on the right of the contact form (desktop: the form's own right column, the fields two across on the left; opacity 0.4, faded top/bottom; on phones faintly behind the fields as before); hover makes him blink
  (CSS eyelids `.helper__lid` placed on the eyes in % of the picture)
- `src/gl/stadium.js`       behind Solutions: `public/stadium/` (from rft ball.blend: GLB + instanced crowd, see its README) (its pitchside LED boards carry the FanNgage wordmark, image `T_Banner_Board_FanNgage` written into the GLB);
  `loadStadiumModel()` is shared with loyaltyFan.js drawn offscreen,
  blue duotone, camera revolving with the solutions track (`solutionsState` from chapters.js); faint on a held step
  (0.1), brighter only mid-transition (0.4).
  It has the hero stadium's roof canopy (`roofCanopy()`: the superellipse ring + inner light strip built in Blender for the
  render), so the two are the same stadium. Hand-over from the Challenges (desktop, `landState` from hero.js), in shares of it:
  the landed stadium stays put while the stage scrolls away, slowly growing (`HAND_GROW`) and sinking (`HAND_DROP`), and turns
  into the Solutions look (hero.js `uDuo`, `DUO0`..`DUO1`, the same duotone at `HAND_OP`, brightness matched by `DUO_K`/`DUO_G`;
  its floor and pool go) while it already crossfades to this one (`SWAP0`..`HAND_FADE`, long and overlapping so the colour never jumps), which sits exactly at the Blender end camera (`LAND_POS`/`LAND_AIM`, its lens, its frame placed where
  the hero shows it); only after that (`DIVE0`) does the camera dive into the bowl to the Solutions camera, the projection,
  opacity (`HAND_OP` > faint) and oval vignette easing in
- `src/styles/site.css`     all styles
- `public/screens/`         Figma exports (admin = Back Office, app = Fan App); `public/brand/` logos
- `docs/NEW_SITE_CONCEPT.md` the concept, the reference analysis and the chapter table. Read before design work.

## Rules
- Palette: Ngage Blue `#007BFF`, black/near-black, white, neutral greys. Dark theme (black) is the default. No pink, no red
  (one exception, asked for: the liked heart in the Revenue 02 phone feed). One green, also asked for: the dollar signs
  rising from a clicked sponsor board (Revenue 03). And the hover-revealed jersey kits in Revenue 05 (red, pink and other loud colours, asked for). And the orange basketball of the Why FanNgage Multi-sport icon (asked for). And the Custom Branding palette (blue, green, yellow, orange, magenta; the N takes each in turn, asked for).
- Type: Archivo condensed (wdth 62, 800, uppercase) for display, Inter for text.
- All copy is real HTML; the WebGL layer is decoration only (`aria-hidden`). The page must work without WebGL.
- One renderer, one loop (GSAP ticker drives Lenis, ScrollTrigger and the frame). Pixel ratio capped at 2.
- The fan line is built from DOM positions (`data-line="..."` hosts), never hard-coded coordinates; it rebuilds on
  `ScrollTrigger.refresh()`. Call `ScrollTrigger.refresh()` after layout changes.
- `prefers-reduced-motion`: no loader, no Lenis, no cursor trail, static stand, the line drawn by scroll only.
- Keyboard access for everything interactive (step buttons, links, form). Text contrast: white on blue only for
  large bold text.
- Dev-only helpers behind `import.meta.env.DEV`. No new dependencies without asking. No deleting files without asking.
- Verify visual changes in the browser at 1440x900 and on a phone width; end each change with how to test it.
- Don't commit unless asked.
