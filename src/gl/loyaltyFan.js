// Revenue 06, Loyalty Recognition: four cheering fans, full length (public/revenue/loyalty/rally-fans.glb, split in
// Blender from the Meshy "Winter rally cheers": meshes fan_1..fan_4), drawn as a fine 1-bit dither of Ngage Blue
// particles: one round dot per cell, lit where the shaded models are bright enough for the cell's Bayer threshold. The
// pointer burns through the veil to the fans in their real colours (their own textures, lit, with soft reflections), and
// the veil knits back cell by cell behind it (after React Bits DitherVeil: a trailing reveal mask, ping-ponged at half
// resolution, crossed in Bayer order with a light blue rim). They stand back, two each side, near and far (SPOTS), the
// middle left open; in front, the Spanish football fan, head to chest (fan-bust.glb), its chest fading out; the pointer
// reveals all five in their real colours, and while the bust itself is hovered its dots clear from the pointer outwards over the whole of it, and a gold crown appears on his head
// in dots (part of the dither, CROWN), turning gold as the reveal reaches it. The camera looks on from CAM_H fan heights up, level, its view shifted down onto them (lens shift). They
// turn a little with the pointer (parallax). They stand on the pitch of the Solutions stadium, drawn behind them by the
// same camera, blurred (out of focus) and faint, tinted to the palette. Drawn by the shared renderer into its host's rectangle (three offscreen
// passes, composited), faded with the revenue scene it sits in.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadStadiumModel } from './stadium.js';
import { theme } from '../ui/theme.js';

const LED_DIM = 0.15;          // the stadium's lit boards, ribbons and facade, dimmed behind the fans
const CELL = 3;           // dither cell, CSS px (2.4 on phones)
const FLOOR = 0.22;       // the least dot density on the figures, so dark clothes still read as particles
const RADIUS = 120;       // reveal radius, CSS px
const SOFT = 0.6;         // reveal edge softness
const LINGER = 1.0;       // seconds for the veil to knit back
const HOLD = 1.6;         // the mask's overdrive (as DitherVeil)
const RIM = 0.22;         // the light blue rim between the dots and the real colours
const MASK_SCALE = 0.5;
const CAM_H = 0.92;       // camera height in fan heights (about head height: the horizon and the stand behind their heads)
const CAM_H_NARROW = 1.3; // narrow hosts: higher, so the two at the back show over the front pair (the frame is tall there)
const INTRO = 1.2;        // seconds for the dots to appear, from the middle out
// parallax: the scene turns around the front fan (he barely moves; the four and the stadium swing gently behind him)
const PAR_YAW = 0.085, PAR_PITCH = 0.03, PAR_IDLE = 0.018; // radians at the pointer's edge / the slow idle sway
const PAR_EASE = 1.6;     // how quickly it follows the pointer (per second; lower = smoother)
const PAR_DRIFT = 0.015;  // the camera's own sideways drift, scene units
// the four stand back, two each side, spread near and far (x, z in fan heights), the middle left open for the bust;
// each turned a little (yaw)
const SPOTS = [[-1.45, -0.45, 0.3], [-1.05, -2.5, 0.18], [1.0, -1.8, -0.2], [1.5, -0.2, -0.34]];
const SPOTS_NARROW = [[-0.62, -0.9, 0.22], [-0.45, -3.4, 0.12], [0.48, -2.7, -0.14], [0.66, -0.55, -0.26]];
// the bust in front: the Meshy "Spanish football fan", head to chest (public/revenue/loyalty/fan-bust.glb, cut at the
// chest in Blender, its full-body coordinates kept: feet at BUST_FEET, BUST_TALL high), as tall as a person beside the four
const BUST_FEET = -0.952, BUST_TALL = 1.901;
const BUST_H = 0.9;       // its full height, in fan heights (the four are measured with their arms up)
const BUST_Z = 2.9, BUST_Z_NARROW = 3.8; // how far in front, in fan heights
const BUST_FADE = 0.3;    // the bottom part of the bust that fades out (of its own height)
const GOLD = { color: 0xd4a245, roughness: 0.28, env: 1.2 }; // the crown's metal
const BUST_IN = 1.6, BUST_OUT = 1.1;  // s for the hovered bust to lose its dots (spreading from the pointer, in Bayer order) / to get them back
const BUST_REACH = 1.1;               // how far the spread reaches by the end (of the host's height)
const CROWN = { in: 0.6, out: 0.45, size: 0.88 };  // s for its dots to come / go, its width (of the head's)

