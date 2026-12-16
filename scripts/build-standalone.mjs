// Build a single, self-contained HTML file of the site for sharing (opens from disk, no server needed).
//   node scripts/build-standalone.mjs   ->  share/fanngage-preview.html
// Runs the normal Vite build, then inlines the CSS, the JS and every runtime asset (logos, screen images) as base64.
// A small shim in front of the app maps the site's absolute asset paths (/brand/..., /screens/...) to in-memory blob
// URLs by patching fetch and the src of images. Only the Google Fonts stylesheet stays external.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const out = join(root, 'share', 'fanngage-preview.html');

execSync('npx vite build', { cwd: root, stdio: 'inherit', env: { ...process.env, SHARE: '1' } });

// runtime assets, by the path the app requests them under
const ASSETS = ['brand/fanngage-logo-white.svg', 'brand/fanngage-logo-dark.svg', 'brand/fanngage-mark.svg'];
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
['screens', 'hero', 'why', 'contact', 'stadium', 'loader'].forEach((d) => walk(join(dist, d)).forEach((f) => ASSETS.push(relative(dist, f).replace(/\\/g, '/'))));
// the pre-edited loader film is only for browsers without WebGL; the share file falls back to the DOM loader there
ASSETS.splice(ASSETS.indexOf('loader/loader.mp4'), 1);

const MIME = { '.glb': 'model/gltf-binary', '.json': 'application/json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.js': 'text/javascript', '.wasm': 'application/wasm', '.webm': 'video/webm', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/markdown' };

let total = 0;
const table = ASSETS.map((p) => {
  const buf = readFileSync(join(dist, p));
  total += buf.length;
  return `${JSON.stringify('/' + p)}:[${JSON.stringify(MIME[extname(p)] || 'application/octet-stream')},${JSON.stringify(buf.toString('base64'))}]`;
}).join(',\n');

const shim = `
(() => {
  const DATA = {${table}};
  const urls = {};
  const key = (u) => {
    if (typeof u !== 'string' || u.startsWith('blob:') || u.startsWith('data:')) return null;
    let p = u.replace(/^[a-z]+:\\/\\/[^/]*/i, '').replace(/^file:\\/\\/\\/?[A-Za-z]:/i, '');
    p = p.split('?')[0].split('#')[0];
    if (DATA[p]) return p;
    // the last two path segments (e.g. models/x.glb) wherever the page was opened from
    const m = p.match(/\\/[^/]+\\/[^/]+$/);
    return m && DATA[m[0]] ? m[0] : null;
  };
  const blobOf = (k) => {
    const [type, b64] = DATA[k];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  };
  const resolve = (u) => { const k = key(u); if (!k) return u; return (urls[k] ??= URL.createObjectURL(blobOf(k))); };
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const u = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
    return realFetch(resolve(u) !== u ? resolve(u) : input, init);
  };
  for (const proto of [HTMLImageElement.prototype, HTMLMediaElement.prototype]) {
    const d = Object.getOwnPropertyDescriptor(proto, 'src');
    Object.defineProperty(proto, 'src', { ...d, set(v) { d.set.call(this, resolve(v)); } });
  }
  const setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) { return setAttr.call(this, n, n === 'src' || n === 'href' ? resolve(v) : v); };
  // images written as HTML (innerHTML) set their src while parsing: fix them as they are added
  new MutationObserver((list) => {
    for (const r of list) for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      for (const img of [n, ...n.querySelectorAll('img, video')]) {
        if (img.tagName === 'IMG' || img.tagName === 'VIDEO') { const s = img.getAttribute('src'); const t = resolve(s); if (t !== s) setAttr.call(img, 'src', t); }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
`;

let html = readFileSync(join(dist, 'index.html'), 'utf8');
const jsFile = html.match(/<script type="module" crossorigin src="\/(assets\/[^"]+\.js)"><\/script>/)[1];
const cssFile = html.match(/<link rel="stylesheet" crossorigin href="\/(assets\/[^"]+\.css)">/)[1];
const js = readFileSync(join(dist, jsFile), 'utf8').replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(dist, cssFile), 'utf8');
html = html
  .replace(/\s*<script type="module" crossorigin src="[^"]+"><\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href="[^"]+">/, () => `<style>\n${css}\n</style>`)
  .replace('</body>', () => `<script>${shim}</script>\n<script type="module">\n${js}\n</script>\n</body>`);

mkdirSync(join(root, 'share'), { recursive: true });
writeFileSync(out, html);
console.log(`\nWrote ${relative(root, out)}: ${(statSync(out).size / 1048576).toFixed(1)} MB (assets ${(total / 1048576).toFixed(1)} MB)`);
