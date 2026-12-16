// The opening (with WebGL): the loader film played on the shared renderer, finished in real 3D.
//   0 - 5.9 s  the original Higgsfield clip (public/loader/film.mp4: football > baseball > rugby > basketball > puck),
//              drawn through a shader that sharpens it a touch and paints the white rugby ball tan leather
//   5.9 - 6.4  the puck, now a real 3D puck (its face cut from the film), is tossed like a coin over the film's
//              backdrop (public/loader/plate.jpg, the puck painted out): a hop, 1.25 turns, landing edge-on
//   6.4 - 6.9  the solid 3D N swings out of that edge on a spring and settles
//   7.2 -      the N slides into its place in the wordmark as the letters ease out from behind it; the full logo floats
//              with a scroll cue until scroll / swipe / click / key, then the 2D ink wash reveals the live page
// The film's own sound plays along when the browser allows it (else muted, with a "Sound on" toggle). A click, key or
// scroll while it plays skips to the full logo. Owns the canvas via stage.exclusive while it plays. Rejects if the
// film can't load (the caller falls back). Dev: window.__filmAt = 6.6 freezes it at a time (window.__filmGhost = true
// shows the film under the 3D, to line them up); localStorage.loaderFallback = 1 plays the 3D fallback instead.
import * as THREE from 'three';
import { inkWashOut, gestureQuiet } from '../ui/inkWash.js';
import { buildLogo3D, LOGO } from './logo3d.js';

// film times (s) and film-space measures (the clip is 1280 x 720)
const VW = 1280, VH = 720;
const RUGBY = [2.22, 2.45, 3.25, 3.45];          // the tint fades in, holds, fades out
const TOSS0 = 5.9, SWAPT = 6.4, LAND = 6.9;      // the toss starts / the N takes over edge-on / the N has settled
const SLIDE = 7.15, LETTERS = 7.3, HOLD = 8.25;  // the N slides into the wordmark / the letters ease out / the logo holds
const PUCK = { cx: 648, cy: 352, rx: 198, ry: 188, thick: 104 }; // the standing puck at TOSS0
const NREST = { cx: 630, cy: 347, h: 222 };      // where the N settles (its centre, its height without the extrusion)
const TOSS_TURN = Math.PI * 2.5;
const TAN = [170 / 255, 106 / 255, 54 / 255];
const BG = new THREE.Color('#030a14');           // the film's backdrop at its edges (raw, not colour-managed)

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const elastic = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(p * Math.PI * 3.4));
const expoOut = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
const quint = (p) => { const x = clamp01(p); return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2; };

// the film's rectangle on screen (CSS px): covers the screen; on portrait phones it is cropped less (the ball and the
// N stay whole) and its top and bottom feather into the backdrop
function filmRect(W, H) {
  const w = Math.max(W, Math.min((H * 16) / 9, W * 1.8)), h = (w * 9) / 16;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h, s: w / VW, feather: W < H };
}

