# FanNgage scroll site: reference analysis and concept

Status: built (2026-12-07) on branch `fanngage-scroll`. Replaces the stadium-based 3D site. Only the colours, the content, the Figma
screens and the brand files carry over.

## 1. What the two references do

### pcmp.jp (Pony Canyon Music Publishing): cursor and whitespace
- **Cursor, layer 1 (whole site):** a WebGL fluid trail. A soft mint smoke follows the pointer behind all content
  and fades within a second. It is faint enough to sit under text and gives the white page life.
- **Cursor, layer 2 (hero):** a row of glossy glass capsules in WebGL. The capsules near the pointer lean and swing
  on springs, and the motion ripples outward to their neighbours. A small label pill ("Click for Sound") trails the
  pointer.
- **Intro:** a hairline splits the empty off-white page; the headline assembles in two halves on either side of it,
  then dissolves as you scroll.
- **Whitespace:** one idea per screen. Huge compressed uppercase headlines with one accent-coloured phrase, then a
  small grey paragraph pushed far to the right with a lot of empty space between. Images get their own centred band.
- **Lists:** numbered rows ("01 COPYRIGHT ADMINISTRATION") split by hairlines; the hovered row tints to the accent
  colour and its "+" fills. Partner logos sit on near-empty white cards.
- **Palette:** off-white, near-black type, one mint accent, one deep green for the immersive hero.
- **Tech:** Next.js, Lenis smooth scroll, one fixed full-screen WebGL2 canvas behind the DOM.

### d-a-d.gr (Digital Artisan Dude): presentation and storytelling
- **One story, one spine:** an ink-painted branch runs down the whole page. Projects branch off it, alternating left
  and right, so scrolling feels like following one path rather than reading sections.
- **Arc by time of day:** pale morning grey at the top, colour gathers in the middle (a pink wash at the profile),
  and it ends on a moonlit night lake where the contact form and footer sit.
- **Chapter openers:** each chapter ("Work") starts with a brush stroke drawn across the page, with the title above it
  and a short line of text to the right.
- **Framed cards:** each project sits in a card with crop-mark corner lines. Its mockup appears out of an ink blot
  and its title types in.
- **Process chapter:** the explanation stays pinned on the left with a three-step indicator
  (Meeting, Figma, WordPress); the services scroll past on the right.
- **Small living details:** birds land on the branch, petals drift through.
- **Intro:** an illustrated scene with a Skip button; the hero sets giant letterforms behind the illustration, and
  the services hang from the branch as paper tags.

## 2. What to take from each

| From pcmp.jp | From d-a-d.gr |
|---|---|
| Fluid cursor trail across the whole site | One continuous visual spine that carries the story |
| One hero object that reacts to the pointer on springs | A beginning-to-end arc (light to dark) |
| Huge condensed type, one accent phrase, small text far right | Chapter openers drawn across the page |
| Numbered hairline rows that tint on hover | Framed cards with crop marks for screenshots |
| A label pill that follows the cursor | A pinned left column with a step indicator |

Nothing is copied: no assets, illustrations, layouts or wording from either site.

## 3. Concept: "One Season"

The page follows one fan's season with their club, from first contact to lifelong loyalty. It is one single scroll
flow: no slides, no separate pages.

**Arc (like D.A.D.'s day to night):** white daylight (pre-season) → Ngage Blue (matchday) → deep night under
floodlights (the final: contact). Colours only from the brand: Ngage Blue `#007BFF`, near-black `#171819`, white,
neutral greys.

**The spine: "the fan line."** One continuous glowing blue line, drawn in three.js, runs down the whole page and
connects every chapter. It stands for the bond between a fan and their club, and it changes shape with the story:

| Chapter | What the line does |
|---|---|
| 0 Intro (loader) | A single point of light draws the FanNgage "n", then the line unspools down the page |
| 1 Hero | The line is a heartbeat across the screen; under it, a stand of fans reacts to the cursor |
| 2 Statement | The line runs quietly down the margin; big type and whitespace do the work |
| 3 Challenges (8) | The line frays into 8 thin strands that drift apart, each labelled with a challenge |
| 4 Solutions (6) | The strands braid back into one, through 6 knots, one per solution |
| 5 Platform | The line folds into a screen frame; the Back Office screens play inside it |
| 6 Key Features (8) | The frame becomes a phone; the Fan App screens change with each feature |
| 7 Revenue (8 streams) | The line splits into 8 streams that join into one rising curve |
| 8 Why FanNgage (7) | The line links 7 points into a constellation |
| 9 About | The line wraps a dotted globe (fans worldwide) |
| 10 Contact | The line ends in one point of light: the "n" mark, under a floodlit night sky |

**Cursor (like pcmp):**
- A soft Ngage Blue fluid trail behind all content, over the whole site.
- In the hero, a stand of fans as rows of glossy blue and white capsules: where the pointer passes, the fans rise and
  lean on springs, so moving the cursor starts a stadium wave.
- A small label pill follows the pointer where it helps ("Scroll", "Drag", "View screen").

**Type and whitespace (like pcmp):** huge condensed uppercase headlines with one Ngage Blue phrase, small grey body
text set far right, numbered hairline rows for the lists (challenges, solutions, features, revenue streams) that tint
blue on hover, one idea per screen. New type, not the current site's: a condensed display face for headlines and a
clean grotesk for text (both from Google Fonts).

**Presentation (like D.A.D.):** each chapter opens with the line sweeping across the page under its title;
screenshots sit in framed cards with crop-mark corners; the platform and features chapters pin their text on the left
with a step indicator while the screens change on the right; the page ends dark.

**Accessibility:** all copy is real HTML (the 3D is decoration with text equivalents); keyboard navigation;
`prefers-reduced-motion` turns off the cursor trail, the wave and the line's morphs (static frames instead); a
no-WebGL fallback shows the same content without the canvas.

## 4. Information architecture (single scroll)

Content comes from `src/content/content.js` (taken from fanngage.com and the brief):

0. Intro / loader: logo
1. Hero: "Ngage with fans. Boost your fanbase." + subline + Book a Demo
2. Statement: what FanNgage is (one sentence, big), supporting paragraph
3. Challenges: "Why fan engagement still remains a challenge", 8 items
4. Solutions: "FanNgage is redefining clubs and fans connections", 6 items with impact lines
5. Platform: "Your club app, ready in moments", Back Office screens, Schedule a Call
6. Key Features: 8 features, Fan App screens
7. Revenue: "Driving revenue via digital fan engagement", 8 streams
8. Why FanNgage: 7 reasons
9. About: mission and vision
10. Contact: form, India HQ and 4 regional contacts, footer

## 5. What carries over, what goes

**Keep:** `src/content/content.js` (all copy and the IA), `public/screens/` (Figma Fan App and Back Office exports),
`public/brand/` (logos), `docs/FanNgage-DESIGN-SYSTEM.md` (brand reference), `scripts/build-standalone.mjs` (shareable
single-file build), Vite, three.js and GSAP.

**Remove (3D stadium):** `src/scene`, `src/venues`, `src/objects`, `src/animation`, the stadium parts of `src/ui` and
`src/utils`, `public/models`, `public/draco`, `public/ads` (scoreboard clips), `blender/` and
`Ice_hockey_stadium.blend`, the model scripts (`optimize-models.mjs`, `verify-models.mjs`), the `@gltf-transform/cli`
dev dependency, and the stadium docs (`STORYBOARD.md`, `blender-guide.md`, `assets.md`, `docs/_backup_before_venue_plan`,
`docs/reference`). `CLAUDE.md`, `PLAN.md` and `PROJECT_BRIEF.md` are rewritten for the new site.
