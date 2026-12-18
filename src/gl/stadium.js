// The stadium behind the Solutions section ("FanNgage is Redefining Clubs & Fans Connections"). The site's stadium
// (stadiumAsset.js: Ice_hockey_stadium.blend, soccer state) with its audience as instanced meshes, seen by a camera that revolves
// around it as the solutions track moves from step to step. It is background only: drawn offscreen, tinted to the
// palette (blue duotone, following the theme), faint while a solution is held and brighter only while the track
// glides to the next one, so the text and the infographics stay clear. Loaded when the section comes near.
import * as THREE from 'three';
import { theme } from '../ui/theme.js';
import { solutionsState } from '../scroll/chapters.js';
import { landState } from './hero.js';
import { chalState } from '../ui/chalScenes.js';
import { loadStadium, loadCrowd } from './stadiumAsset.js';

const BASE = 0.1, PEAK = 0.4; // opacity while a solution is held / at the middle of a transition
const TURN = Math.PI * 1.5;    // how far the camera revolves over the whole section
const A0 = -1.2;               // where it starts: near the landed Challenges view (from -x), so the dive from there turns only a little
// The hand-over from the Challenges: the stadium that landed there (hero.js, rendered in Blender) is this same model, so as
// the Solutions section comes up this camera starts exactly where the Blender one ended (StadiumCam frame 40 in
// FanNgage_Scene.blend: Blender (x, y, z) is (x, -z, y) here), with its lens and its frame placed where the hero shows it,
// while the hero's picture fades out over it; then it dives down into the bowl to the Solutions camera, the projection
// easing to this camera's own and the look easing into the Solutions blue at its faint opacity
// The landed frame (public/hero/seq/s_90) is rendered from Ice_hockey_stadium.blend by scratchpad render_seq.py: its end
// key el 20, az -90, dist 17.6 round the aim (0, 0, 0.1), lens 50 on a 36 mm sensor over a 2812 x 1380 frame, no shift, the
// stadium scaled 0.0243 and lowered 0.114. Here it is scaled ST_K and its grass at ST_Y, so a Blender point W is
// R * (W.x, W.z + 0.114, -W.y) + (0, ST_Y, 0) with R = ST_K / 0.0243 (a uniform scale: angles and the lens stay the same)
const LAND_CAM = { el: 20, az: -90, dist: 17.6, lens: 50, aim: [0, 0, 0.1], k: 0.0243, z: -0.114 };
const fromBlender = (w) => {
  const R = 0.0266 / LAND_CAM.k;               // ST_K (declared below) / the render's scale
  return new THREE.Vector3(R * w[0], R * (w[2] - LAND_CAM.z) - 0.1144, -R * w[1]);
};
const LAND_AIM = fromBlender(LAND_CAM.aim);
const LAND_POS = (() => {
  const el = (LAND_CAM.el * Math.PI) / 180, az = (LAND_CAM.az * Math.PI) / 180, d = LAND_CAM.dist, A = LAND_CAM.aim;
  return fromBlender([A[0] + d * Math.cos(el) * Math.sin(az), A[1] - d * Math.cos(el) * Math.cos(az), A[2] + d * Math.sin(el)]);
})();
const LAND_A = LAND_CAM.lens / 18, LAND_C = LAND_CAM.lens / (18 * 1380 / 2812); // the lens over the full 2812 x 1380 frame
// the floodlight lamps and the roof's LED rim glow far brighter live than in the render (where they read dim): held at these
// shares of their own strength while it stands in for the landed frame, back to full as it dives (shared materials:
// set for this render only and put back after)
const LAND_LIGHTS = { M_Floodlight_Lamp: [0.08, 0], M_Roof_LED_Rim: [1, 0.1] };   // [colour, glow] (the lamps unlit are white too)
const DIVE0 = 0.46;            // share of the hand-over before the camera moves: the picture has turned into this one by then
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// mowing stripes for the pitch (a tiny canvas, repeated along the length)
let stripeTex = null;
function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#d8d8d8' : '#ffffff'; x.fillRect(0, i * 4, 4, 4); }
  stripeTex = new THREE.CanvasTexture(c);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.magFilter = THREE.NearestFilter;
  return stripeTex;
}

