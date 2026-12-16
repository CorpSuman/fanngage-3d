// Revenue 02, Personalised Club Feed: a 3D iPhone lying on its side (landscape), built here from rounded shapes (a
// Ngage Blue metallic frame, black glass, side buttons) and lit by a soft room environment. Its screen plays the club's
// clips (the page's <video> elements as textures) and swipes up from one to the next like a feed: the current clip
// slides up and dims while the next comes up from below, on its own, one clip every 6 s (nothing is clickable). The screen carries a feed's action rail (heart, comment, share, save,
// with counts). Hovering the screen likes the clip on it, as a double tap in the middle: two tap ripples, the big 3D
// heart (public/revenue/feed/heart.webp) pops, a flow of small hearts rises, and the rail's heart turns red for that clip (2D canvases over the clip). The phone floats and turns a little with the
// pointer. Drawn by the shared renderer into its host's rectangle (offscreen, composited), faded with its revenue scene.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const W = 14.7, H = 7.15, D = 0.82, R = 1.15; // iPhone 15 Pro proportions, on its side (units ~ cm)
const BEZEL = 0.3;
const SWIPE = 0.95, HOLD = 6 - SWIPE; // a swipe, and the hold before it: a clip every 6 s (the clips are 6 s long)
const RED = '#ff3040'; // the liked heart (the one red in the site, asked for)

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createFeedPhone(stage, { reduced }) {
  const host = document.querySelector('[data-gl="feed"]');
  if (!host) return null;
  const scene3 = host.closest('.rscene');
  const videos = [...host.querySelectorAll('video')];
  if (!videos.length) return null;
  const { renderer } = stage;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 400);
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-20, 30, 40); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d9bff, 2.4); rim.position.set(30, -10, -20); scene.add(rim);

  const phone = new THREE.Group();
  scene.add(phone);
  // the frame: a rounded slab with soft edges, Ngage Blue metal
  const depth = D - 0.24;
  const body = new THREE.ExtrudeGeometry(roundedRect(W - 0.24, H - 0.24, R - 0.12), { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 6, curveSegments: 24 });
  body.translate(0, 0, -depth / 2);
  const metal = new THREE.MeshStandardMaterial({ color: 0x1f7dff, metalness: 0.9, roughness: 0.26, envMapIntensity: 1.25 });
  phone.add(new THREE.Mesh(body, metal));
  // the black glass over the front (the bezel shows round the screen)
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(W - 0.16, H - 0.16, R - 0.08), 24),
    new THREE.MeshStandardMaterial({ color: 0x020304, metalness: 0.2, roughness: 0.06, envMapIntensity: 1.4 }));
  glass.position.z = D / 2 + 0.005;
  phone.add(glass);
  // the side buttons: volume and action on the top edge, the side button below (portrait left/right turned sideways)
  const btnMat = new THREE.MeshStandardMaterial({ color: 0x2a86ff, metalness: 0.9, roughness: 0.24 });
  const button = (x, len, top) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, len, 4, 12), btnMat);
    b.rotation.z = Math.PI / 2; b.position.set(x, top ? H / 2 + 0.03 : -H / 2 - 0.03, 0);
    phone.add(b);
  };
  button(-W / 2 + 3.0, 0.5, true); button(-W / 2 + 4.4, 1.0, true); button(-W / 2 + 5.8, 1.0, true); button(-W / 2 + 4.8, 1.7, false);
  // the camera bump on the back (seen when it turns)
  const bump = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(3.6, 3.6, 0.9), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 }),
    new THREE.MeshStandardMaterial({ color: 0x0b4fae, metalness: 0.8, roughness: 0.22 }));
  bump.position.set(-W / 2 + 2.3, H / 2 - 2.3, -D / 2 - 0.12);
  phone.add(bump);

  // the like (double tap and the heart flow): drawn into a canvas in screen space, laid over the clip in the shader
  const OW = 1024, OH = Math.round(1024 / ((W - 2 * BEZEL) / (H - 2 * BEZEL)));
  const oc = document.createElement('canvas'); oc.width = OW; oc.height = OH;
  const ox = oc.getContext('2d');
  const overTex = new THREE.CanvasTexture(oc); overTex.colorSpace = THREE.SRGBColorSpace;
  // the action rail (fixed on the screen, it does not swipe): heart, comment, share, save down the right edge
  const uc = document.createElement('canvas'); uc.width = OW; uc.height = OH;
  const ux = uc.getContext('2d');
  const uiTex = new THREE.CanvasTexture(uc); uiTex.colorSpace = THREE.SRGBColorSpace;

  // the screen: two clips one above the other, swiped up by uP; rounded corners and the Dynamic Island cut in the shader
  const SW = W - 2 * BEZEL, SH = H - 2 * BEZEL;
  const textures = videos.map((v) => { const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const screenMat = new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: textures[0] }, uB: { value: textures[1 % textures.length] }, uP: { value: 0 },
      uAspect: { value: SW / SH }, uVid: { value: 16 / 9 }, uRad: { value: (R - BEZEL) / SH }, uSheen: { value: 0 }, uOver: { value: overTex }, uUi: { value: uiTex },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uA, uB, uOver, uUi; uniform float uP, uAspect, uVid, uRad, uSheen; varying vec2 vUv;
      float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      vec3 clip(sampler2D t, vec2 uv) { // cover: the clip fills the wider screen, cropped top and bottom
        uv.y = 0.5 + (uv.y - 0.5) * (uVid / uAspect);
        return texture2D(t, uv).rgb;
      }
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);            // screen space, height 1
        float d = box(p, vec2(uAspect * 0.5, 0.5), uRad);
        float aa = fwidth(d);
        float inside = 1.0 - smoothstep(-aa, aa, d);
        // the swipe: A slides up and away (and dims), B follows up from below, a thin dark seam between them;
        // the like overlay rides on A
        float sy = vUv.y - uP * 1.02;
        vec3 col = vec3(0.0);
        if (sy >= 0.0) {
          col = clip(uA, vec2(vUv.x, sy)) * (1.0 - uP * 0.55);
          vec4 o = texture2D(uOver, vec2(vUv.x, sy));
          col = mix(col, o.rgb, o.a);
        } else if (sy < -0.02) col = clip(uB, vec2(vUv.x, sy + 1.02));
        // the action rail, over everything (a soft dark wash under it so the icons read on bright clips)
        col *= 1.0 - smoothstep(0.82, 1.0, vUv.x) * 0.3;
        vec4 u = texture2D(uUi, vUv);
        col = mix(col, u.rgb, u.a);
        // the Dynamic Island: a black pill near the left edge (the phone's top, turned sideways)
        float isl = box(p - vec2(-uAspect * 0.5 + 0.075, 0.0), vec2(0.028, 0.135), 0.028);
        col *= smoothstep(-aa, aa, isl);
        // a faint glass sheen that moves as the phone turns
        float band = exp(-pow((vUv.x - vUv.y * 0.5 - 0.25 - uSheen) * 5.0, 2.0));
        col += band * 0.05;
        gl_FragColor = vec4(col * inside, 1.0);
        if (inside < 0.01) discard;
      }`,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
  screen.position.z = D / 2 + 0.012;
  phone.add(screen);

  // a soft blue glow behind it
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'), grd = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, 0.7], [0.3, 0.42], [0.6, 0.14], [0.85, 0.03], [1, 0]].forEach(([o, a]) => grd.addColorStop(o, `rgba(0,123,255,${a})`)); // #007BFF
  gx.fillStyle = grd; gx.fillRect(0, 0, 256, 256);
  const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace; // so the blue stays #007BFF
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.45, H * 1.9), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.75, toneMapped: false }));
  glow.position.z = -4;
  scene.add(glow);

  // the feed: which clip is on, the swipe to the next, on a timer or on request
  let cur = 0, next = -1, p = 0, held = 0, visible = false, playing = false;
  const listeners = new Set();
  const emit = (i) => listeners.forEach((f) => f(i));
  const play = (v) => { v.play()?.catch?.(() => {}); };
  const go = (i) => {
    i = ((i % videos.length) + videos.length) % videos.length;
    if (i === cur || next >= 0) return;
    next = i; p = 0;
    const v = videos[next]; v.currentTime = 0; if (!reduced) play(v);
    screenMat.uniforms.uB.value = textures[next];
    emit(next);
    if (reduced) finish();
  };
  const finish = () => {
    videos[cur].pause();
    cur = next; next = -1; p = 0; held = 0; likeT = -1; likedClip = -1;
    screenMat.uniforms.uA.value = textures[cur];
    screenMat.uniforms.uP.value = 0;
  };
  // the like: when the pointer comes onto the screen, a double tap in the middle (ripples), then the big heart pops and
  // fades up, while small hearts flow up beside the rail. The clip stays liked (red heart) until the next one is in
  const LIKE_LEN = 2.7;
  const TAP = [0.5, 0.5]; // where the tap lands and the big heart pops: the middle of the screen
  const heartImg = new Image(); heartImg.src = '/revenue/feed/heart.webp'; // the 3D heart (no border)
  let likeT = -1, likedClip = -1, over = false;
  const heart = (x, y, size) => { // a heart centred on x, y, size = its width
    const w = size / 2;
    ox.beginPath();
    ox.moveTo(x, y + w * 0.85);
    ox.bezierCurveTo(x - w * 1.25, y + w * 0.05, x - w * 0.95, y - w * 1.05, x, y - w * 0.45);
    ox.bezierCurveTo(x + w * 0.95, y - w * 1.05, x + w * 1.25, y + w * 0.05, x, y + w * 0.85);
    ox.closePath();
  };
  const FLOW = Array.from({ length: 9 }, (_, i) => ({ at: 0.3 + i * 0.16, x: 0.76 + ((i * 37) % 7) * 0.012, sway: 0.02 + (i % 3) * 0.012, s: 0.08 + ((i * 5) % 4) * 0.014, c: [RED, '#ffffff', RED][i % 3] }));
  let likeDrawn = false;
  const drawLike = (t) => { // t: seconds into the like, or < 0 / > LIKE_LEN for none
    ox.clearRect(0, 0, OW, OH);
    if (t < 0 || t > LIKE_LEN) { if (likeDrawn) { likeDrawn = false; overTex.needsUpdate = true; } return; }
    likeDrawn = true;
    const tx = TAP[0] * OW, ty = TAP[1] * OH;
    // two taps: rings that open and fade
    [0, 0.2].forEach((t0) => {
      const k = (t - t0) / 0.45;
      if (k < 0 || k > 1) return;
      ox.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; ox.lineWidth = 5;
      ox.beginPath(); ox.arc(tx, ty, 18 + k * 70, 0, Math.PI * 2); ox.stroke();
      ox.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`;
      ox.beginPath(); ox.arc(tx, ty, 22 * (1 - k * 0.5), 0, Math.PI * 2); ox.fill();
    });
    // the big heart: pops with an overshoot, holds, then drifts up and fades
    const h = t - 0.22;
    if (h > 0) {
      const pop = h < 0.45 ? 1 + 0.25 * Math.sin(Math.min(1, h / 0.45) * Math.PI) * (1 - h / 0.45) : 1;
      const grow = Math.min(1, h / 0.16);
      const out = Math.max(0, (h - 1.1) / 0.7);
      const size = OH * 0.52 * grow * pop * (1 + out * 0.15);
      ox.save();
      ox.globalAlpha = Math.max(0, 1 - out);
      ox.translate(tx, ty - out * OH * 0.12);
      ox.rotate(-0.08);
      ox.shadowColor = 'rgba(0,0,0,0.4)'; ox.shadowBlur = 30; ox.shadowOffsetY = 10;
      if (heartImg.complete && heartImg.naturalWidth) ox.drawImage(heartImg, -size / 2, -size / 2, size, size); // the 3D heart
      else { heart(0, 0, size * 0.85); ox.fillStyle = RED; ox.fill(); }
      ox.restore();
    }
    // the flow: small hearts rising up the right side, swaying, fading near the top
    FLOW.forEach((f) => {
      const k = (t - f.at) / 1.3;
      if (k < 0 || k > 1) return;
      const x = (f.x + Math.sin(k * Math.PI * 2) * f.sway) * OW, y = OH * (0.95 - k * 0.8);
      ox.globalAlpha = Math.min(1, k * 6) * (1 - k);
      const fs = OH * f.s * (0.7 + k * 0.5);
      if (f.c === RED && heartImg.complete && heartImg.naturalWidth) ox.drawImage(heartImg, x - fs * 0.6, y - fs * 0.6, fs * 1.2, fs * 1.2);
      else { heart(x, y, fs); ox.fillStyle = f.c; ox.fill(); }
    });
    ox.globalAlpha = 1;
    overTex.needsUpdate = true;
  };

  // the rail: icons (stroked, iOS-like) with counts under them; the heart fills red when liked, with a little bump
  const RAIL_X = 0.925, RAIL_Y = [0.2, 0.41, 0.62, 0.83]; // canvas fractions, top to bottom
  const icon = (kind, x, y, s, liked) => {
    ux.save(); ux.translate(x, y); ux.scale(s / 24, s / 24); ux.translate(-12, -12);
    ux.lineWidth = 2; ux.lineJoin = 'round'; ux.lineCap = 'round'; ux.strokeStyle = '#fff'; ux.fillStyle = '#fff';
    const p = new Path2D(kind === 'heart' ? 'M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.6 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.4 0 5.5 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z'
      : kind === 'comment' ? 'M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.4A8.4 8.4 0 1 1 20.5 11.6z'
      : kind === 'share' ? 'M21.5 3 10.2 14.3M21.5 3l-6.8 18.5-4.5-7.2-7.2-4.5z'
      : 'M18.5 21 12 16.5 5.5 21V4.8c0-.7.6-1.3 1.3-1.3h10.4c.7 0 1.3.6 1.3 1.3z');
    if (liked) { ux.fillStyle = RED; ux.fill(p); } else ux.stroke(p);
    ux.restore();
  };
  const COUNTS = ['24.8K', '1,204', '862', 'Save'];
  let uiKey = '';
  const drawUi = (liked, bump) => {
    const key = `${liked}|${bump.toFixed(2)}`;
    if (key === uiKey) return;
    uiKey = key;
    ux.clearRect(0, 0, OW, OH);
    ux.shadowColor = 'rgba(0,0,0,0.5)'; ux.shadowBlur = 8;
    const s = OH * 0.085, x = RAIL_X * OW;
    ['heart', 'comment', 'share', 'save'].forEach((k, i) => {
      icon(k, x, (RAIL_Y[i]) * OH - s * 0.3, s * (k === 'heart' ? 1 + bump * 0.35 : 1), k === 'heart' && liked);
      ux.font = `600 ${Math.round(OH * 0.034)}px Inter, system-ui, sans-serif`; ux.textAlign = 'center'; ux.fillStyle = '#fff';
      ux.fillText(k === 'heart' && liked ? '24.9K' : COUNTS[i], x, RAIL_Y[i] * OH + s * 0.62);
    });
    ux.shadowBlur = 0;
    uiTex.needsUpdate = true;
  };
  drawUi(false, 0);

  // the pointer turns the phone a little
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
    ptr.in = true;
  });
  host.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; ptr.in = false; });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  let rect = null, time = 0, fade = 0;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const outMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture }, uOpacity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uOpacity; varying vec2 vUv;
      void main() {
        gl_FragColor = texture2D(uTex, vUv);
        #include <colorspace_fragment>
        gl_FragColor *= uOpacity * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y); // the glow fades at the edges
      }`,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
  });
  const outScene = new THREE.Scene();
  outScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), outMat));
  const outCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    onChange(f) { listeners.add(f); },
    go,
    get current() { return next >= 0 ? next : cur; },
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      // play only while it shows
      if (visible !== playing) {
        playing = visible;
        // arriving: the clip starts over, so the like on the first clip is seen each time
        if (playing && next < 0) { held = 0; videos[cur].currentTime = 0; }
        if (playing && !reduced) play(videos[cur]); else videos.forEach((v) => v.pause());
      }
      if (!visible) return;
      // a clip with a loop end (the hero's film: only its first 6 s are used) jumps back to the start there
      { const ve = videos[cur], end = +ve.dataset.end; if (end && !ve.paused && ve.currentTime >= end - 0.05) ve.currentTime = 0; }
      fade += (1 - fade) * Math.min(1, dt * 3);
      outMat.uniforms.uOpacity.value = op * fade;
      time += dt;
      if (next >= 0) {
        p = Math.min(1, p + dt / SWIPE);
        screenMat.uniforms.uP.value = ease(p);
        if (p >= 1) finish();
      } else if (!reduced && op > 0.6 && (held += dt) > HOLD) go(cur + 1);
      if (import.meta.env.DEV && window.__feedP != null) screenMat.uniforms.uP.value = window.__feedP; // dev: freeze a swipe (0..1)
      // hover: is the pointer on the screen? Coming onto it likes the clip there (if no like is playing)
      let hit = null;
      if (ptr.in) {
        ray.setFromCamera(ndc.set(ptr.tx, ptr.ty), camera);
        hit = ray.intersectObject(screen, false)[0];
      }
      if (hit && !over && likeT < 0 && next < 0) {
        likeT = 0; likedClip = cur;
      }
      over = !!hit;
      if (likeT >= 0) { likeT += dt; if (likeT > LIKE_LEN) likeT = -1; }
      drawLike(likeT);
      // the rail's heart: red from the moment the big heart pops (until the next clip is in), with a bump
      const since = likeT - 0.22;
      const liked = likedClip === cur && (likeT < 0 || since > 0) || (next >= 0 && likedClip === cur);
      drawUi(liked, likeT >= 0 && since > 0 && since < 0.5 ? Math.sin((since / 0.5) * Math.PI) : 0);

      const k = 1 - Math.exp(-dt * (reduced ? 60 : 4));
      ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k;
      const t = reduced ? 0 : time;
      phone.rotation.set(-0.12 - ptr.y * 0.14 + Math.sin(t * 0.5) * 0.03, -0.22 + ptr.x * 0.3 + Math.sin(t * 0.33) * 0.08, Math.sin(t * 0.4) * 0.015);
      phone.position.y = Math.sin(t * 0.8) * 0.18;
      screenMat.uniforms.uSheen.value = phone.rotation.y * 0.8;
      // fit: the phone takes about 70% of the width (90% on narrow screens), never more than 76% of the height
      camera.aspect = rect.width / rect.height;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const vh = Math.max(W / ((camera.aspect < 1.4 ? 0.9 : 0.7) * camera.aspect), H / 0.76);
      camera.position.set(0, 0, vh / (2 * tan));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(1, Math.round(w * size.dpr)), ph = Math.max(1, Math.round(h * size.dpr));
      if (rt.width !== pw || rt.height !== ph) rt.setSize(pw, ph);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, camera);
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(outScene, outCam);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
