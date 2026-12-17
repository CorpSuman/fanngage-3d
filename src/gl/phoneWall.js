// Key Features (restored from the 3D version, branch stadium-3d): a tilted wall of glossy phones, each showing a
// different Fan App screen. The chosen feature's phone flies out of the wall towards the viewer, turning once on the
// way, and settles facing the viewer; the others dim. Drawn by the shared renderer into its HTML host's rectangle.
import * as THREE from 'three';
import gsap from 'gsap';

// 24 different screens, one per phone: the first 8 are the features' own screens, in list order
const SCREENS = ['news', 'squad', 'schedule', 'standings', 'stats', 'fantasy-pitch', 'store', 'ticket-booking',
  'ticketing', 'home', 'news-article', 'player', 'standings-final', 'quiz', 'fan-corner', 'product',
  'cart', 'payment', 'orders', 'seats', 'activities', 'leaderboard', 'leagues', 'lineups'];
const COLS = 6, ROWS = 4, GAP_X = 4.9, GAP_Y = 9.4;
const FEATURE_SLOTS = [[1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [4, 2]];
const CLOSE = new THREE.Vector3(0, 0.2, 24); // where the open phone flies to (the camera is at z 56)
const CLOSE_SCALE = 1.65;              // the open phone's size (it was 1.3)
const SPIN_SECONDS = 1.4;

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function radialTexture(stops, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function phoneGeometry(sw, sh, radius, depth) {
  const bw = sw + 0.34, bh = sh + 0.36;
  const body = new THREE.ExtrudeGeometry(roundedRect(bw, bh, radius), { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 12 });
  body.translate(0, 0, -depth / 2);
  const screen = new THREE.ShapeGeometry(roundedRect(sw, sh, radius * 0.72), 12);
  const pos = screen.attributes.position, uv = screen.attributes.uv;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / sw + 0.5, pos.getY(k) / sh + 0.5);
  screen.translate(0, 0, depth / 2 + 0.065);
  const rimShape = roundedRect(bw + 0.1, bh + 0.1, radius + 0.05);
  rimShape.holes.push(roundedRect(bw - 0.02, bh - 0.02, radius - 0.01));
  const rim = new THREE.ShapeGeometry(rimShape, 12);
  rim.translate(0, 0, depth / 2 + 0.06);
  return { body, screen, rim, bw, bh };
}

export function createPhoneWall(stage, { reduced }) {
  const host = document.querySelector('[data-gl="phones"]');
  if (!host) return {};
  const { renderer } = stage;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  camera.position.set(0, 0, 56);
  scene.add(new THREE.AmbientLight(0x8fb8ff, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(8, 10, 14); scene.add(key);
  const rimLight = new THREE.DirectionalLight(0x3395ff, 3.2); rimLight.position.set(-10, 6, -6); scene.add(rimLight);

  const glowTex = radialTexture([[0, 'rgba(40,140,255,0.55)'], [0.5, 'rgba(20,90,220,0.14)'], [1, 'rgba(10,40,120,0)']]);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.position.set(0, 0, -14);
  pool.visible = false;   // the blue pool of light behind the wall: off (asked for); kept so it can come back
  scene.add(pool);

  const geo = phoneGeometry(3.4, 3.4 * 20 / 9, 0.52, 0.34);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.75, roughness: 0.28, transparent: true });
  const wall = new THREE.Group();
  wall.rotation.set(-0.62, 0.18, 0.5); // leaning back and turned, like phones laid out on a table
  const tilt = new THREE.Group();
  tilt.add(wall);
  scene.add(tilt);

  const loader = new THREE.TextureLoader();
  const textures = SCREENS.map(() => null);
  let loading = null;
  const phones = [];
  function preload() {
    loading ??= Promise.all(SCREENS.map((name, i) => new Promise((resolve) => loader.load(`/screens/app/app-${name}.jpg`, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      textures[i] = t;
      resolve();
    }, undefined, () => resolve()))));
    return loading;
  }

  let nextScreen = FEATURE_SLOTS.length;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const g = new THREE.Group();
      const featureIndex = FEATURE_SLOTS.findIndex(([fc, fr]) => fc === c && fr === r);
      const screenIndex = featureIndex >= 0 ? featureIndex : nextScreen++;
      const screen = new THREE.Mesh(geo.screen, new THREE.MeshBasicMaterial({ color: 0x3a4660, transparent: true }));
      const rim = new THREE.Mesh(geo.rim, new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.add(new THREE.Mesh(geo.body, bodyMat), screen, rim);
      const base = new THREE.Vector3((c - (COLS - 1) / 2) * GAP_X, ((ROWS - 1) / 2 - r) * GAP_Y + (c % 2) * GAP_Y * 0.3, 0);
      g.position.copy(base);
      wall.add(g);
      phones.push({ group: g, screen, rim, base, featureIndex, screenIndex, lift: 0, spin: 1, seed: Math.random() * 10 });
    }
  }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(geo.bw * 3, geo.bh * 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  wall.add(halo);

  let active = -1;
  const pan = new THREE.Vector3(), panNow = new THREE.Vector3();
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => { ptr.tx = (e.clientX / window.innerWidth) * 2 - 1; ptr.ty = (e.clientY / window.innerHeight) * 2 - 1; }, { passive: true });
  const dim = new THREE.Color(0x2c3548), lit = new THREE.Color(0xffffff), mid = new THREE.Color(0xb3bdd6);
  let time = 0, enter = 0, visible = false;
  const closeLocal = new THREE.Vector3(), faceLocal = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), back = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  // force: replay even if it is the one already out (the section coming into view); a click on the chosen feature does nothing
  function show(i, force = false) {
    if (i === active && !force) return;
    active = i;
    const p = phones.find((x) => x.featureIndex === i);
    if (!p) return;
    pan.set(-p.base.x * 0.2, -p.base.y * 0.2, 0);
    gsap.killTweensOf(p);
    p.spin = 0;
    gsap.to(p, { spin: 1, duration: reduced ? 0.01 : SPIN_SECONDS, ease: 'power3.out' });
  }
  show(0);
  // replay the fly-out when the section comes into view
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { preload(); const i = active; const p = phones.find((x) => x.featureIndex === i); if (p) p.lift = 0; show(i, true); } }, { threshold: 0.35 }).observe(host);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) preload(); }, { rootMargin: '100% 0px' }).observe(host);

  let rect = null;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const fadeMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uTex, vUv);
        vec2 e = smoothstep(vec2(0.0), vec2(0.16, 0.14), vUv) * smoothstep(vec2(1.0), vec2(0.84, 0.86), vUv);
        float k = e.x * e.y;
        gl_FragColor = c;
        #include <colorspace_fragment>
        gl_FragColor *= k; // premultiplied: colour and alpha fade together
      }`,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
  });
  const fadeScene = new THREE.Scene();
  fadeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat));
  const fadeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    show,
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      visible = rect.bottom > 0 && rect.top < size.h && rect.width > 10;
      // fade in as the host scrolls into view
      const into = Math.min(1, Math.max(0, (size.h - rect.top) / (size.h * 0.6)));
      enter += (into - enter) * Math.min(1, dt * 6);
      if (!visible) return;
      time += dt;
      const k = 1 - Math.exp(-dt * (reduced ? 60 : 4));
      ptr.x += (ptr.tx - ptr.x) * (reduced ? 0 : k);
      ptr.y += (ptr.ty - ptr.y) * (reduced ? 0 : k);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      panNow.lerp(pan, k * 0.6);
      wall.position.copy(panNow);
      const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
      const phonesIn = ss(enter);
      bodyMat.opacity = phonesIn;
      pool.material.opacity = 0.6 * phonesIn;
      tilt.rotation.set(ptr.y * 0.05 + (1 - enter) * 0.25, ptr.x * 0.08, 0);
      tilt.position.z = -(1 - enter) * 12;
      tilt.updateMatrixWorld(true);
      wall.worldToLocal(closeLocal.copy(CLOSE));
      wall.getWorldQuaternion(faceLocal).invert();
      phones.forEach((p) => {
        const on = p.featureIndex === active;
        p.lift += ((on ? 1 : 0) - p.lift) * k * 0.8;
        const e = p.lift * p.lift * (3 - 2 * p.lift);
        const bob = reduced ? 0 : Math.sin(time * 0.9 + p.seed) * 0.12;
        p.group.position.copy(p.base).lerp(closeLocal, e);
        p.group.position.z += bob * (1 - e);
        p.group.quaternion.identity().slerp(faceLocal, e);
        if (on && p.spin < 1) p.group.quaternion.multiply(spinQ.setFromAxisAngle(Y, p.spin * Math.PI * 2));
        p.group.scale.setScalar(1 + (CLOSE_SCALE - 1) * e);
        p.screen.material.color.copy(dim).lerp(p.featureIndex >= 0 ? mid : dim, 0.6).lerp(lit, p.lift);
        if (!p.screen.material.map && textures[p.screenIndex]) { p.screen.material.map = textures[p.screenIndex]; p.screen.material.needsUpdate = true; }
        p.rim.material.opacity = (0.14 + 0.76 * p.lift) * phonesIn;
        p.screen.material.opacity = (0.62 + 0.38 * p.lift) * phonesIn;   // the back screens a little see-through
        if (on) {
          halo.quaternion.copy(p.group.quaternion);
          halo.position.copy(p.group.position).add(back.set(0, 0, -0.9).applyQuaternion(p.group.quaternion));
          halo.scale.setScalar(p.group.scale.x);
          halo.material.opacity = 0.4 * e * phonesIn;   // a softer glow behind the open phone
        }
      });
    },
    // drawn offscreen, then composited into the host's rectangle with feathered borders (no hard scissor edge)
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
      r.render(fadeScene, fadeCam);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
