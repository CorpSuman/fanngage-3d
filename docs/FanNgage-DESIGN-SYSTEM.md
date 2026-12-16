# FanNgage Design System

> Source: *FanNgage Brand Guidelines* (Figma, 29 slides, Blue and Red colorways).
> Purpose: give Claude Design (or any designer/agent) the rules, tokens and voice needed to produce on-brand work.

**How to read this file.** Every section is tagged:

- **[Brand rule]** is stated or shown directly in the guidelines. Treat as binding.
- **[Derived]** is not in the guidelines. It is a sensible extension so UI work is possible. Treat as a default that the brand owner can override.

---

## 1. Brand at a glance

| | |
|---|---|
| **Name** | FanNgage (written exactly like this: capital F, capital N, lowercase rest). The logo wordmark itself is set in uppercase italic. |
| **What it is** | A sports fan-engagement platform for clubs across multiple sports. Fans engage, influence, enjoy and celebrate their teams and athletes. |
| **Mission** | Revolutionise the sports fan experience for all clubs across multiple sports with exciting, immersive, interactive and personalised engagement that connects fans with their teams, athletes and communities, anytime, anywhere. |
| **Vision** | Become the world's leading fan engagement platform across sports, making every fan feel closer, more valued and more involved. |
| **Core values** | Innovation, connection, fan-first. |
| **Personality** | Energetic, bold, modern, minimalist, trustworthy. |
| **Contact (from deck)** | Corporate office: Street Number 25, GP Block, Sector V, Bidhannagar, Kolkata 700091. www.fanngage.com, info@fanngage.com |

**Visual summary:** clean white canvases, near-black text, one saturated signature blue, very heavy geometric display type, generous white space, and a soft pink accent used sparingly on blue.

---

## 2. Color

### 2.1 Core palette (Blue colorway, primary) [Brand rule]

| Token | Name | Hex | RGB | Role |
|---|---|---|---|---|
| `--fn-blue` | **Ngage Blue** (PrimaryBlue) | `#007BFF` | 0, 123, 255 | Signature brand color. Logo icon, headlines, key actions, large color fields. Pantone **2727 C** for print and physical applications. |
| `--fn-near-black` | NearBlack | `#171819` | 23, 24, 25 | All body text, wordmark on light backgrounds, dark surfaces. |
| `--fn-near-white` | NearWhite | `#FCFCFC` | 252, 252, 252 | Text/logo on blue and dark fields, soft off-white. |
| `--fn-bg-primary` | PrimaryBackground | `#FFFFFF` | 255, 255, 255 | Default page and slide background. |
| `--fn-bg-secondary` | SecondaryBackground | `#F8F8F8` | 248, 248, 248 | Panels, alternating sections, light grey logo backgrounds. |
| `--fn-accent-on-blue` | AccentForBlue | `#FFBCBC` | 255, 188, 188 | Soft pink accent. Used on blue fields only (cover: large display text, outlined type, small caption labels, vertical accent bar). |

**Why blue** [Brand rule]: blue conveys **trust, reliability, loyalty and connection**, the qualities that build lasting relationships between fans and sports organisations. Name it "Ngage Blue" in copy.

### 2.2 Red colorway (alternate theme) [Brand rule]

The file ships a parallel **Red** version of the guidelines. Use it only when the brief explicitly asks for the red colorway; **blue is the default**.

| Token | Name | Hex | RGB | Role |
|---|---|---|---|---|
| `--fn-red` | PrimaryRed | `#DC143C` | 220, 20, 60 | Replaces Ngage Blue everywhere (logo icon, headlines, fields). |
| `--fn-accent-on-red` | AccentForRed | `#BFFCDC` | 191, 252, 220 | Mint accent, used on red fields the way pink is used on blue. |

NearBlack, NearWhite and both backgrounds are unchanged. **Never mix** blue and red as co-primaries in one layout.

### 2.3 Usage rules