const FILM_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FILM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uFilm, uPlate;
  uniform float uUsePlate, uTint, uSharp, uFeather;
  uniform vec4 uRect;   // film rect in screen fractions, y down: x, y, w, h
  uniform vec2 uTexel;
  uniform vec3 uBg, uTan;
  vec3 pick(vec2 p) { return uUsePlate > 0.5 ? texture2D(uPlate, p).rgb : texture2D(uFilm, p).rgb; }
  void main() {
    vec2 f = vec2((vUv.x - uRect.x) / uRect.z, ((1.0 - vUv.y) - uRect.y) / uRect.w); // film coords, y down
    if (f.x < 0.0 || f.x > 1.0 || f.y < 0.0 || f.y > 1.0) { gl_FragColor = vec4(uBg, 1.0); return; }
    vec2 p = vec2(f.x, 1.0 - f.y);
    vec3 c = pick(p);
    // tan leather over the white rugby ball: whitish pixels (bright, unsaturated) inside the ball's area take the
    // leather colour with the film's own shading; the glossy highlight stays light
    if (uTint > 0.0) {
      vec2 px = f * vec2(${VW}.0, ${VH}.0);
      float area = smoothstep(360.0, 380.0, px.x) * (1.0 - smoothstep(900.0, 920.0, px.x)) * smoothstep(110.0, 130.0, px.y) * (1.0 - smoothstep(590.0, 610.0, px.y));
      float L = dot(c, vec3(0.299, 0.587, 0.114)) * 255.0;
      float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) * 255.0;
      float m = smoothstep(45.0, 80.0, L) * (1.0 - smoothstep(45.0, 80.0, sat)) * uTint * area;
      float k = pow(L / 205.0, 1.05) * 1.18, spec = smoothstep(225.0, 252.0, L) * 0.55;
      c = mix(c, mix(min(uTan * k, vec3(1.0)), vec3(1.0), spec), m);
    }
    // a light unsharp mask: the 720p film stays crisp when it is scaled up
    vec3 b = (pick(p + vec2(uTexel.x, 0.0)) + pick(p - vec2(uTexel.x, 0.0)) + pick(p + vec2(0.0, uTexel.y)) + pick(p - vec2(0.0, uTexel.y))) * 0.25;
    c += (pick(p) - b) * uSharp;
    float fe = uFeather > 0.5 ? smoothstep(0.0, 0.14, f.y) * smoothstep(0.0, 0.14, 1.0 - f.y) : 1.0;
    gl_FragColor = vec4(mix(uBg, clamp(c, 0.0, 1.0), fe), 1.0);
  }`;

const loadTex = (url) => new Promise((ok, no) => new THREE.TextureLoader().load(url, ok, undefined, no));

export async function playFilmLoader(stage, { onReveal } = {}) {
  if (import.meta.env.DEV && localStorage.loaderFallback) throw new Error('dev: localStorage.loaderFallback = 1 shows the 3D fallback');
  const video = document.createElement('video');
  video.playsInline = true; video.setAttribute('playsinline', '');
  video.preload = 'auto';
  video.src = '/loader/film.mp4';
  const ready = new Promise((ok, no) => {
    if (video.readyState >= 3) return ok();
    video.addEventListener('canplay', ok, { once: true });
    video.addEventListener('error', () => no(new Error('loader film')), { once: true });
    setTimeout(() => no(new Error('loader film: too slow')), 8000);
  });
  const [plateTex, faceTex, logo] = await Promise.all([loadTex('/loader/plate.jpg'), loadTex('/loader/puck-face.jpg'), buildLogo3D(), ready]);
  const { root, nMat, letters, maxDist } = logo;

  const { renderer } = stage;
  const canvas = renderer.domElement;
  // ---- the film pass: one full-screen triangle pair
  const filmTex = new THREE.VideoTexture(video);
  filmTex.colorSpace = THREE.NoColorSpace; filmTex.minFilter = THREE.LinearFilter; filmTex.generateMipmaps = false;
  plateTex.colorSpace = THREE.NoColorSpace; plateTex.minFilter = THREE.LinearFilter; plateTex.generateMipmaps = false;
  const filmMat = new THREE.ShaderMaterial({
    vertexShader: FILM_VERT, fragmentShader: FILM_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uFilm: { value: filmTex }, uPlate: { value: plateTex }, uUsePlate: { value: 0 }, uTint: { value: 0 }, uSharp: { value: 0.55 },
      uFeather: { value: 0 }, uRect: { value: new THREE.Vector4() }, uTexel: { value: new THREE.Vector2(1 / VW, 1 / VH) },
      uBg: { value: new THREE.Vector3(BG.r, BG.g, BG.b) }, uTan: { value: new THREE.Vector3(...TAN) } },
  });
  const filmScene = new THREE.Scene();
  filmScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), filmMat));
  const filmCam = new THREE.Camera();

  // ---- the 3D pass: the puck, the N and the letters
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 2000);
  const D = 100;
  camera.position.set(0, 0, D);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(40, 60, 120); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d9bff, 2.4); rim.position.set(-80, 20, -60); scene.add(rim);
  // the puck: a cylinder along the view axis, its front face the film's own puck face
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.center.set(0.5, 0.5); faceTex.rotation = window.__faceRot ?? Math.PI / 2; // the cylinder's cap UVs run a quarter turn off the picture
  const thickR = PUCK.thick / PUCK.rx;
  const puckGeo = new THREE.CylinderGeometry(1, 1, thickR, 96, 1);
  puckGeo.rotateX(Math.PI / 2); // axis along z: the top cap faces the camera
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141519, roughness: 0.55, metalness: 0.05 });
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
  const puck = new THREE.Mesh(puckGeo, [rubber, faceMat, faceMat]); // both faces are the film's puck face
  scene.add(puck);
  scene.add(root);

  // ---- the controls: sound toggle and scroll cue (real HTML)
  const sound = document.createElement('button');
  sound.type = 'button'; sound.className = 'vloader__sound';
  const cue = document.createElement('button');
  cue.type = 'button'; cue.className = 'intro-cue';
  cue.innerHTML = '<span class="intro-cue__mouse" aria-hidden="true"><i></i></span><span>Scroll to enter</span>';
  document.body.append(sound, cue);
  const label = () => { sound.textContent = video.muted ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-pressed', String(!video.muted)); };

  let t = 0, held = 0, wash = -1, done = false;
  const skip = () => { if (t < HOLD) { t = HOLD; video.pause(); } };
  const go = () => { if (t < HOLD) return skip(); if (wash < 0 && held > 0.5) { wash = 0; cue.classList.remove('is-on'); } };
  const cleanup = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); cleanup.push(() => el.removeEventListener(ev, fn, opt)); };
  on(sound, 'click', (e) => { e.stopPropagation(); video.muted = !video.muted; label(); });
  on(sound, 'pointerdown', (e) => e.stopPropagation());
  on(cue, 'click', go);
  on(window, 'pointerdown', (e) => { if (!cue.contains(e.target)) go(); });
  on(window, 'keydown', (e) => {
    if (e.target === sound) return;
    if (['ArrowDown', 'PageDown', ' ', 'Enter', 'End'].includes(e.key)) { e.preventDefault(); go(); } else skip();
  });
  on(window, 'wheel', (e) => { if (e.deltaY > 0) go(); }, { passive: true });
  let ty = null;
  on(window, 'touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  on(window, 'touchmove', (e) => { if (ty !== null && ty - e.touches[0].clientY > 30) { ty = null; go(); } }, { passive: true });

  // with its sound if the browser lets it autoplay that way, else muted (the toggle turns the sound on)
  video.muted = false;
  await video.play().catch(() => { video.muted = true; return video.play(); }).catch(() => {});
  label();
  if (video.paused) t = HOLD; // it can't play at all: straight to the full logo

  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  canvas.classList.add('is-intro');

  return new Promise((resolve) => {
    const layer = {
      render(r, { dt, size }) {
        const W = size.w, H = size.h;
        // the clock follows the film while it plays (eased onto its time, so the 3D moves at the screen's rate),
        // and runs on its own after it
        if (t < HOLD && !video.paused && !video.ended) { const vt = video.currentTime; t = Math.abs(vt - t) > 0.12 ? vt : t + dt + (vt - t - dt) * 0.15; }
        else t += dt;
        if (import.meta.env.DEV && typeof window.__filmAt === 'number') {
          t = window.__filmAt; video.pause();
          if ((t < TOSS0 || window.__filmGhost) && Math.abs(video.currentTime - t) > 0.02 && !video.seeking) video.currentTime = t;
        }
        if (t >= HOLD) { held += dt; if (held > 0.35 && wash < 0) cue.classList.add('is-on'); sound.classList.add('is-off'); }

        // ---- the film (until the toss), then its backdrop
        const R = filmRect(W, H);
        const usePlate = t >= TOSS0 && !(import.meta.env.DEV && window.__filmGhost);
        if (!usePlate && video.readyState >= 2 && video.videoWidth) filmTex.needsUpdate = true; // every frame (not only on rVFC, which can be throttled)
        const u = filmMat.uniforms;
        u.uUsePlate.value = usePlate ? 1 : 0;
        u.uTint.value = (1 - quint((t - RUGBY[2]) / (RUGBY[3] - RUGBY[2]))) * quint((t - RUGBY[0]) / (RUGBY[1] - RUGBY[0]));
        u.uRect.value.set(R.x / W, R.y / H, R.w / W, R.h / H);
        u.uFeather.value = R.feather ? 1 : 0;
        r.setClearColor(0x000000, 1);
        r.clear();
        r.render(filmScene, filmCam);

        // ---- the 3D: film pixels -> world units on the z = 0 plane
        camera.aspect = W / H; camera.updateProjectionMatrix();
        const visH = 2 * D * Math.tan(THREE.MathUtils.degToRad(17.5)), visW = visH * camera.aspect, wpp = visH / H;
        const wx = (fx) => (R.x + fx * R.s - W / 2) * wpp, wy = (fy) => -(R.y + fy * R.s - H / 2) * wpp, wl = (fl) => fl * R.s * wpp;

        // the puck: stands facing the camera at TOSS0 exactly as in the film, then is tossed (crouch-free: the film
        // already settled it), a hop up and down while spinning ever faster through 1.25 turns, landing edge-on
        const pu = clamp01((t - TOSS0) / (SWAPT - TOSS0));
        puck.visible = t >= TOSS0 && t < SWAPT;
        if (puck.visible) {
          const sc = lerp(1, 0.82, pu), half = wl(PUCK.thick / 2) * sc, k = (D + half) / D; // its face sits on z = 0
          puck.scale.set(wl(PUCK.rx) * sc, wl(PUCK.ry) * sc, wl(PUCK.rx) * sc);
          puck.position.set(wx(PUCK.cx) * k, (wy(PUCK.cy) + wl(70) * Math.sin(Math.PI * pu)) * k, -half);
          puck.rotation.set(0, Math.pow(pu, 1.7) * TOSS_TURN, 0);
        }

        // the N: from edge-on (the puck's last edge, same turning direction) it swings out on a spring and settles
        // where the film's N stood; then it slides into the wordmark (centred, ~58% of the width)
        const nS = wl(NREST.h) / LOGO.N_H, sLock = Math.min((visW * (W < H ? 0.8 : 0.58)) / LOGO.W, (visH * 0.12) / LOGO.N_H); // wider on portrait phones
        const p = clamp01((t - SWAPT) / (LAND - SWAPT)), e = elastic(Math.pow(p, 1.5));
        let s = lerp(((PUCK.ry * 2 * 0.82) / NREST.h) * nS, nS, e);
        let x = lerp(wx(PUCK.cx), wx(NREST.cx), e), y = lerp(wy(PUCK.cy), wy(NREST.cy), e);
        const sp = quint((t - SLIDE) / 0.65);
        if (t >= SLIDE) { s = lerp(nS, sLock, sp); x = lerp(wx(NREST.cx), (LOGO.NX - LOGO.CX) * sLock, sp); y = lerp(wy(NREST.cy), 0, sp); }
        const fl = clamp01(held / 0.8); // the hold: the logo floats up and down and sways a little
        y += fl * Math.sin(held * 1.4) * visH * 0.02;
        root.visible = t >= SWAPT;
        root.scale.set(s, -s, s);
        root.position.set(x, y, 0);
        root.rotation.set(fl * Math.sin(held * 1.1) * 0.08, -Math.PI / 2 * (1 - e) + fl * Math.sin(held * 0.8) * 0.12, 0);
        nMat.opacity = 1;
        letters.forEach((l) => { // F-A-N and G-A-G-E ease out from behind the N, nearest first
          const lp = expoOut((t - LETTERS - (l.dist / maxDist) * 0.18) / 0.7);
          l.mesh.position.set(-(l.cx - LOGO.NX) * (1 - lp), 0, -8 * (1 - lp));
          l.mesh.rotation.set(0, l.side * (1 - lp) * 0.35, 0);
          l.mesh.scale.setScalar(lerp(0.7, 1, lp));
          l.mesh.material.opacity = clamp01(lp * 1.6);
        });
        r.render(scene, camera);

        // exit: snapshot this frame (same task, so the drawing buffer is still there), give the canvas back to the
        // page, and wash the snapshot away over the live page
        if (!done && wash >= 0) {
          const snap = document.createElement('canvas');
          snap.width = W; snap.height = H;
          snap.getContext('2d').drawImage(canvas, 0, 0, W, H);
          finish();
          const quiet = gestureQuiet();
          const washed = inkWashOut(snap, { duration: 1.5 });
          onReveal?.();
          washed.then(quiet).then(resolve);
        }
      },
    };
    function finish() {
      done = true;
      stage.exclusive = null;
      canvas.classList.remove('is-intro');
      renderer.setClearColor(prevClear, prevAlpha);
      cleanup.forEach((f) => f());
      sound.remove(); cue.remove();
      video.pause(); video.removeAttribute('src'); video.load();
      filmScene.traverse((o) => o.geometry?.dispose());
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose?.()); });
      [filmTex, plateTex, faceTex].forEach((x) => x.dispose()); filmMat.dispose();
    }
    stage.exclusive = layer;
  });
}