// the stadium as one group: the site's stadium in its soccer state (stadiumAsset.js, from Ice_hockey_stadium.blend), in the
// old model's units (it was 1 = about 37.6 m: the new pitch and stands land within 1% of the old ones, so the sections'
// cameras keep their framing), turned so the pitch runs along z, its grass at y -0.112. No players; the audience only
// where it is asked for (`crowd`: Solutions and Sponsorships). Loaded once per variant; each caller gets its own copy sharing
// geometry and materials. Also used by Sponsorships, Digital Channels and Loyalty
export const ST_K = 0.0266, ST_Y = -0.1144;
const models = {};
export function loadStadiumModel({ crowd = false } = {}) {
  const key = crowd ? 'crowd' : 'plain';
  models[key] ??= (async () => {
    const [st, cr] = await Promise.all([loadStadium('soccer'), crowd ? loadCrowd() : null]);
    const inner = new THREE.Group();
    inner.add(st); if (cr) inner.add(cr);
    inner.scale.setScalar(ST_K); inner.rotation.y = Math.PI / 2; inner.position.y = ST_Y;
    const group = new THREE.Group(); group.add(inner);
    return group;
  })();
  return models[key].then((g) => g.clone());
}

// the roof canopy the hero's stadium has (built in Blender for its render, FanNgage_Scene.blend: objects roof and roofLight),
// so the two are the same stadium: a superellipse ring over the stands, open over the pitch, rising a little inwards, with a
// light strip along its inner edge. Blender (x, y, z) is (x, z, -y) here
function roofCanopy() {
  const sup = (a, b, th) => { const c = Math.cos(th), s = Math.sin(th); return [a * Math.sign(c) * Math.abs(c) ** 0.5, b * Math.sign(s) * Math.abs(s) ** 0.5]; };
  const SEG = 160;
  // rings: [outer a, outer b, outer z, inner a, inner b, inner z]; walls join a ring's top to the one under it
  function band(ao, bo, zo, ai, bi, zi, thick) {
    const pos = [], idx = [];
    const rows = thick ? [[ao, bo, zo], [ai, bi, zi], [ai, bi, zi - thick], [ao, bo, zo - thick]] : [[ao, bo, zo], [ai, bi, zi]];
    for (let k = 0; k < SEG; k++) {
      const th = (2 * Math.PI * k) / SEG;
      for (const [a, b, z] of rows) { const [x, y] = sup(a, b, th); pos.push(x, z, -y); }
    }
    const R = rows.length, loops = thick ? R : 1;
    for (let k = 0; k < SEG; k++) {
      const j = (k + 1) % SEG;
      for (let r = 0; r < loops; r++) {
        const r1 = (r + 1) % R;
        idx.push(k * R + r, j * R + r, j * R + r1, k * R + r, j * R + r1, k * R + r1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(band(1.9, 2.36, 0.64, 1.36, 1.82, 0.7, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0a0f18, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide })));
  group.add(new THREE.Mesh(band(1.38, 1.84, 0.705, 1.335, 1.795, 0.7, 0),
    new THREE.MeshBasicMaterial({ color: 0xdfeeff, side: THREE.DoubleSide })));
  return group;
}

export function createStadium(stage, { reduced }) {
  const section = document.querySelector('#solutions');
  if (!section) return {};
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 80);
  scene.add(new THREE.HemisphereLight(0xb8d4ff, 0x0a1020, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 6, 3); scene.add(sun);
  const flood = new THREE.PointLight(0xdfeaff, 6, 12, 1.2); flood.position.set(0, 3, 0); scene.add(flood);
  const world = new THREE.Group();
  scene.add(world);

  let loaded = false, loading = false, size = stage.size;
  const lamps = [];                                   // the floodlight lamps and the roof's LED rim (LAND_LIGHTS)
  async function load() {
    loading = true;
    try {
      world.add(await loadStadiumModel({ crowd: true }));   // fans: yes (asked for); players: no. Its own roof now (roofCanopy() unused)
      world.traverse((o) => [].concat(o.material || []).forEach((m) => { if (LAND_LIGHTS[m.name] !== undefined && !lamps.includes(m)) lamps.push(m); }));
      loaded = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('stadium', e);
    }
  }

  // offscreen, then composited full screen: duotone to the palette, faded at the edges, with the section's opacity
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture }, uOpacity: { value: 0 }, uLight: { value: 0 }, uVig: { value: 1 }, uLand: { value: new THREE.Vector4(1, 1, 0, 0) }, uChal: { value: new THREE.Vector4(-1, 0, 0, 0) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uOpacity; uniform float uLight; uniform float uVig; varying vec2 vUv;
      uniform vec4 uLand;   // landed: the Blender end frame on screen (screen NDC = k * frame NDC + t), as hero.js lands it
      uniform vec4 uChal;   // the Challenges' scene (chalScenes.js): index, strength, time, param (as hero.js's chalLook)
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      // the stadium's own frame (-1..1 across its roof), as in hero.js: screen -> full end frame -> its 1600 x 1000 crop
      const vec2 SEQ_K = vec2(2812.0 / 1600.0, 1380.0 / 1000.0);
      const vec2 ST_C = vec2(799.5 / 1600.0, 0.5), ST_H = vec2(350.0 / 1600.0, 434.5 / 1000.0), ST_PX = vec2(350.0, 434.5);
      vec2 toSl(vec2 uv) { vec2 f = ((uv * 2.0 - 1.0) - uLand.zw) / uLand.xy; vec2 q = 0.5 + (f * 0.5) * SEQ_K; return (q - ST_C) / ST_H; }
      vec2 toUv(vec2 sl) { vec2 q = ST_C + sl * ST_H; vec2 f = (q - 0.5) / SEQ_K * 2.0; return (f * uLand.xy + uLand.zw) * 0.5 + 0.5; }
      void main() {
        vec2 uv = vUv, sl = toSl(vUv);
        float ck = uChal.y; int ci = int(uChal.x + 0.5);
        if (ck > 0.001) {
          vec2 px = sl * ST_PX;
          sl = px / ST_PX; uv = toUv(sl);
        }
        vec4 c = texture2D(uTex, uv);
        float l = pow(clamp(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.25, 0.0, 1.0), 0.9);
        if (ck > 0.001) {
          float pitch = (1.0 - smoothstep(0.43, 0.47, abs(sl.x))) * (1.0 - smoothstep(0.52, 0.56, abs(sl.y)));
          vec2 rr = sl / vec2(0.72, 0.755);
          float stands = (1.0 - smoothstep(0.93, 1.02, pow(pow(abs(rr.x), 4.0) + pow(abs(rr.y), 4.0), 0.25))) * (1.0 - pitch);
          float g = 0.0, lvl = 1.0;
          if (ci == 0) g = stands * (1.0 - step(0.92, hash(floor(sl * vec2(70.0, 86.0)))));
          if (ci == 1) g = stands * 0.55;
          if (ci == 2) { float sec = floor((atan(sl.y, sl.x) + 3.14159) / 6.28318 * 18.0); float w = hash(vec2(sec, 3.0)) * 0.75; g = stands * smoothstep(w, w + 0.08, fract(uChal.z / 6.0) * 1.1); }
          if (ci == 3) { lvl = uChal.w; g = stands * (1.0 - smoothstep(0.55, 1.0, lvl)) * 0.8; }
          if (ci == 4) g = stands * 0.4;
          l = mix(l, l * 0.35, g * ck);                                           // greyed out = dark in the duotone
          l = clamp(l * mix(1.0, mix(1.0, lvl, stands), ck), 0.0, 1.0);
          float roof = 1.0 - smoothstep(0.97, 1.06, pow(pow(abs(sl.x), 4.0) + pow(abs(sl.y), 4.0), 0.25)); // the stadium, not the ground round it
          if (ci == 7) l = mix(l, 0.36, roof * ck * (0.45 + 0.45 * fbm(sl * 2.6 + vec2(uChal.z * 0.07, uChal.z * 0.02))));
          l = mix(l, 0.04, pitch * ck * 0.92);                                   // the pitch goes dark (lines too) under the caption
        }
        // dark theme: navy -> Ngage Blue -> white; light theme: pale grey-blue -> blue
        vec3 dark = l < 0.5 ? mix(vec3(0.01, 0.04, 0.12), vec3(0.0, 0.48, 1.0), l * 2.0) : mix(vec3(0.0, 0.48, 1.0), vec3(0.85, 0.93, 1.0), l * 2.0 - 1.0);
        vec3 light = mix(vec3(0.55, 0.68, 0.86), vec3(0.0, 0.38, 0.85), l);
        // the outer areas fade away: an oval vignette, wider than tall
        float v = mix(1.0, 1.0 - smoothstep(0.32, 0.78, length((vUv - 0.5) * vec2(1.25, 1.6))), uVig); // none while it takes over
        float a = c.a * uOpacity * v;
        vec3 col = mix(dark, light, uLight);
        if (ck > 0.001 && ci == 6) {
          // Scattered Digital Channels: each quarter in its own colour (the four apps: tickets, social, shop, forum), a dark seam between
          vec3 tq = sl.y > 0.0 ? (sl.x < 0.0 ? vec3(0.0, 0.48, 1.0) : vec3(0.49, 0.77, 1.0)) : (sl.x < 0.0 ? vec3(0.9, 0.93, 0.97) : vec3(0.36, 0.42, 0.52));
          float roofQ = 1.0 - smoothstep(0.97, 1.06, pow(pow(abs(sl.x), 4.0) + pow(abs(sl.y), 4.0), 0.25));
          col = mix(col, tq * (0.25 + 0.85 * l), ck * 0.8 * roofQ);
          float seam = 1.0 - smoothstep(0.006, 0.016, min(abs(sl.x), abs(sl.y)));
          col *= 1.0 - seam * ck * 0.85 * roofQ;
        }
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true,
  }));
  quad.material.blending = THREE.CustomBlending;
  quad.material.blendSrc = THREE.OneFactor;
  quad.material.blendDst = THREE.OneMinusSrcAlphaFactor;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let opacity = 0, t = 0, handover = 1, prevLanded = false;
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  // the dive: from the Blender end camera (its frame where the hero shows it) to the Solutions camera set just before;
  // the position eased round the aim point (angle, distance, height), the projection blended element by element
  const sol = new THREE.Vector3(), aim = new THREE.Vector3(), PL = new THREE.Matrix4();
  function dive(e) {
    sol.copy(camera.position);
    const ax = (rel) => Math.atan2(rel.x, rel.z);
    const lr = LAND_POS.clone().sub(LAND_AIM), sr = sol.clone().sub(aim.set(0, 0.12, 0));
    let a0 = ax(lr), a1 = ax(sr);
    if (a1 - a0 > Math.PI) a1 -= Math.PI * 2; else if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
    const r0 = Math.hypot(lr.x, lr.z), r1 = Math.hypot(sr.x, sr.z);
    const ang = a0 + (a1 - a0) * e, rad = Math.exp(Math.log(r0) + (Math.log(r1) - Math.log(r0)) * e);
    aim.lerpVectors(LAND_AIM, aim, e);
    const y = lr.y + (sr.y - lr.y) * e;
    camera.position.set(aim.x + Math.sin(ang) * rad, aim.y + y, aim.z + Math.cos(ang) * rad);
    camera.lookAt(aim);
    // the Blender lens, its frame moved and scaled to where the hero shows it: x' = kx x + tx w (w = -z)
    const pe = camera.projectionMatrix.elements, le = PL.copy(camera.projectionMatrix).elements; // keeps near/far and w = -z
    le[0] = landState.kx * LAND_A; le[4] = 0; le[8] = -landState.tx;
    le[1] = 0; le[5] = landState.ky * LAND_C; le[9] = -landState.ty;
    for (const i of [0, 5, 8, 9]) pe[i] = le[i] + (pe[i] - le[i]) * e;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  return {
    resize(s) {
      size = s;
      const k = Math.min(s.dpr, 1.5);
      rt.setSize(Math.round(s.w * k), Math.round(s.h * k));
      camera.aspect = s.w / s.h;
      camera.updateProjectionMatrix();
    },
    update({ dt }) {
      t += dt;
      const r = section.getBoundingClientRect(), vh = size.h;
      if (!loaded && !loading && r.top < vh * 2.5 && r.bottom > -vh) load();
      // in view: full while the section is pinned, fading in/out over a screen as it enters and leaves
      const vis = clamp01(Math.min((vh - r.top) / vh, r.bottom / vh));
      const { f, n } = solutionsState;
      const move = Math.sin(Math.PI * (f - Math.floor(f))); // 0 while a solution is held, 1 mid-transition
      const target = loaded ? vis * (BASE + (PEAK - BASE) * move) : 0;
      landState.liveReady = loaded ? 1 : 0;
      const landed = landState.on && loaded && !reduced;
      const hand = landed ? landState.hand : 1;
      const wasLanded = prevLanded && !landed; prevLanded = landed && hand <= 0;   // only from the landing itself, not from after the dive
      if (landed && hand <= 0) {
        // landed in the Challenges: whole, at the Blender end camera, under the hero picture (which shows it through as it
        // hands over, landState.live) with the Challenges' scenes on it
        opacity = landState.live > 0.001 ? 1 : 0;   // shown only while a challenge's scene plays (hero.js keeps the dim frames otherwise)
        handover = 0;
      } else if (hand < 1 && hand > 0) {
        const e = smooth(DIVE0, 1, hand);
        opacity = 1 + (target - 1) * e;
        handover = e;
      } else {
        if (wasLanded) opacity = 0;      // just left the landing upwards: never flash the Solutions view in its place
        opacity += (target - opacity) * Math.min(1, dt * 6);
        handover = hand <= 0 ? 0 : 1;
      }
      // the camera revolves around the stadium with the track (and drifts a little on its own)
      const a = A0 + (n > 1 ? f / (n - 1) : 0) * TURN + (reduced ? 0 : t * 0.015);
      const rad = 1 - move * 0.08, h = 1.05 + Math.sin((n > 1 ? f / (n - 1) : 0) * Math.PI) * 0.3; // inside the bowl, over the stands
      camera.position.set(Math.sin(a) * 1.55 * rad, h, Math.cos(a) * 2.0 * rad); // an oval inside the bowl's rim (it is 3.6 x 4.6)
      camera.lookAt(0, 0.12, 0);
      camera.updateProjectionMatrix();
      if (handover < 1) dive(handover);
    },
    renderPre(r) {
      if (opacity < 0.004) return;
      quad.material.uniforms.uOpacity.value = opacity;
      quad.material.uniforms.uVig.value = handover;
      quad.material.uniforms.uLight.value = theme.light;
      quad.material.uniforms.uLand.value.set(landState.kx, landState.ky, landState.tx, landState.ty);
      quad.material.uniforms.uChal.value.set(chalState.i, handover < 1 ? chalState.k * chalState.vis * (1 - handover) : 0, chalState.t, chalState.w);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      const keep = lamps.map((m) => [m.emissiveIntensity, m.color.clone()]);
      if (handover < 1) lamps.forEach((m) => {
        const [c, g] = LAND_LIGHTS[m.name], e = handover * handover;
        m.color.multiplyScalar(c + (1 - c) * e); m.emissiveIntensity *= g + (1 - g) * e;
      });
      r.render(scene, camera);
      lamps.forEach((m, i) => { m.emissiveIntensity = keep[i][0]; m.color.copy(keep[i][1]); });
      r.setRenderTarget(null);
      r.render(quadScene, quadCam);
    },
  };
}