- **Ratio** [Derived, observed in deck]: roughly 80% white/near-white, 10-15% NearBlack text, 5-10% Ngage Blue on content pages. Full-bleed blue is reserved for covers, hero moments and end cards.
- **Text**: NearBlack on white or `#F8F8F8`. Ngage Blue for titles and emphasis. NearWhite on Ngage Blue or NearBlack.
- **Accent** (`#FFBCBC`): decorative or display-size only, on Ngage Blue. Do not use for body copy or on white.
- **No gradients, glows or tints of the brand colors in core UI** [Derived, none appear in the guidelines]. The only gradient in the file is the soft lavender studio backdrop behind product mockups.
- Reproduce logo colors "as consistently as possible". Never eyeball a blue. Use the hex values.

### 2.4 Contrast notes [Derived, calculated from the hex values]

| Pair | Ratio | Guidance |
|---|---|---|
| NearBlack on White | ~17:1 | Passes everywhere. |
| NearWhite on NearBlack | ~17:1 | Passes everywhere. |
| White on Ngage Blue | ~4.0:1 | Passes for **large text** (24px+ or 18.66px+ bold) and UI components. **Fails AA for small body text.** Keep text on blue large and bold. |
| Ngage Blue on White | ~4.0:1 | Same: headlines, links with underline, icons. Not for small body copy. |
| NearBlack on Ngage Blue | ~4.5:1 | Passes. Acceptable for small text on blue if white is too weak. |
| Pink `#FFBCBC` on Ngage Blue | ~2.5:1 | **Decorative/display only.** Never for essential small text. |
| White on Red `#DC143C` | ~5:1 | Passes AA. |

### 2.5 CSS tokens

```css
:root {
  /* Core (Blue colorway) */
  --fn-blue: #007BFF;
  --fn-near-black: #171819;
  --fn-near-white: #FCFCFC;
  --fn-bg-primary: #FFFFFF;
  --fn-bg-secondary: #F8F8F8;
  --fn-accent-on-blue: #FFBCBC;

  /* Alternate Red colorway (opt-in) */
  --fn-red: #DC143C;
  --fn-accent-on-red: #BFFCDC;

  /* Semantic aliases */
  --color-brand: var(--fn-blue);
  --color-text: var(--fn-near-black);
  --color-text-on-brand: var(--fn-near-white);
  --color-surface: var(--fn-bg-primary);
  --color-surface-alt: var(--fn-bg-secondary);
  --color-accent: var(--fn-accent-on-blue);

  /* [Derived] interaction states */
  --fn-blue-hover: #0069D9;   /* darker step for hover */
  --fn-blue-active: #0058B3;  /* pressed */
  --fn-border: #E4E4E6;       /* hairline on white, neutral */
  --fn-focus-ring: #007BFF;
}

/* Red colorway: apply to a wrapper */
[data-theme="red"] {
  --color-brand: var(--fn-red);
  --color-accent: var(--fn-accent-on-red);
  --fn-blue-hover: #B8102F;
  --fn-blue-active: #960D26;
  --fn-focus-ring: #DC143C;
}
```

---

## 3. Typography

### 3.1 Typefaces [Brand rule, with one open question]

| Role | Typeface | Weights approved |
|---|---|---|
| **Primary corporate typeface** (use wherever type is needed) | **Mulish**, a modern minimalist sans for headings and body | Regular, Medium, Semi-bold, Bold |
| **Alternate typeface** (stylistic choice, or when Mulish is unsuitable for a medium) | **Raleway**, an elegant geometric/neo-grotesque sans | Regular, Medium, Semi-bold, Bold |

> **Open question: Mulish vs Poppins.** The guidelines text names Mulish as primary, but the specimen slide labeled "Mulish" and **every slide in the guidelines deck itself, including the cover's 104px headline, is actually set in Poppins** (Regular, Medium, SemiBold, Bold, Black). The Raleway specimen *is* set in Raleway. Until the brand owner clarifies, this file follows the **written rule (Mulish)** for product UI and keeps **Poppins** as the documented look of the guidelines deck, covers and display moments. See the stack below.

```css
:root {
  --font-primary: "Mulish", "Poppins", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-alternate: "Raleway", "Mulish", system-ui, sans-serif;
  /* Display look used on guideline covers/end cards (observed): */
  --font-display: "Poppins", "Mulish", system-ui, sans-serif;
}
```