// a gold crown: a band with five points (one strip, the top edge a triangle wave), a ball on each point, a rim at the
// foot, blue stones round the band. R its radius, H its height; its foot at y 0, front +z
function makeCrown(R, H, env) {
  const gold = new THREE.MeshStandardMaterial({ color: GOLD.color, metalness: 1, roughness: GOLD.roughness, envMap: env, envMapIntensity: GOLD.env, side: THREE.DoubleSide, transparent: true });
  const stone = new THREE.MeshStandardMaterial({ color: 0x007bff, metalness: 0.2, roughness: 0.15, envMap: env, envMapIntensity: 1.4, emissive: 0x0040a0, emissiveIntensity: 0.4, transparent: true });
  const g = new THREE.Group();
  const N = 160, P = 5, band = 0.55, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, tri = 1 - Math.abs(((a / (Math.PI * 2)) * P + 0.5) % 1 * 2 - 1);   // 1 at each point (one at the front)
    const top = H * (band + (1 - band) * Math.pow(tri, 1.6)), x = Math.sin(a), z = Math.cos(a);
    pos.push(x * R, 0, z * R, x * R * 1.08, top, z * R * 1.08);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); strip.setIndex(idx); strip.computeVertexNormals();
  g.add(new THREE.Mesh(strip, gold));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.01, H * 0.06, 10, 64), gold); rim.rotation.x = Math.PI / 2; rim.position.y = H * 0.05; g.add(rim);
  const rim2 = rim.clone(); rim2.scale.setScalar(1.03); rim2.position.y = H * band * 0.98; g.add(rim2);
  for (let k = 0; k < P; k++) {
    const b = (k / P) * Math.PI * 2;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(H * 0.09, 16, 12), gold); ball.position.set(Math.sin(b) * R * 1.08, H * 1.04, Math.cos(b) * R * 1.08); g.add(ball);
    { const st = new THREE.Mesh(new THREE.SphereGeometry(H * 0.075, 16, 12), stone); st.position.set(Math.sin(b) * R * 1.07, H * band * 0.5, Math.cos(b) * R * 1.07); st.scale.z = 0.6; st.lookAt(0, st.position.y, 0); g.add(st); }
  }
  const mats = [gold, stone];
  return { group: g, mats };
}
// the stadium behind them (the Solutions one, public/stadium): they stand on its pitch, the main stand behind them
const ST_SCALE = 23.5;    // stadium units to scene units (its goals are 0.062 high: this makes its people fan sized)
const ST_SPOT = [-0.42, 0.42]; // where on the pitch they stand, stadium x/z (the pitch is x -1..1, z -1.46..1.46)
const ST_TURN = -Math.PI / 2; // the stadium's -x side (a long stand) behind them
const ST_TURF = -0.112;   // the pitch surface (line paint), stadium y
const BG_OPACITY = 0.5;   // how strongly the stadium shows
const BG_BLUR = 0.9;      // blur step, in texels of the half-size stadium pass (one separable pass each way: a light depth of field)
const BG_RES = 1 / 2;     // the stadium pass's size against the host's
const BG_PASSES = 1;      // blur passes (each = horizontal + vertical)
const quad = (frag, uniforms) => {
  const m = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
  return { m, scene };
};

const MASK_FRAG = `uniform sampler2D tPrev; uniform vec2 uSize, uFrom, uTo; uniform float uRadius, uSoft, uStrength, uFade, uHold;
  varying vec2 vUv;
  float seg(vec2 p, vec2 a, vec2 b) { vec2 ab = b - a; float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); return length(p - a - ab * h); }
  void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float trail = max(texture2D(tPrev, vUv).r - uFade, 0.0);
    float band = max(uRadius * uSoft, 1.0) * uHold;
    trail = max(trail, clamp((uRadius - seg(p, uFrom, uTo)) / band, 0.0, 1.0) * uStrength);
    gl_FragColor = vec4(trail, 0.0, 0.0, 1.0);
  }`;

// a separable gaussian (9 taps) for the stadium pass
const BLUR_FRAG = `uniform sampler2D tSrc; uniform vec2 uStep; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tSrc, vUv) * 0.2270270270;
    c += (texture2D(tSrc, vUv + uStep * 1.3846153846) + texture2D(tSrc, vUv - uStep * 1.3846153846)) * 0.3162162162;
    c += (texture2D(tSrc, vUv + uStep * 3.2307692308) + texture2D(tSrc, vUv - uStep * 3.2307692308)) * 0.0702702703;
    gl_FragColor = c;
  }`;

