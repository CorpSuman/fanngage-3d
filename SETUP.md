# FanNgage scroll site ("One Season") — setup for a colleague

Single-page scroll site for fanngage.com: vanilla three.js + Vite + GSAP ScrollTrigger + Lenis.
The full project notes (structure, every scene and its tunables) are in `CLAUDE.md`. Read that next.

## 1. What you need
- **Node.js 20 or newer** (https://nodejs.org, the LTS version is fine). Check with `node -v`.
- A recent Chrome or Edge with WebGL on. The glass cards and some effects look best in Chromium.
- A desktop with a mouse or trackpad to see the paged scrolling (touch and narrow screens scroll normally).

## 2. Run it
Open a terminal in this folder, then:

```
npm install
npm run dev
```

Open http://localhost:5173/ . To test on a phone on the same Wi-Fi: `npm run dev -- --host`.

## 3. Other commands
| Command | What it does |
|---|---|
| `npm run build` | production build into `dist/` |
| `npm run preview` | serve the production build locally |
| `npm run build:share` | one self-contained file, `share/fanngage-preview.html` (about 20 MB), to open by double-click or send on |

## 4. Where things are
- `src/content/content.js` all copy and the nav (change text here only)
- `src/ui/page.js` builds the page HTML from the content
- `src/scroll/` scrolling: `snap.js` (paged scrolling), `depth.js`, `revenue.js`, `roadmap.js` (Why FanNgage road)
- `src/gl/` and `src/ui/` the 3D and canvas scenes
- `src/styles/site.css` all styles
- `public/` images, 3D models (GLB) and video the site loads

## 5. Good to know
- Git branch to work on: `fanngage-scroll`. The old 3D stadium site is on `stadium-3d`.
- The opening loader is off for now (`LOADER_ON = false` in `src/scroll/chapters.js`). Add `?loader=particles` to the URL to see it.
- Dev helpers (only in `npm run dev`): `window.__snap.stops()` lists the paged-scroll stops.
- Palette: Ngage Blue `#007BFF`, black, white, greys. No new dependencies without asking.
- Some 3D models and images were made in Blender or generated outside the repo; the finished files are in `public/`. The source scenes (`.blend` files) are not part of this folder.

## 6. If something looks wrong
- Blank or white page: open the browser console (F12). WebGL must be on; without it the site falls back to plain copy.
- Port in use: stop the other dev server, or run `npm run dev -- --port 5174`.
- Stale install: delete `node_modules` and run `npm install` again.