All of these are Google Fonts. Load only the weights used.

### 3.2 Type scale

Observed in the guidelines deck (1024x768 slides) [Brand rule]:

| Style | Size / line-height | Weight | Case | Color | Notes |
|---|---|---|---|---|---|
| Cover / end-card display | 104px / ~1.0 | Black (900) | UPPERCASE | Accent pink on blue (one line solid, next line **outline only**), or NearBlack/white | Poppins Black in the deck |
| Page title | 24px / 30px | Bold | UPPERCASE | Ngage Blue | |
| Section label (top bar) | 16px | Bold | UPPERCASE | NearBlack | |
| Sub-heading | 16px / 20px | Bold | UPPERCASE | NearBlack | e.g. "ENERGETIC & PASSIONATE" |
| Body | 16px / 20px | Regular | Sentence case | NearBlack | Key words in **bold** for emphasis (e.g. **trust**, **reliability**) |
| Micro label / folio | 14px / 15px, tracking -5% | Bold | UPPERCASE | NearBlack | Vertical "BRANDGUIDELINES" rail, page numbers |
| Callout number badge | 12px | SemiBold | n/a | on marker | Numbered annotations (1, 2, 3) |

Recommended scale for **digital product UI** [Derived]. Ratios are an extension of the deck's 16/24/104 steps:

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `display-xl` | 72-104px / 1.0 | 900 | Hero, campaign banners (UPPERCASE, tight) |
| `h1` | 40px / 1.15 | 800 (Bold if 800 unavailable) | Page title |
| `h2` | 28px / 1.2 | 700 | Section title |
| `h3` | 20px / 1.3 | 700 | Card title, sub-heading |
| `body` | 16px / 1.5 | 400 | Default |
| `body-sm` | 14px / 1.45 | 400 | Secondary, helper |
| `label` | 12-14px / 1.25, +4% tracking | 700 | UPPERCASE eyebrows and tags |

### 3.3 Typographic rules

- **Headings and labels are UPPERCASE and bold.** Body is sentence case, regular.
- Left-aligned. Ragged right. Body line length roughly 60-75 characters.
- Display type is **very heavy** and tightly leaded. The **outlined-type** device (stroke only, no fill) pairs with a solid line directly above or below it. Use it only for display sizes (60px+), one instance per layout.
- Do not use light weights, condensed styles, or script/decorative fonts.
- Never substitute Arial/Helvetica/Roboto in finished work.

---

## 4. Logo

> Never redraw or approximate the logo. Use the supplied asset files. If none are available, place a clearly labeled placeholder box (`FANNGAGE LOGO`) rather than typing the name in an imitation italic.

### 4.1 Anatomy [Brand rule]

- **Wordmark**: FANNGAGE, bold italic uppercase, with a **stylised blue "N" icon in the centre** carrying multi-layer meaning.
- **Brandmark** (the "N" icon alone): the official brand mark for app icons, social avatars, favicons and other small applications.
- **Symbolism**:
  1. The bottom section is shaped like the number **1**: FanNgage is the first-choice solution (leadership, primacy).
  2. The top section is sharply angled: **speed and forward momentum**, the pace of sport and digital interaction.
  3. Together they abstractly read as a **fan standing beneath a stadium roof or club banner**: loyalty, belonging, shelter of the sports community.

### 4.2 Variants [Brand rule]

| Variant | Use |
|---|---|
| **Default / horizontal** | Headers, websites, wide placements. |
| **Box / stacked** (name stacked vertically) | Square spaces: app icons, social profiles, small-scale branding. |

### 4.3 Colorways by background [Brand rule]

| Version | Construction | Use when |
|---|---|---|
| **Primary** | Black wordmark + blue icon | Background is **white or light grey** with minimal visual noise |
| **Reverse** | White wordmark + blue icon | Background is **solid black or deep colors** where the primary would lose contrast |
| **White** | All-white wordmark and icon | Background is **complex, photographic, or colored** and clarity is critical (e.g. on Ngage Blue fields, photos) |