const VIEW_FRAG = `uniform sampler2D tShade, tReal, tMask, tBg, tBust; uniform vec2 uRes; uniform float uCell, uTime, uOpacity, uIntro, uHold, uRim, uBust; uniform vec2 uFrom;
  uniform float uBg, uLightTheme;
  uniform vec3 uDeep, uLight, uRimColor, uBgNavy, uBgBlue, uBgWhite, uBgPale, uBgInk;
  varying vec2 vUv;
  // the stadium: blurred, tinted to the palette (as behind Solutions), faded at the edges
  vec4 stadium() {
    vec4 b = texture2D(tBg, vUv);
    float l = pow(clamp(dot(b.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.1 / max(b.a, 1e-3), 0.0, 1.0), 1.6); // darker than behind Solutions: the pitch stays navy
    vec3 dark = l < 0.5 ? mix(uBgNavy, uBgBlue, l * 2.0) : mix(uBgBlue, uBgWhite, l * 2.0 - 1.0);
    vec3 c = mix(dark, mix(uBgPale, uBgInk, l), uLightTheme);
    float v = 1.0 - smoothstep(0.38, 0.8, length((vUv - vec2(0.5, 0.55)) * vec2(1.15, 1.4)));
    float a = b.a * uBg * v;
    return vec4(c * a, a);
  }
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  float bayer(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); } // 8x8 ordered dither, 0..1
  void main() {
    vec2 px = vUv * uRes;
    vec2 cell = floor(px / uCell);
    vec2 cUv = (cell + 0.5) * uCell / uRes;
    vec4 sh = texture2D(tShade, cUv);
    float cover = step(0.02, sh.a);
    float lum = clamp(dot(sh.rgb, vec3(0.2126, 0.7152, 0.0722)) * 2.8, 0.0, 1.0); // dark jackets: lifted
    lum = (${FLOOR.toFixed(2)} + ${(1 - FLOOR).toFixed(2)} * pow(lum, 0.8)) * sh.a; // the bust's chest: fewer dots
    // the particles: a round dot in each cell whose shade beats its threshold (a slow shimmer keeps them alive)
    float t = bayer(cell);
    float shimmer = 0.05 * sin(uTime * 1.6 + cell.x * 0.37 + cell.y * 0.53);
    float on = step(t, lum + shimmer) * cover;
    vec2 f = fract(px / uCell) - 0.5;
    float r = length(f);
    float dotA = (1.0 - smoothstep(0.3, 0.46, r)) * on;
    vec3 dotC = mix(uDeep, uLight, lum);
    // they appear from the middle out
    float spread = length((cUv - 0.5) * vec2(uRes.x / uRes.y, 1.0));
    float appear = step(spread * 0.9 + bayer(cell + vec2(3.0, 5.0)) * 0.3, uIntro * 1.25);
    dotA *= appear;
    vec4 col = vec4(dotC * dotA, dotA);
    // the veil: where the pointer has been, cells turn rim blue, then the real colours, in Bayer order
    float shown = clamp(texture2D(tMask, cUv).r * uHold, 0.0, 1.0);
    // the hovered bust (and its crown): its dots clear from the pointer outwards, slowly, over the whole of it
    if (uBust > 0.0) {
      float d = length((cUv - uFrom) * vec2(uRes.x / uRes.y, 1.0));
      shown = max(shown, texture2D(tBust, cUv).r * clamp((uBust * ${BUST_REACH.toFixed(2)} - d) / 0.14 + 0.15, 0.0, 1.0));
    }
    float low = bayer(cell.yx) * (1.0 - uRim);
    vec4 real = texture2D(tReal, vUv);
    if (shown > low + uRim) col = vec4(real.rgb * real.a, real.a);
    else if (shown > low && cover > 0.5) col = vec4(uRimColor * dotA, dotA);
    col += stadium() * (1.0 - col.a); // the stadium behind
    col *= uOpacity;
    gl_FragColor = col;
    #include <colorspace_fragment>
  }`;

