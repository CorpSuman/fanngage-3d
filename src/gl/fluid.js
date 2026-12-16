// Cursor trail (pcmp style): a cheap fluid at quarter resolution. One ping-pong texture holds velocity (rg) and ink
// (b); each frame both are advected by the velocity plus a little curl noise, decay, and the pointer splats into
// them. The ink is drawn under the page as a soft Ngage Blue smoke (white on the blue chapter).
import * as THREE from 'three';
import { pointer } from '../ui/cursor.js';
import { theme } from '../ui/theme.js';

const QUAD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SIM = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uMouse;     // uv
uniform vec2 uForce;     // uv per frame
uniform float uAspect;
uniform float uTime;
uniform float uSplat;
uniform float uDecay;
uniform float uRadius;
vec2 curl(vec2 p) {
  float e = 0.02;
  float n1 = sin(p.y * 5.0 + uTime * 0.6) + cos(p.x * 4.0 - uTime * 0.4);
  float n2 = sin((p.y + e) * 5.0 + uTime * 0.6) + cos(p.x * 4.0 - uTime * 0.4);
  float n3 = sin(p.y * 5.0 + uTime * 0.6) + cos((p.x + e) * 4.0 - uTime * 0.4);
  return vec2(n2 - n1, -(n3 - n1)) / e;
}
void main() {
  vec4 here = texture2D(uPrev, vUv);
  vec2 vel = here.rg + curl(vUv * vec2(uAspect, 1.0)) * 0.00004;
  vec4 prev = texture2D(uPrev, vUv - vel);
  vec2 v = prev.rg * 0.955;
  float ink = prev.b * uDecay;
  vec2 d = vUv - uMouse;
  d.x *= uAspect;
  float g = exp(-dot(d, d) / uRadius) * uSplat;
  v += uForce * g * 0.9;
  ink += g * min(1.0, length(uForce) * 45.0);
  gl_FragColor = vec4(v, min(ink, 1.2), 1.0);
}`;
const SHOW = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec3 uColor;
uniform float uStrength;
void main() {
  float ink = texture2D(uTex, vUv).b;
  float a = smoothstep(0.0, 1.0, ink) * uStrength;
  gl_FragColor = vec4(uColor, a);
}`;

export function createFluid(stage) {
  const { renderer } = stage;
  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let a = new THREE.WebGLRenderTarget(4, 4, opts);
  let b = new THREE.WebGLRenderTarget(4, 4, opts);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const simMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: SIM,
    uniforms: { uPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(-1, -1) }, uForce: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uTime: { value: 0 }, uSplat: { value: 0 }, uDecay: { value: 0.962 }, uRadius: { value: 0.0022 } },
    depthTest: false, depthWrite: false,
  });
  const showMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: SHOW,
    uniforms: { uTex: { value: null }, uColor: { value: new THREE.Vector3(0, 0.482, 1) }, uStrength: { value: 0.34 } },
    transparent: true, depthTest: false, depthWrite: false,
  });
  const simScene = new THREE.Scene();
  simScene.add(new THREE.Mesh(quad, simMat));
  const showScene = new THREE.Scene();
  showScene.add(new THREE.Mesh(quad, showMat));
  let lastX = null, lastY = null;
  const params = { hero: false };

  return {
    params,
    get texture() { return a.texture; },
    resize({ w, h }) {
      const sw = Math.max(16, Math.round(w / 4)), sh = Math.max(16, Math.round(h / 4));
      a.setSize(sw, sh); b.setSize(sw, sh);
      simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
      simMat.uniforms.uAspect.value = w / h;
    },
    update({ t, size }) {
      const u = simMat.uniforms;
      u.uTime.value = t;
      // over the hero the ink is the reveal mask: wider and slower to fade
      u.uDecay.value = params.hero ? 0.986 : 0.962;
      u.uRadius.value = params.hero ? 0.0075 : 0.0022;
      if (pointer.active) {
        const x = pointer.x / size.w, y = 1 - pointer.y / size.h;
        const fx = lastX === null ? 0 : x - lastX, fy = lastY === null ? 0 : y - lastY;
        lastX = x; lastY = y;
        u.uMouse.value.set(x, y);
        u.uForce.value.set(fx, fy);
        u.uSplat.value = Math.min(1, Math.hypot(fx, fy) * 80);
      } else {
        u.uSplat.value = 0;
        lastX = lastY = null;
      }
      u.uPrev.value = a.texture;
      renderer.setRenderTarget(b);
      renderer.render(simScene, cam);
      renderer.setRenderTarget(null);
      [a, b] = [b, a];
      showMat.uniforms.uTex.value = a.texture;
      // blue smoke on white, white smoke on the blue chapter, brighter blue at night
      const c = showMat.uniforms.uColor.value;
      c.set(0.24, 0.6, 1).lerp(new THREE.Vector3(0, 0.482, 1), theme.light);
      showMat.uniforms.uStrength.value = params.hero ? 0 : 0.5 - theme.light * 0.2; // the hero uses the ink as its reveal
    },
    renderPre(r) { r.render(showScene, cam); },
  };
}