Logo hex values: icon **#007BFF**, wordmark **#171819**. In the Red colorway the icon is `#DC143C`.

### 4.4 Clear space [Brand rule]

Protect a margin of **x** on all four sides, where **x = half the height of a single letter** in the logo. No other element, edge, text or graphic may enter it. Treat this as a minimum.

### 4.5 Never do this [Brand rule]

1. No drop shadow
2. No blur
3. No vertical distortion
4. No horizontal distortion
5. No boxing it in a container or badge
6. No outline
7. Do not alter the relationship (spacing/arrangement) of elements
8. Do not change colors. Follow the variant rules above

---

## 5. Layout and composition

### 5.1 The guidelines slide grid (1024x768, 4:3) [Brand rule, observed]

| Zone | Geometry | Content |
|---|---|---|
| Left rail | 95px wide, full height | Vertical **BRANDGUIDELINES** label, bold 14px |
| Header strip | 76px tall, right of rail | Section name, bold 16px |
| Content area | 929px wide | Title (24px blue), then body |
| Footer strip | 72px tall | Page number bottom-left, **logo bottom-right** |
| Background | `#FFFFFF` | Content pages. Cover and end card are full-bleed Ngage Blue |

Use this skeleton for presentations, one-pagers and documents in the brand's own voice. **A matching Red deck exists** with the same grid.

### 5.2 Cover / hero pattern [Brand rule, observed]

Full-bleed Ngage Blue, two-line Poppins Black 104px UPPERCASE headline in accent pink (line 1 solid, line 2 outlined), a short pink vertical accent bar at the left edge level with line 2, small pink caption labels over white detail text at the bottom-left, white logo bottom-right.

### 5.3 Spacing, radius, elevation [Derived]

The guidelines are flat and rectangular and define none of these. For UI use:

```css
:root {
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px; --space-9: 96px;

  --radius-sm: 4px;   /* inputs, chips */
  --radius-md: 8px;   /* cards, buttons */
  --radius-lg: 16px;  /* modals, large panels */

  --shadow-card: 0 1px 2px rgba(23,24,25,.06), 0 4px 12px rgba(23,24,25,.06);
  /* Shadows are for UI elevation only. Never on the logo. */
}
```

Principles: generous white space, one focal point per screen, a 4/8px rhythm, flat color fields over effects, max content width ~1200px.

---

## 6. Components [Derived]

Built only from brand tokens. Use these as defaults for product and marketing UI.

| Component | Spec |
|---|---|
| **Primary button** | Fill `--color-brand`, label NearWhite, **bold, UPPERCASE**, 14-16px (use 18.66px+ bold or add a NearBlack text option if strict AA on the label is needed). Radius `--radius-md`, padding 14px 24px. Hover `--fn-blue-hover`, active `--fn-blue-active`. |
| **Secondary button** | Transparent, 2px `--color-brand` border, label in brand color. Hover: fill `rgba(0,123,255,.08)`. |
| **Text link** | Ngage Blue, bold, underlined on hover. Underline always on for in-paragraph links. |
| **Card** | White on `#F8F8F8` page (or `#F8F8F8` on white), radius 8px, 24px padding, 1px `--fn-border` or `--shadow-card`, never both. Title in bold UPPERCASE 16-20px. |
| **Input** | White, 1px `--fn-border`, radius 4px, 12px 16px padding, label above (bold 12-14px UPPERCASE). Focus: 2px `--fn-focus-ring`. |
| **Tag / chip** | `#F8F8F8` fill, NearBlack bold 12px UPPERCASE; active state fills Ngage Blue with NearWhite text. |
| **Nav bar** | White, 1px bottom border. Default horizontal logo left, links bold UPPERCASE 14px, one primary button right. On blue heroes use the **White logo**. |
| **Hero** | Full-bleed Ngage Blue or full-bleed photo, display type (heavy, UPPERCASE), accent pink for one phrase or outlined line, one primary CTA. |
| **Numbered callout** | 12px SemiBold number in a small marker, as in the logo-symbolism slides. Use for annotated explainers. |
| **Icons** | Not defined in the guidelines. Use simple, geometric, 2px-stroke or solid glyphs, square-ish, in NearBlack or Ngage Blue only. |