export function createLoyaltyFan(stage, { reduced }) {
  const host = document.querySelector('[data-gl="loyalty"]');
  if (!host) return null;
  const scene3 = host.closest('.rscene');
  const { renderer } = stage;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 400);
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-1.5, 2, 2.5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd6ff, 0.6); fill.position.set(2, 0.5, 1.5); scene.add(fill);
  const rimL = new THREE.DirectionalLight(0xffffff, 2.2); rimL.position.set(0.5, 1.5, -2.5); scene.add(rimL);
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));

  // pivot: where the turn happens (at the front fan, set by the layout); world: everything, offset back from it
  const pivot = new THREE.Group();
  scene.add(pivot);
  const world = new THREE.Group();
  pivot.add(world);
  const fans = []; // { mesh, shade, real, home: Vector3 }
  // the crown: in the fans' scene (so it is dithered like them), shown while the bust is hovered
  const crownShade = new THREE.MeshStandardMaterial({ color: 0xf0d79a, roughness: 0.45, metalness: 0, transparent: true, opacity: 0 });
  const ray = new THREE.Raycaster(); let crownK = 0, crownHot = false, crownT = 0;
  let box = null, ready = false, loading = false, grid = null, ground = 0, fanH = 1, bust = null;
  // the bust's materials fade out towards the cut at the chest (alpha by height in its own space)
  const fadeOut = (m, y0, y1) => {
    m.transparent = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFadeY = { value: new THREE.Vector2(y0, y1) };
      sh.vertexShader = `varying float vFadeY;
${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFadeY = position.y;')}`;
      sh.fragmentShader = `uniform vec2 uFadeY; varying float vFadeY;
${sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= smoothstep(uFadeY.x, uFadeY.y, vFadeY);')}`;
    };
    return m;
  };
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync('/revenue/loyalty/rally-fans.glb');
      const meshes = [];
      gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
      meshes.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      // each fan around its own centre, so the row and the 2 x 2 grid can place them
      meshes.forEach((mesh, i) => {
        const src = mesh.material;
        const c = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
        mesh.updateWorldMatrix(true, false);
        mesh.geometry.applyMatrix4(mesh.matrixWorld); // bake the node offset (each fan's origin sits at its centre)
        mesh.geometry.translate(-c.x, -c.y, -c.z);
        mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
        const holder = new THREE.Group();
        holder.add(mesh);
        world.add(holder);
        fans.push({
          mesh, holder, home: c,
          shade: new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.75, metalness: 0, envMap: env, envMapIntensity: 0.25 }),
          real: new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.55, metalness: 0, envMap: env, envMapIntensity: 0.7 }),
        });
      });
      fans.forEach((f) => f.mesh.geometry.computeBoundingBox());
      fanH = Math.max(...fans.map((f) => f.mesh.geometry.boundingBox.max.y - f.mesh.geometry.boundingBox.min.y));
      try {
        const b = await new GLTFLoader().loadAsync('/revenue/loyalty/fan-bust.glb');
        let mesh = null;
        b.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
        mesh.updateWorldMatrix(true, false);
        mesh.geometry.applyMatrix4(mesh.matrixWorld);
        mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
        mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox, src = mesh.material;
        const y0 = bb.min.y, y1 = bb.min.y + (bb.max.y - bb.min.y) * BUST_FADE;
        const holder = new THREE.Group();
        holder.add(mesh);
        holder.scale.setScalar((BUST_H * fanH) / BUST_TALL);
        world.add(holder);
        bust = {
          mesh, holder, fadeTop: y1,
          shade: fadeOut(new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: 0.75, metalness: 0, envMap: env, envMapIntensity: 0.25 }), y0, y1),
          real: fadeOut(new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: 0.55, metalness: 0, envMap: env, envMapIntensity: 0.7 }), y0, y1),
        };
        // the crown sits on the top of his head: the head's top from the highest vertices
        const p = mesh.geometry.attributes.position, top = bb.max.y, near = (bb.max.y - bb.min.y) * 0.1;
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let k = 0; k < p.count; k++) { if (p.getY(k) < top - near) continue; x0 = Math.min(x0, p.getX(k)); x1 = Math.max(x1, p.getX(k)); z0 = Math.min(z0, p.getZ(k)); z1 = Math.max(z1, p.getZ(k)); }
        const R = (Math.max(x1 - x0, z1 - z0) / 2) * CROWN.size, H = R * 0.95;
        const cr = makeCrown(R, H, env);
        cr.group.position.set((x0 + x1) / 2, top - H * 0.62, (z0 + z1) / 2);
        cr.group.rotation.x = 0.12;                    // tipped a touch towards us
        cr.group.visible = false;
        holder.add(cr.group);
        const meshes = []; cr.group.traverse((o) => { if (o.isMesh) meshes.push({ o, real: o.material }); });
        cr.mats.forEach((m) => { m.transparent = false; m.opacity = 1; });
        bust.crown = { ...cr, meshes, H, top: top + H * 1.15 };
      } catch (e) {
        if (import.meta.env.DEV) console.warn('loyalty bust', e);
      }
      ready = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('loyalty fan', e);
      host.classList.add('is-failed');
    }
  };
  // the stadium: its own scene (lit as behind Solutions), turned and tilted with the fans' pivot, the pitch at their feet
  const bgScene = new THREE.Scene();
  bgScene.add(new THREE.HemisphereLight(0xb8d4ff, 0x0a1020, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 6, 3); bgScene.add(sun);
  const bgPivot = new THREE.Group(); bgScene.add(bgPivot);
  const bgWorld = new THREE.Group(); bgPivot.add(bgWorld);
  const ground3 = new THREE.Group(); bgWorld.add(ground3); // follows the fans' feet (layout)
  let stadiumReady = false, stLoading = false;
  // soft contact shadows under each fan, on the pitch (blurred with it)
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const shadows = [];
  const loadStadium = async () => {
    if (stLoading) return;
    stLoading = true;
    try {
      const st = await loadStadiumModel();   // fans: no, players: no (asked for)
      // the stadium's LED boards and ribbons glow far brighter than the old model's: dimmed here (own copies of its materials)
      const dim = new Map();
      st.traverse((o) => {
        if (!o.isMesh || !o.material?.emissive) return;
        if (!dim.has(o.material)) { const m = o.material.clone(); m.emissiveIntensity *= LED_DIM; dim.set(o.material, m); }
        o.material = dim.get(o.material);
      });
      st.scale.setScalar(ST_SCALE);
      st.rotation.y = ST_TURN;
      const spot = new THREE.Vector3(ST_SPOT[0], ST_TURF, ST_SPOT[1]).multiplyScalar(ST_SCALE).applyAxisAngle(new THREE.Vector3(0, 1, 0), ST_TURN);
      st.position.copy(spot).negate(); // the spot at the origin of ground3 (the fans' feet)
      ground3.add(st);
      stadiumReady = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('loyalty stadium', e);
    }
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); loadStadium(); } }, { rootMargin: '150% 0px' }).observe(host);

  // offscreen passes: the shaded fans (for the dither), the fans in colour, and the reveal mask (ping-pong)
  const opts = { samples: 4, type: THREE.HalfFloatType };
  const rtShade = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  const rtReal = new THREE.WebGLRenderTarget(2, 2, opts);
  const maskRT = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }));
  const mask = quad(MASK_FRAG, {
    tPrev: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uFrom: { value: new THREE.Vector2() }, uTo: { value: new THREE.Vector2() },
    uRadius: { value: RADIUS }, uSoft: { value: SOFT }, uStrength: { value: 0 }, uFade: { value: 1 }, uHold: { value: HOLD },
  });
  const bustRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true });   // where the bust is (white), at half size
  const bustWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  let bustK = 0; const from = new THREE.Vector2(0.5, 0.6);
  const bgRT = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }));
  const blur = quad(BLUR_FRAG, { tSrc: { value: null }, uStep: { value: new THREE.Vector2() } });
  const view = quad(VIEW_FRAG, {
    tShade: { value: rtShade.texture }, tReal: { value: rtReal.texture }, tMask: { value: maskRT[0].texture }, tBg: { value: bgRT[0].texture }, tBust: { value: bustRT.texture }, uBust: { value: 0 }, uFrom: { value: from },
    uBg: { value: 0 }, uLightTheme: { value: 0 },
    uBgNavy: { value: new THREE.Color(0x02081c) }, uBgBlue: { value: new THREE.Color(0x007bff) }, uBgWhite: { value: new THREE.Color(0xd9edff) },
    uBgPale: { value: new THREE.Color(0x8cadd9) }, uBgInk: { value: new THREE.Color(0x0061d9) },
    uRes: { value: new THREE.Vector2(1, 1) }, uCell: { value: CELL }, uTime: { value: 0 }, uOpacity: { value: 0 }, uIntro: { value: 0 },
    uHold: { value: HOLD }, uRim: { value: RIM },
    uDeep: { value: new THREE.Color(0x0a3f9e) }, uLight: { value: new THREE.Color(0x5aaeff) }, uRimColor: { value: new THREE.Color(0x9fd0ff) },
  });
  view.m.transparent = true; view.m.premultipliedAlpha = true;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // the pointer: the brush for the mask, and the parallax
  const ptr = { x: 0, y: 0, in: false, fresh: true, nx: 0, ny: 0 };
  const brush = { x: 0, y: 0, px: 0, py: 0 };
  const par = { x: 0, y: 0 };
  let presence = 0;
  const loyal = host.closest('.loyal');
  const move = (e) => {
    const r = host.getBoundingClientRect();
    ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
    ptr.nx = (ptr.x / r.width) * 2 - 1; ptr.ny = (ptr.y / r.height) * 2 - 1;
    if (!ptr.in) { ptr.in = true; ptr.fresh = true; }
    loyal?.classList.add('is-touched');
  };
  host.addEventListener('pointermove', move, { passive: true });
  host.addEventListener('pointerenter', move, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.in = false; ptr.nx = ptr.ny = 0; });

  if (import.meta.env.DEV) window.__loyal = () => ({ bust: +bustK.toFixed(2), crown: +crownK.toFixed(2), hot: crownHot, in: ptr.in });
  let rect = null, visible = false, time = 0, fade = 0, intro = 0, lastDt = 0.016;
  return {
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = ready && rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (!visible) return;
      time += dt; lastDt = dt;
      fade += (1 - fade) * Math.min(1, dt * 3);
      if (op > 0.5) intro = Math.min(1, intro + dt / INTRO);
      view.m.uniforms.uOpacity.value = op * fade;
      view.m.uniforms.uBg.value = stadiumReady ? BG_OPACITY * (reduced ? 1 : view.m.uniforms.uIntro.value) : 0;
      view.m.uniforms.uLightTheme.value = theme.light;
      view.m.uniforms.uIntro.value = reduced ? 1 : 1 - Math.pow(1 - intro, 2);
      view.m.uniforms.uTime.value = reduced ? 0 : time;
      // brush (as DitherVeil): presence eases in and out, the brush trails the pointer a touch
      presence += ((ptr.in ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.16));
      if (ptr.fresh) { brush.x = brush.px = ptr.x; brush.y = brush.py = ptr.y; ptr.fresh = false; }
      else { const k = 1 - Math.exp(-dt / 0.035); brush.x += (ptr.x - brush.x) * k; brush.y += (ptr.y - brush.y) * k; }
      // parallax: the fan turns a little towards the pointer
      const pk = 1 - Math.exp(-dt * (reduced ? 60 : PAR_EASE));
      par.x += (ptr.nx - par.x) * pk; par.y += (ptr.ny - par.y) * pk;
      const idle = reduced ? 0 : Math.sin(time * 0.5) * PAR_IDLE;
      pivot.rotation.set(par.y * PAR_PITCH, par.x * PAR_YAW + idle, 0);
      bgPivot.rotation.copy(pivot.rotation);
      // layout: the four stand back, two each side, near and far (SPOTS), feet on the ground (y = 0); the bust in the
      // middle, in front
      camera.aspect = rect.width / rect.height;
      const wantGrid = camera.aspect < 1.3;
      if (wantGrid !== grid) {
        grid = wantGrid;
        const spots = grid ? SPOTS_NARROW : SPOTS;
        fans.forEach((f, i) => {
          const [x, z, yaw] = spots[i];
          f.holder.position.set(x * fanH, -f.mesh.geometry.boundingBox.min.y, z * fanH);
          f.holder.rotation.y = yaw;
        });
        if (bust) {
          bust.holder.position.set(0, -BUST_FEET * bust.holder.scale.y, (grid ? BUST_Z_NARROW : BUST_Z) * fanH);
          bust.holder.rotation.y = 0;
        }
        box = new THREE.Box3();
        fans.forEach((f) => { f.holder.updateMatrix(); box.union(f.mesh.geometry.boundingBox.clone().applyMatrix4(f.holder.matrix)); });
        ground = 0;
        // turn around the front fan
        const pz = bust ? bust.holder.position.z : 0;
        pivot.position.set(0, 0, pz); world.position.set(0, 0, -pz);
        bgPivot.position.copy(pivot.position); bgWorld.position.copy(world.position);
        // the pitch at their feet, a soft shadow under each
        ground3.position.set(0, ground, 0);
        shadows.forEach((m) => ground3.remove(m)); shadows.length = 0;
        fans.forEach((f) => {
          f.mesh.geometry.computeBoundingBox(); f.holder.updateMatrix();
          const b = f.mesh.geometry.boundingBox.clone().applyMatrix4(f.holder.matrix); // in the pivot's space, as ground3
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
          m.rotation.x = -Math.PI / 2;
          m.scale.set((b.max.x - b.min.x) * 0.75, (b.max.z - b.min.z) * 2.4 + 0.15, 1);
          m.position.set((b.min.x + b.max.x) / 2, 0.004, (b.min.z + b.max.z) / 2);
          m.renderOrder = 1;
          ground3.add(m); shadows.push(m);
        });
      }
      // framing: the camera stands CAM_H fan heights up, looking level (so the horizon is its height), and the view is
      // shifted down onto the fans (lens shift: verticals stay vertical). Distance and shift come from the fans' outline
      // as the camera sees it (their box corners projected), so the group fills the frame (room below for the hint)
      // whatever its depth. It drifts the other way for depth
      // (framed from the rest pose, so the camera does not zoom as they turn)
      const turn = pivot.rotation.clone();
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld(true);
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const camX = -par.x * PAR_DRIFT, camY = ground + fanH * (grid ? CAM_H_NARROW : CAM_H) + par.y * PAR_DRIFT * 0.5;
      const corners = [];
      fans.forEach((f) => {
        const bb = f.mesh.geometry.boundingBox;
        for (let k = 0; k < 8; k++) corners.push(new THREE.Vector3(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(f.mesh.matrixWorld));
      });
      if (bust) {
        const bb = bust.mesh.geometry.boundingBox;
        for (let k = 0; k < 8; k++) corners.push(new THREE.Vector3(k & 1 ? bb.max.x : bb.min.x, k & 2 ? (bust.crown ? bust.crown.top : bb.max.y) : bust.fadeTop, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(bust.mesh.matrixWorld));
      }
      // the distance at which the outline just fits: bisection (the outline shrinks as the camera backs off)
      let y0 = 0, y1 = 0;
      const fit = (D) => {
        let x0 = 1e9, x1 = -1e9; y0 = 1e9; y1 = -1e9;
        corners.forEach((q) => {
          const d = D - q.z, nx = (q.x - camX) / (d * tan * camera.aspect), ny = (q.y - camY) / (d * tan);
          x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny);
        });
        return Math.max((y1 - y0) / 1.7, (x1 - x0) / (grid ? 1.75 : 1.72));
      };
      const nearZ = Math.max(...corners.map((q) => q.z));
      let lo = nearZ + 0.05, hi = nearZ + 200;
      for (let it = 0; it < 32; it++) { const mid = (lo + hi) / 2; if (fit(mid) > 1) lo = mid; else hi = mid; }
      const dist = hi;
      fit(dist);
      pivot.rotation.copy(turn);
      pivot.updateMatrixWorld(true);
      camera.position.set(camX, camY, dist);
      camera.lookAt(camX, camY, 0);
      camera.updateProjectionMatrix();
      // lens shift: the outline's middle a touch above the frame's
      const shift = 0.04 - (y0 + y1) / 2;
      camera.projectionMatrix.elements[9] = -shift; // ndc.y = ... - e9
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      // hovering the bust: its reveal spreads from the pointer, and the crown comes in dots
      if (bust?.crown) {
        let hit = false;
        if (ptr.in) {
          ray.setFromCamera(new THREE.Vector2(ptr.nx, -ptr.ny), camera);
          hit = ray.intersectObjects(bust.crown.group.visible ? [bust.mesh, bust.crown.group] : [bust.mesh], true).length > 0;
        }
        if (hit) crownT = time;
        crownHot = hit || time - crownT < 0.25;
        if (hit && rect) {                              // the spread's centre follows the pointer
          const fx = ptr.x / rect.width, fy = 1 - ptr.y / rect.height, k = bustK < 0.02 ? 1 : 1 - Math.exp(-dt / 0.25);
          from.x += (fx - from.x) * k; from.y += (fy - from.y) * k;
        }
        bustK = crownHot ? Math.min(1, bustK + dt / (reduced ? 0.2 : BUST_IN)) : Math.max(0, bustK - dt / (reduced ? 0.2 : BUST_OUT));
        crownK = crownHot ? Math.min(1, crownK + dt / (reduced ? 0.15 : CROWN.in)) : Math.max(0, crownK - dt / (reduced ? 0.15 : CROWN.out));
        bust.crown.group.visible = crownK > 0.001;
        crownShade.opacity = crownK;
      }
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(1, Math.round(w * size.dpr)), ph = Math.max(1, Math.round(h * size.dpr));
      if (rtShade.width !== pw || rtShade.height !== ph) { rtShade.setSize(pw, ph); rtReal.setSize(pw, ph); }
      const mw = Math.max(2, Math.round(w * MASK_SCALE)), mh = Math.max(2, Math.round(h * MASK_SCALE));
      if (maskRT[0].width !== mw || maskRT[0].height !== mh) maskRT.forEach((t) => { t.setSize(mw, mh); r.setRenderTarget(t); r.setClearColor(0x000000, 1); r.clear(); });
      r.setClearColor(0x000000, 0);
      // the shaded fans and the fans in colour
      scene.environment = null;
      fans.forEach((f) => { f.mesh.material = f.shade; });
      if (bust) bust.mesh.material = bust.shade;
      bust?.crown?.meshes.forEach((c) => { c.o.material = crownShade; });   // the crown fades in as dots
      r.setRenderTarget(rtShade); r.clear(); r.render(scene, camera);
      scene.environment = env;
      fans.forEach((f) => { f.mesh.material = f.real; });
      if (bust) bust.mesh.material = bust.real; // all five reveal their real colours (the crown, gold)
      bust?.crown?.meshes.forEach((c) => { c.o.material = c.real; });
      r.setRenderTarget(rtReal); r.clear(); r.render(scene, camera);
      // where the bust is, for its slow reveal (only while it is hovered or fading back)
      view.m.uniforms.uBust.value = bust ? bustK * bustK * (3 - 2 * bustK) : 0;
      if (bust && bustK > 0) {
        const bw = Math.max(2, Math.round(pw / 2)), bh = Math.max(2, Math.round(ph / 2));
        if (bustRT.width !== bw || bustRT.height !== bh) bustRT.setSize(bw, bh);
        fans.forEach((f) => { f.mesh.visible = false; });
        scene.overrideMaterial = bustWhite;             // the bust and its crown, white
        r.setRenderTarget(bustRT); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, camera); r.setClearColor(0x000000, 0);
        scene.overrideMaterial = null; fans.forEach((f) => { f.mesh.visible = true; });
      }
      // the stadium, at half size, lightly blurred: out of focus behind the fans
      if (stadiumReady) {
        const bw = Math.max(2, Math.round(pw * BG_RES)), bh = Math.max(2, Math.round(ph * BG_RES));
        if (bgRT[0].width !== bw || bgRT[0].height !== bh) bgRT.forEach((t) => t.setSize(bw, bh));
        r.setRenderTarget(bgRT[0]); r.clear(); r.render(bgScene, camera);
        const b = blur.m.uniforms, k = BG_BLUR * (w < 600 ? 0.7 : 1);
        for (let i = 0; i < BG_PASSES; i++) {
          b.tSrc.value = bgRT[0].texture; b.uStep.value.set(k / bw, 0); r.setRenderTarget(bgRT[1]); r.render(blur.scene, ortho);
          b.tSrc.value = bgRT[1].texture; b.uStep.value.set(0, k / bh); r.setRenderTarget(bgRT[0]); r.render(blur.scene, ortho);
        }
      }
      // the mask: last frame's trail faded, plus the brush stroke
      const u = mask.m.uniforms;
      u.tPrev.value = maskRT[0].texture;
      u.uSize.value.set(w, h);
      u.uFrom.value.set(brush.px, brush.py); u.uTo.value.set(brush.x, brush.y);
      u.uRadius.value = RADIUS * (0.45 + 0.55 * presence);
      u.uStrength.value = presence;
      u.uFade.value = lastDt / LINGER;
      r.setRenderTarget(maskRT[1]); r.render(mask.scene, ortho);
      maskRT.reverse();
      brush.px = brush.x; brush.py = brush.y;
      // composite
      const v = view.m.uniforms;
      v.tMask.value = maskRT[0].texture;
      v.uRes.value.set(pw, ph);
      // finer dots on small hosts (phones), so each fan still reads
      v.uCell.value = Math.max(2, Math.round((w < 600 ? CELL * 0.8 : CELL) * size.dpr));
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(view.scene, ortho);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