---

## 7. Imagery and "brand in use"

[Brand rule, observed in the mockup slides]

- Showcased applications: **apparel** (blue T-shirt with small white chest wordmark), merchandise, and digital mockups on a soft **lavender/periwinkle studio backdrop**.
- Apparel and physical goods use **Ngage Blue (Pantone 2727 C)** with the **White logo**, small and placed discreetly (e.g. left chest).
- Photography direction (from the product's feature themes in the file's research page: football expertise, multi-sport readiness, data insights, custom branding, revenue-driven, flexible plans, ongoing support) [Derived]: real, high-energy sport and fan moments, crowds, matchday atmosphere, diverse fans. Over photos, use the **White logo** and keep copy large and heavy.

---

## 8. Voice and tone [Brand rule]

FanNgage should sound **energetic, inclusive and authentic, while staying clear and professional.**

| Trait | What it means |
|---|---|
| **Energetic and passionate** | Lively, upbeat language that echoes the excitement fans bring to every game. |
| **Friendly and conversational** | Talk *with* fans, not *at* them. Warm, approachable, community feel. |
| **Inclusive and supportive** | Speaks to every fan regardless of team, region or background. No jargon. Easy to understand. |
| **Confident but humble** | Assured about the platform's value, never arrogant. Let the experience speak. |
| **Clear and action-oriented** | Simple, direct, especially in UI text. Active verbs that invite interaction. |

### Writing rules for UI and marketing [Derived from the traits]

- Lead with the fan's action: "Join the matchday chat", not "Chat functionality is available".
- Short sentences, active voice, second person ("you", "your team").
- Celebrate moments, but do not shout: at most one exclamation mark per screen, none in errors.
- Errors and empty states stay supportive and specific: say what happened and what to do next.
- Spell as the guidelines do: **British English** (organisations, personalised, favourite, revolutionise).
- Button labels: verb first, 1-3 words (Join, Predict, Cheer, View fixtures).
- Never use sports jargon that excludes newcomers without explaining it.

| Context | On brand | Off brand |
|---|---|---|
| Empty state | "No matches yet. Follow a team to fill your feed." | "No data." |
| Success | "You're in! See you at kickoff." | "Operation completed successfully." |
| Error | "That didn't go through. Check your connection and try again." | "Error 500." |

---

## 9. Quick checklist for any new design

1. White (or `#F8F8F8`) canvas, NearBlack text, **Ngage Blue `#007BFF`** as the single brand color. No second primary.
2. Headlines bold, UPPERCASE, heavy; body regular, sentence case, 16px.
3. Large text only on blue. Pink accent only on blue and only at display size.
4. Logo from the official asset, correct variant for the background, x clear space, none of the 8 don'ts.
5. Flat, rectangular, spacious. No gradients on brand surfaces, no shadows on the logo.
6. Copy is warm, energetic, inclusive and action-led, in British English.
7. Print and physical goods: Pantone **2727 C**.

---

## 10. Known gaps and inconsistencies in the source (flag to the brand owner)

1. **Primary font**: text says Mulish; the deck is set in Poppins (see 3.1).
2. **Red deck copy**: its "signature red" slide still contains blue-colorway wording ("Blue is widely recognised as a color that conveys…").
3. **"Social Impact" color slide** shows only Ngage Blue. No separate social-impact color is defined.
4. **No defined**: spacing scale, radii, shadows, iconography, grid for product UI, motion, dark mode, or data-visualisation palette. Section 5.3 and 6 are extrapolations.
5. **Unacceptable-logo slide** has a typo ("Do not relationship of elements") and a missing verb. Interpreted here as "do not alter the relationship of elements".
6. **Brand-in-use slides** are raster mockups with no spec text.

---

*Generated from the Figma file "FanNgage Brand Guidelines". Color values read from the file's paint styles; typography, layout geometry and copy read from the slide frames.*
