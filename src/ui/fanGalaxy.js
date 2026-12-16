// Revenue 08, Data Insights: the fan galaxy, drawn with the rendering pipeline of React Bits' GhostFibers (MIT + Commons Clause;
// its WebGL2 shaders and bloom, ported to plain JavaScript: no React, no new dependency; the component itself was not
// installed). Its instanced depth-of-field dots, dust, five-level bloom, vignette and grain are used as they are, with the
// code under "The galaxy" below driving them from the fan segments (REVENUE.items[7].insights in content.js: sample numbers).
// Every fan is a dot, in clusters, one per segment, in a slowly turning constellation among dust and two faint ribbons of
// fibers. At rest the dots are grey. Hovering a cluster pulls the focus onto it (the component's "focus" hover): it turns sharp
// and Ngage Blue, the blue spreading out from its heart, while the rest softens into bokeh; the Ticketing glass card opens
// over it (the share of revenue, the share of fans, the next step). Leaving lets the focus go and the blue drains back to
// grey. The pointer also tilts the scene. Touch: a tap picks a cluster and it stays until another tap. Reduced motion: still,
// the blue instant. Without WebGL2 the segments show as a plain list. Updated from the shared GSAP ticker; own canvas.
import { theme } from './theme.js';

const MAX_RENDER_DIM = 2400;
const BLOOM_LEVELS = 5;
const INTRO_SECONDS = 2.6;
const CAMERA = 7.5;
const FOV = 0.56;
const RIBBON_LENGTH = 24;
const RIBBON_TINT = [0, 0.75, 0.35];
const PLACEMENTS = [
  [0, 0, 0, 0],
  [1.9, -4.6, -0.08, 2.4],
  [-1.05, 2.0, 0.12, 4.1]
];
const RIBBON_GAIN = [1, 0.5, 0.55];
const DEG = Math.PI / 180;
const FOCAL = 1 / (2 * Math.tan(FOV / 2));

const HEADER = `#version 300 es
precision highp float;
`;

const SHAPE = `
uniform float uTime;
uniform float uTwist;
uniform float uRoll;
uniform float uWaves;
uniform float uWidth;
uniform float uRibbon;
uniform mat3 uOrient;
uniform float uScale;
uniform vec4 uPlace;
uniform float uVolume;

float hash11(float n) {
  return fract(sin(n * 91.3458) * 47453.5453);
}

vec3 centerLocal(float s) {
  float t = uTime;
  float ph = uPlace.w;
  float x = s * ${RIBBON_LENGTH.toFixed(1)};
  float y = uWaves * (0.52 * sin(x * 0.43 + t * 0.31 + ph) + 0.26 * sin(x * 0.79 - t * 0.23 + 1.3 + ph * 0.7)) + uPlace.x + x * uPlace.z;
  float z = uWaves * 0.65 * sin(x * 0.33 + t * 0.19 + 0.7 + ph * 1.3) + uPlace.y;
  return vec3(x, y, z);
}

float twistAt(float s, float layer) {
  float x = s * ${RIBBON_LENGTH.toFixed(1)};
  return uTwist * 0.483 * x + uRoll + uPlace.w * 0.6 + layer * uVolume * 0.42 + 0.5 * sin(x * 0.26 + uTime * 0.27 + uPlace.w);
}

vec3 ribbonPoint(float s, float v, float n, float layer, out vec3 normal) {
  vec3 c0 = centerLocal(s);
  vec3 c1 = centerLocal(s + 0.004);
  vec3 tangent = normalize(c1 - c0);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 n0 = normalize(up - tangent * dot(up, tangent));
  vec3 b0 = cross(tangent, n0);
  float th = twistAt(s, layer);
  vec3 across = cos(th) * n0 + sin(th) * b0;
  vec3 sheet = -sin(th) * n0 + cos(th) * b0;
  float halfWidth = uWidth * (0.78 + 0.22 * cos(s * 3.14159));
  vec3 local = c0 + across * v * halfWidth + sheet * (n + layer * uVolume * 0.16) * halfWidth;
  normal = uOrient * sheet;
  return uOrient * (local * uScale);
}
`;

const DOT_VERTEX = `${HEADER}
${SHAPE}
uniform mat4 uViewProj;
uniform vec3 uEye;
uniform vec2 uViewport;
uniform float uDpr;
uniform float uFibers;
uniform float uDots;
uniform float uFlow;
uniform float uSize;
uniform float uFocus;
uniform float uDof;
uniform float uMaxCoc;
uniform float uFocal;
uniform float uIntro;
uniform vec4 uPulse;
uniform vec4 uHover;
uniform float uPart;
uniform float uDotLength;
uniform float uSparkle;
uniform float uDepthSpread;
uniform float uGain;
uniform float uTips;
uniform float uTint;
uniform float uGradient;
uniform float uFold;

out vec2 vLocal;
out float vRadius;
out float vSegment;
out vec3 vLight;
out float vTint;

vec3 project(vec3 world, out float depth) {
  vec4 clip = uViewProj * vec4(world, 1.0);
  depth = clip.w;
  vec2 ndc = clip.xy / clip.w;
  return vec3((ndc * 0.5 + 0.5) * uViewport, clip.w);
}

vec2 part(vec2 px) {
  if (uPart <= 0.0 || uHover.w <= 0.0) return px;
  vec2 away = px - uHover.xy;
  float dist = length(away);
  float radius = uHover.z;
  float push = uPart * uHover.w * radius * 0.55 * exp(-dist * dist / (radius * radius));
  return px + away / max(dist, 1e-3) * push * smoothstep(0.0, radius * 0.25, dist);
}

void main() {
  int perFiber = int(uDots);
  int fiber = gl_InstanceID / perFiber;
  int bead = gl_InstanceID - fiber * perFiber;
  float fi = float(fiber);
  float fk = float(bead);

  float seed = hash11(fi * 1.731 + uRibbon * 17.0);
  float s = fract((fk + uFlow + seed * uDots) / uDots) - 0.5;
  float sNext = s + 1.0 / uDots;
  float layer = mod(fi, 3.0) - 1.0;
  float slot = floor(fi / 3.0);
  float perLayer = max(floor(uFibers / 3.0), 1.0);
  float v = ((slot + 0.5) / perLayer) * 2.0 - 1.0 + (hash11(fi * 3.113 + 4.0) - 0.5) * (1.6 / perLayer) + layer * 0.12 / perLayer;
  float depthOffset = (hash11(fi * 7.919 + 2.0) - 0.5) * uDepthSpread * (0.35 + 6.0 * s * s);

  vec3 normal;
  vec3 world = ribbonPoint(s, v, depthOffset, layer, normal);
  vec3 nextNormal;
  vec3 nextWorld = ribbonPoint(sNext, v, depthOffset, layer, nextNormal);

  float depth;
  vec3 p0 = project(world, depth);
  float nextDepth;
  vec3 p1 = project(nextWorld, nextDepth);
  vec2 px = part(p0.xy);
  vec2 pxNext = part(p1.xy);

  float baseRadius = max(0.5 * uSize * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr);
  float radius = baseRadius + coc;
  float spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 1.25) * pow(min(1.0, spill / radius), 2.0);

  vec3 toEye = normalize(uEye - world);
  float facing = abs(dot(normalize(normal), toEye));
  float focalPx = uViewport.y * ${FOCAL.toFixed(5)} / max(depth, 0.1);
  float widthPx = 2.0 * uWidth * uScale * focalPx;
  float stack = (widthPx * facing + 2.0 * baseRadius) / (widthPx + 2.0 * baseRadius);
  float spacingFace = length(nextWorld - world) * focalPx;
  float trail = (length(p1.xy - p0.xy) + 2.0 * baseRadius) / (spacingFace + 2.0 * baseRadius);
  float crowd = sqrt(clamp(stack * trail, 0.002, 1.0));
  float fold = pow(1.0 - facing, 6.0) * uFold;
  float endFade = smoothstep(0.5, 0.4, abs(s)) * smoothstep(1.6, 4.2, depth);
  float tipEnd = mix(0.6, 0.06 + 0.26 * hash11(fi * 9.137 + uPlace.w * 3.0), uTips);
  float tip = exp(-pow((s - tipEnd) / 0.0065, 2.0)) * uTips;
  endFade *= smoothstep(tipEnd + 0.003, tipEnd - 0.001, s);
  float appear = smoothstep(0.0, 0.12, uIntro * 1.3 - (s + 0.5) - seed * 0.12);
  float twinklePhase = hash11(fi * 13.7 + fk * 0.917 + uRibbon * 3.0);
  float twinkle = pow(max(sin(uTime * (1.2 + 2.6 * twinklePhase) * 3.0 + twinklePhase * 61.0), 0.0), 36.0) * uSparkle * (1.0 - 0.85 * uDotLength);
  float pulseGap = abs(s - uPulse.x) - uPulse.y * 0.42;
  float pulse = uPulse.z * exp(-pulseGap * pulseGap / 0.0018) * (abs(uPulse.w - uRibbon) < 0.5 ? 1.0 : 0.35);
  float strength = mix(0.45, 1.0, hash11(fi * 5.37 + 1.0)) * mix(1.0, 0.72, abs(layer) * uVolume);
  float intensity = energy * crowd * strength * endFade * appear * 0.8 * uGain * (1.0 + fold * 7.0 + twinkle * 5.0 + pulse * 4.0 + tip * 7.0);
  float highlight = clamp(fold * 0.55 + twinkle + pulse + tip, 0.0, 1.0);

  vec2 segment = (pxNext - px) * uDotLength;
  float segmentLength = length(segment);
  intensity *= mix(1.0, (2.0 * radius) / (segmentLength + 2.0 * radius) * 1.6, uDotLength);
  vec2 axis = segmentLength > 1e-3 ? segment / segmentLength : vec2(1.0, 0.0);
  vec2 perp = vec2(-axis.y, axis.x);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0);
  float along = mix(-radius, segmentLength + radius, corner.x);
  float across = mix(-radius, radius, corner.y);
  vec2 position = px + axis * along + perp * across;

  vLocal = vec2(along, across);
  vRadius = radius;
  vSegment = segmentLength;
  vLight = vec3(intensity, highlight, coc / max(radius, 1e-3));
  float depthTint = clamp(uTint + smoothstep(uFocus, uFocus + 5.0, depth) * 0.5, 0.0, 1.0);
  vTint = uGradient < 0.5 ? depthTint : uGradient < 1.5 ? smoothstep(-0.42, 0.42, s) : clamp(v * 0.5 + 0.5, 0.0, 1.0);
  if (intensity < 0.0005) position = vec2(-1e4);
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;

const DUST_VERTEX = `${HEADER}
uniform mat4 uViewProj;
uniform vec2 uViewport;
uniform float uDpr;
uniform float uTime;
uniform float uSize;
uniform float uFocus;
uniform float uDof;
uniform float uMaxCoc;
uniform float uFocal;
uniform float uIntro;
uniform float uSparkle;
uniform float uScale;
uniform float uGradient;
uniform float uGain;

out vec2 vLocal;
out float vRadius;
out float vSegment;
out vec3 vLight;
out float vTint;

float hash11(float n) {
  return fract(sin(n * 91.3458) * 47453.5453);
}

void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash11(id * 1.37 + 0.3), hash11(id * 2.91 + 1.7), hash11(id * 4.17 + 2.9));
  vec3 box = vec3(9.0, 5.4, 6.0);
  vec3 p = (seed - 0.5) * box;
  p.z -= 0.6;
  p += 0.18 * vec3(sin(uTime * 0.21 + seed.x * 40.0), sin(uTime * 0.17 + seed.y * 40.0), sin(uTime * 0.13 + seed.z * 40.0));
  p *= mix(1.0, uScale, 0.5);
  vec4 clip = uViewProj * vec4(p, 1.0);
  float depth = clip.w;
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uViewport;
  float size = uSize * mix(0.5, 1.4, hash11(id * 7.7));
  float baseRadius = max(0.5 * size * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr * 1.6);
  float radius = baseRadius + coc;
  float spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 0.9) * pow(min(1.0, spill / radius), 2.0);
  float twinkle = pow(max(sin(uTime * (0.8 + 1.6 * seed.y) * 2.0 + seed.z * 50.0), 0.0), 8.0);
  float intensity = energy * (0.35 + 0.65 * twinkle) * mix(0.4, 1.0, seed.x) * smoothstep(0.3, 1.0, uIntro) * (depth > 0.2 ? 1.0 : 0.0);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0) * 2.0 - 1.0;
  vec2 position = px + corner * radius;
  vLocal = corner * radius;
  vRadius = radius;
  vSegment = 0.0;
  vLight = vec3(intensity * 0.8 * uGain, 0.3 + 0.6 * twinkle * uSparkle, coc / max(radius, 1e-3));
  vTint = uGradient < 0.5 ? 0.45 + 0.55 * seed.y : seed.y;
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;

const DOT_FRAGMENT = `${HEADER}
uniform vec3 uGlowColor;
uniform vec3 uLineColor;
uniform vec3 uSecondaryColor;
in vec2 vLocal;
in float vRadius;
in float vSegment;
in vec3 vLight;
in float vTint;
out vec4 outColor;
void main() {
  float along = clamp(vLocal.x, 0.0, vSegment);
  float d = length(vec2(vLocal.x - along, vLocal.y));
  float rho = d / max(vRadius, 1e-3);
  if (rho > 1.0) discard;
  float soft = clamp(2.6 / max(vRadius, 1e-3), 0.14, 1.0);
  float disk = 1.0 - smoothstep(1.0 - soft, 1.0, rho);
  float bokeh = disk * (0.94 + 0.08 * smoothstep(0.55, 0.95, rho));
  float core = exp(-rho * rho * 3.2);
  float shape = mix(core, bokeh, smoothstep(0.25, 0.7, vLight.z));
  vec3 color = mix(mix(uGlowColor, uSecondaryColor, vTint), uLineColor, vLight.y);
  outColor = vec4(color * shape * vLight.x, shape * vLight.x);
}`;

const FULLSCREEN = `${HEADER}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const BRIGHT_FRAGMENT = `${HEADER}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
vec3 pick(vec2 uv) {
  vec3 c = texture(uSource, uv).rgb;
  float peak = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.35, 1.2, peak);
}
void main() {
  vec2 o = uTexel;
  vec3 c = pick(vUv + vec2(-o.x, -o.y)) + pick(vUv + vec2(o.x, -o.y)) + pick(vUv + vec2(-o.x, o.y)) + pick(vUv + vec2(o.x, o.y));
  outColor = vec4(c * 0.25, 1.0);
}`;

const DOWN_FRAGMENT = `${HEADER}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 o = uTexel;
  vec3 c = texture(uSource, vUv).rgb * 4.0;
  c += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb;
  c += texture(uSource, vUv + vec2(o.x, -o.y)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, o.y)).rgb;
  c += texture(uSource, vUv + vec2(o.x, o.y)).rgb;
  outColor = vec4(c / 8.0, 1.0);
}`;

const UP_FRAGMENT = `${HEADER}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 o = uTexel;
  vec3 c = texture(uSource, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(0.0, o.y * 2.0)).rgb;
  c += texture(uSource, vUv + vec2(o.x, o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  c += texture(uSource, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  outColor = vec4(c / 12.0, 1.0);
}`;

const COMPOSITE_FRAGMENT = `${HEADER}
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uGlow;
uniform float uBrightness;
uniform float uLightMode;
uniform float uGrain;
uniform float uVignette;
uniform float uFrame;
uniform vec2 uView;
uniform float uDpr;
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

void main() {
  vec4 scene = texture(uScene, vUv);
  vec3 bloom = texture(uBloom, vUv).rgb;
  vec3 light = (scene.rgb + bloom * uGlow) * uBrightness;
  float reach = max(uVignette * 0.3, 1e-4);
  float mask = uVignette > 0.0 ? smoother(vUv.x / reach) * smoother((1.0 - vUv.x) / reach) * smoother(vUv.y / reach) * smoother((1.0 - vUv.y) / reach) : 1.0;
  vec2 cell = floor(vUv * uView / max(uDpr, 1.0));
  float grain = hash(cell + uFrame * 17.31) + hash(cell * 1.31 + uFrame * 3.7 + 9.1) - 1.0;
  if (uLightMode > 0.5) {
    float amount = scene.a * uBrightness;
    float ink = (1.0 - exp(-amount * 1.5)) * mask;
    ink = clamp(ink * (1.0 + grain * uGrain * 2.0), 0.0, 1.0);
    vec3 hue = clamp(scene.rgb / max(scene.a, 1e-4), 0.0, 1.0);
    vec3 tone = hue * mix(1.0, 0.72, clamp(amount * 0.35, 0.0, 1.0));
    outColor = vec4(tone * ink, ink);
    return;
  }
  vec3 color = (1.0 - exp(-light * 1.25)) * mask;
  float peak = max(color.r, max(color.g, color.b));
  color = max(color + grain * uGrain * (0.25 + 0.75 * sqrt(peak)), 0.0);
  outColor = vec4(color, max(color.r, max(color.g, color.b)));
}`;

const SHAPE_UNIFORMS = [
  'uTime',
  'uTwist',
  'uRoll',
  'uWaves',
  'uWidth',
  'uRibbon',
  'uOrient',
  'uScale',
  'uPlace',
  'uVolume'
];
const DOT_UNIFORMS = [
  ...SHAPE_UNIFORMS,
  'uViewProj',
  'uEye',
  'uViewport',
  'uDpr',
  'uFibers',
  'uDots',
  'uFlow',
  'uSize',
  'uFocus',
  'uDof',
  'uMaxCoc',
  'uFocal',
  'uIntro',
  'uPulse',
  'uHover',
  'uPart',
  'uDotLength',
  'uSparkle',
  'uDepthSpread',
  'uGain',
  'uTips',
  'uTint',
  'uGradient',
  'uFold',
  'uGlowColor',
  'uLineColor',
  'uSecondaryColor'
];
const DUST_UNIFORMS = [
  'uViewProj',
  'uViewport',
  'uDpr',
  'uTime',
  'uSize',
  'uFocus',
  'uDof',
  'uMaxCoc',
  'uFocal',
  'uIntro',
  'uSparkle',
  'uScale',
  'uGradient',
  'uGain',
  'uGlowColor',
  'uLineColor',
  'uSecondaryColor'
];
const PASS_UNIFORMS = ['uSource', 'uTexel'];
const COMPOSITE_UNIFORMS = [
  'uScene',
  'uBloom',
  'uGlow',
  'uBrightness',
  'uLightMode',
  'uGrain',
  'uVignette',
  'uFrame',
  'uView',
  'uDpr'
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const link = (gl, vertexSource, fragmentSource, names) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
};

const frustum = (fov, aspect, near, far) => {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
};

const multiply = (a, b) => {
  const out = new Array(16);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      out[col * 4 + row] =
        a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
    }
  }
  return out;
};

const orientation = (yaw, pitch, roll) => {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const rx = [1, 0, 0, 0, cp, sp, 0, -sp, cp];
  const rz = [cr, sr, 0, -sr, cr, 0, 0, 0, 1];
  const mul = (a, b) => {
    const out = new Array(9);
    for (let col = 0; col < 3; col += 1) {
      for (let row = 0; row < 3; row += 1) {
        out[col * 3 + row] = a[row] * b[col * 3] + a[3 + row] * b[col * 3 + 1] + a[6 + row] * b[col * 3 + 2];
      }
    }
    return out;
  };
  return mul(rz, mul(rx, ry));
};

const applyMat3 = (m, v) => [
  m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
  m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
  m[2] * v[0] + m[5] * v[1] + m[8] * v[2]
];

// ---------------------------------------------------------------------------------------------------------------------
// The galaxy: the pipeline above, driven by the fan segments.
// Every fan is an instance of the dust-style dot shader (own vertex shader below: it reads the dot's place in its cluster
// and how far the blue has spread through that cluster); two thin ribbons of fibers (the component's own, kept faint) run
// through the space behind them with the dust. Hovering a cluster pulls the focus onto it (the component's "focus" hover):
// it turns sharp and Ngage Blue while everything else softens into bokeh; a glass card opens over it (the Ticketing
// card). Leaving lets the focus go and the blue drains back to grey.
// ---------------------------------------------------------------------------------------------------------------------
const CLUSTERS = [
  { c: [-0.82, -0.18, 0.2], s: 0.14 },     // Superfans: small and tight
  { c: [0.1, 0.16, -0.62], s: 0.24 },      // Regulars
  { c: [0.86, -0.1, 0.42], s: 0.27 },      // Casual
  { c: [-0.12, 0.3, 1.0], s: 0.18 },       // Lapsed
  { c: [-0.9, 0.22, -0.8], s: 0.14 },      // New
];
const FIELD = 0.1;                // the share of dots that belong to no cluster (a faint dust round them)
const N_DESKTOP = 4200, N_NARROW = 2000;
const SCALE = 3.1;                // cluster units to world units
const SPREAD_S = 1.25;            // seconds for the blue to spread through a whole cluster
const RESET = 3;                  // how fast the blue lets go once the pointer leaves (1 / s)
const SPIN = 0.05;                // rad/s
const DOF = 0.7;                  // depth of field (the component's depthOfField)
const RIBBONS = { layers: 2, threads: 40, density: 0.55, gain: 0.2, scale: 0.85 };
const DUST = { count: 150, gain: 0.55 };
const BLUE_GLOW = '#2f8dff', BLUE_LINE = '#d6e8ff', BLUE_SECOND = '#1d5fd6';
const GREY_DARK = [0.52, 0.55, 0.62], GREY_LIGHT = [0.36, 0.39, 0.46], BLUE_RGB = [0.1, 0.5, 1.0];

const CLUSTER_VERTEX = `${HEADER}
const float PULL = 0.62;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aInfo;
uniform mat4 uViewProj;
uniform mat3 uOrient;
uniform float uScale;
uniform vec2 uViewport;
uniform float uDpr;
uniform float uTime;
uniform float uSize;
uniform float uFocus;
uniform float uDof;
uniform float uMaxCoc;
uniform float uFocal;
uniform float uIntro;
uniform float uSparkle;
uniform float uGain;
uniform float uAct[5];
uniform float uPull[5];
uniform vec3 uCentre[5];
uniform vec3 uGrey;
uniform vec3 uBlue;

out vec2 vLocal;
out float vRadius;
out float vSegment;
out vec3 vLight;
out vec3 vColor;

void main() {
  float seg = aInfo.x;
  float d = aInfo.y;
  float seed = aInfo.z;
  vec3 home = aPos;
  if (seg > -0.5) { int si = int(seg + 0.5); home = aPos + (uCentre[si] - aPos) * uPull[si] * PULL; }   // attracted toward the cluster's heart while it is hovered
  vec3 p = home + 0.014 * vec3(sin(uTime * 0.5 + seed * 40.0), sin(uTime * 0.43 + seed * 37.0), sin(uTime * 0.37 + seed * 29.0));
  vec4 clip = uViewProj * vec4(uOrient * (p * uScale), 1.0);
  float depth = clip.w;
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uViewport;
  float baseRadius = max(0.5 * uSize * aInfo.w * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr);
  float radius = baseRadius + coc;
  float spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 1.25) * pow(min(1.0, spill / radius), 2.0);
  float blue = seg < -0.5 ? 0.0 : clamp((uAct[int(seg + 0.5)] * 1.4 - d) * 3.0, 0.0, 1.0);
  float twinkle = pow(max(sin(uTime * (1.0 + 2.2 * fract(seed * 7.3)) * 2.0 + seed * 61.0), 0.0), 24.0) * uSparkle;
  float appear = smoothstep(0.0, 0.2, uIntro * 1.4 - seed * 0.5);
  float intensity = energy * mix(0.5, 1.0, fract(seed * 13.1)) * (1.0 + blue * 1.9 + twinkle * 4.0) * appear * uGain * (depth > 0.2 ? 1.0 : 0.0);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0) * 2.0 - 1.0;
  vec2 position = px + corner * radius;
  vLocal = corner * radius;
  vRadius = radius;
  vSegment = 0.0;
  vLight = vec3(intensity, clamp(twinkle + blue * 0.22, 0.0, 1.0), coc / max(radius, 1e-3));
  vColor = mix(uGrey, uBlue, blue);
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;

const CLUSTER_FRAGMENT = `${HEADER}
uniform vec3 uLineColor;
in vec2 vLocal;
in float vRadius;
in float vSegment;
in vec3 vLight;
in vec3 vColor;
out vec4 outColor;
void main() {
  float rho = length(vLocal) / max(vRadius, 1e-3);
  if (rho > 1.0) discard;
  float soft = clamp(2.6 / max(vRadius, 1e-3), 0.14, 1.0);
  float disk = 1.0 - smoothstep(1.0 - soft, 1.0, rho);
  float bokeh = disk * (0.94 + 0.08 * smoothstep(0.55, 0.95, rho));
  float core = exp(-rho * rho * 3.2);
  float shape = mix(core, bokeh, smoothstep(0.25, 0.7, vLight.z));
  vec3 color = mix(vColor, uLineColor, vLight.y);
  outColor = vec4(color * shape * vLight.x, shape * vLight.x);
}`;
const CLUSTER_UNIFORMS = ['uViewProj', 'uOrient', 'uScale', 'uViewport', 'uDpr', 'uTime', 'uSize', 'uFocus', 'uDof', 'uMaxCoc', 'uFocal', 'uIntro', 'uSparkle', 'uGain', 'uAct', 'uPull', 'uCentre', 'uGrey', 'uBlue', 'uLineColor'];

// small seeded random (the galaxy is the same every visit) and a gaussian from it
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export function initFanGalaxy({ reduced, insights }) {
  const host = document.querySelector('[data-gl="galaxy"]');
  if (!host || !insights) return { update() {} };
  const root = host.closest('.galaxy');
  const sceneEl = host.closest('.rscene');
  const pop = root.querySelector('.galaxy__pop');
  const popName = pop.querySelector('.tiers__pop-name'), popBig = pop.querySelector('.tiers__pop-price'), popSub = pop.querySelector('.tiers__pop-from'), popAct = pop.querySelector('.galaxy__act');
  const popLine = pop.querySelector('.gp__line'), popArea = pop.querySelector('.gp__area'), popDot = pop.querySelector('.gp__dot'), popCard = pop.querySelector('.galaxy__profile');
  const segs = insights.segments;
  host.dataset.cursor = insights.cursor || 'Hover a cluster';
  const flat = () => { root.classList.add('is-flat'); return { update() {} }; };   // no WebGL2: the segments as a plain list

  const canvas = document.createElement('canvas');
  canvas.className = 'galaxy__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return flat();
  const floatTargets = !!gl.getExtension('EXT_color_buffer_float');
  const ribbons = link(gl, DOT_VERTEX, DOT_FRAGMENT, DOT_UNIFORMS);
  const dust = link(gl, DUST_VERTEX, DOT_FRAGMENT, DUST_UNIFORMS);
  const cluster = link(gl, CLUSTER_VERTEX, CLUSTER_FRAGMENT, CLUSTER_UNIFORMS);
  const bright = link(gl, FULLSCREEN, BRIGHT_FRAGMENT, PASS_UNIFORMS);
  const down = link(gl, FULLSCREEN, DOWN_FRAGMENT, PASS_UNIFORMS);
  const up = link(gl, FULLSCREEN, UP_FRAGMENT, PASS_UNIFORMS);
  const composite = link(gl, FULLSCREEN, COMPOSITE_FRAGMENT, COMPOSITE_UNIFORMS);
  if (!ribbons || !dust || !cluster || !bright || !down || !up || !composite) { canvas.remove(); return flat(); }

  // ---- render targets (the scene in half floats, then the bloom chain)
  const format = floatTargets ? gl.RGBA16F : gl.RGBA8;
  const makeTarget = () => ({ texture: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 });
  const allocate = (target, width, height) => {
    if (target.texture && target.width === width && target.height === height) return;
    if (target.texture) gl.deleteTexture(target.texture);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    target.texture = texture; target.width = width; target.height = height;
  };
  const sceneT = makeTarget();
  const chain = Array.from({ length: BLOOM_LEVELS }, makeTarget);
  const emptyVao = gl.createVertexArray();

  // ---- the fans: a place in space, and which cluster, how far from its heart, a seed, a size
  const nDots = window.innerWidth < 700 ? N_NARROW : N_DESKTOP;
  const data = new Float32Array(nDots * 7);
  {
    const rand = rng(8), total = segs.reduce((a, s) => a + s.fans, 0);
    let k = 0;
    const put = (x, y, z, seg, d) => { const o = k * 7; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = seg; data[o + 4] = d; data[o + 5] = rand(); data[o + 6] = 0.55 + rand() * 0.9; k++; };
    segs.forEach((s, i) => {
      const cl = CLUSTERS[i % CLUSTERS.length], cnt = Math.round(nDots * (1 - FIELD) * (s.fans / total));
      for (let j = 0; j < cnt && k < nDots; j++) {
        const gx = gauss(rand), gy = gauss(rand) * 0.8, gz = gauss(rand);
        put(cl.c[0] + gx * cl.s, cl.c[1] + gy * cl.s, cl.c[2] + gz * cl.s, i, Math.min(1, Math.hypot(gx, gy / 0.8, gz) / 3));
      }
    });
    while (k < nDots) { const a = rand() * 6.283, r = Math.sqrt(rand()) * 1.25; put(Math.cos(a) * r, gauss(rand) * 0.07, Math.sin(a) * r, -1, 1); }
  }
  const dotVao = gl.createVertexArray(), dotBuf = gl.createBuffer();
  gl.bindVertexArray(dotVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(1, 1);
  gl.bindVertexArray(null);

  // ---- state
  const reduce = !!reduced;
  const glow = hex(BLUE_GLOW), line = hex(BLUE_LINE), second = hex(BLUE_SECOND);
  const state = {
    time: 0, roll: 0, flow: 0, frame: 0, spin: 0.5, intro: reduce ? INTRO_SECONDS : 0, width: 1, height: 1, fit: 1,
    focus: CAMERA, look: { x: 0, y: 0, vx: 0, vy: 0 }, pointer: { x: 0, y: 0, inside: false, touch: false }, camera: null,
  };
  let visible = false, active = -1, shown = -1, spinV = 1;
  const act = segs.map(() => 0), actArr = new Float32Array(5), pullArr = new Float32Array(5), centreArr = new Float32Array(15);
  CLUSTERS.forEach((cl, i) => { if (i < 5) centreArr.set(cl.c, i * 3); });
  const cen = segs.map(() => ({ x: 0, y: 0, r: 1, depth: CAMERA }));

  const resize = () => {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    const baseDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const longest = Math.max(width, height) * baseDpr;
    const ratio = longest > MAX_RENDER_DIM ? (baseDpr * MAX_RENDER_DIM) / longest : baseDpr;
    const pw = Math.max(1, Math.round(width * ratio)), ph = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    state.width = width; state.height = height;
    state.fit = clamp(width / height / 1.5, 0.6, 1);
  };
  resize();
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  // ---- pointer (on the host: the page's own text and cards stay clickable)
  const local = (e) => { const r = host.getBoundingClientRect(); state.pointer.x = e.clientX - r.left; state.pointer.y = e.clientY - r.top; };
  host.addEventListener('pointerenter', (e) => { state.pointer.inside = true; state.pointer.touch = e.pointerType === 'touch'; local(e); });
  host.addEventListener('pointermove', (e) => { state.pointer.inside = true; local(e); });
  host.addEventListener('pointerdown', (e) => { state.pointer.inside = true; state.pointer.touch = e.pointerType === 'touch'; local(e); });
  host.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') state.pointer.inside = false; });

  // ---- the card
  // the engagement trend as a smooth line and area (a 240 x 64 box)
  const chartPath = (v) => {
    const lo = Math.min(...v), hi = Math.max(...v), span = Math.max(hi - lo, 1);   // each trend uses its own range, so its shape shows
    const pts = v.map((y, k) => [2 + (k / (v.length - 1)) * 236, 56 - ((y - lo) / span) * 46]);
    let d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (let k = 0; k < pts.length - 1; k++) {
      const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return { d, end: pts[pts.length - 1] };
  };
  let countRaf = 0;
  const countUp = (to) => {                 // the big number counts up when a card opens
    cancelAnimationFrame(countRaf);
    if (reduce) { popBig.textContent = to + '%'; return; }
    const t0 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t0) / 1500), e = 1 - (1 - k) ** 3; popBig.textContent = Math.round(to * e) + '%'; if (k < 1) countRaf = requestAnimationFrame(tick); };
    countRaf = requestAnimationFrame(tick);
  };
  const showCard = (i) => {
    if (i === shown) return;
    shown = i;
    if (i < 0) { pop.classList.remove('is-on'); return; }
    const s = segs[i];
    popName.textContent = s.name;
    popSub.textContent = s.fans + '% ' + insights.fansLabel;
    popAct.textContent = s.action;
    const ch = chartPath(s.trend || [50, 50, 50, 50]);
    popLine.setAttribute('d', ch.d); popArea.setAttribute('d', ch.d + ' L238,64 L2,64 Z');
    popDot.setAttribute('cx', ch.end[0].toFixed(1)); popDot.setAttribute('cy', ch.end[1].toFixed(1));
    popCard.style.setProperty('--ring', (s.revenue / 100 * 175.9).toFixed(1));   // the ring round the avatar is the share of revenue
    countUp(s.revenue);
    pop.classList.add('is-on');
    popCard.classList.remove('is-draw'); void popCard.offsetWidth; popCard.classList.add('is-draw');   // the ring fills and the chart draws each time
    pop.classList.remove('is-shine'); void pop.offsetWidth; pop.classList.add('is-shine');   // the glass shine on each new segment
  };

  const cameraFor = () => {
    const aspect = state.width / Math.max(state.height, 1);
    const eye = [0, 0, CAMERA];
    const projection = frustum(FOV, aspect, 0.1, 60);
    const view = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], -eye[2], 1];
    const orient = orientation(state.spin + state.look.x * 0.3, 0.5 - state.look.y * 0.16, 0);
    return { eye, viewProj: multiply(projection, view), orient };
  };
  const screenOf = (camera, world) => {
    const m = camera.viewProj;
    const x = m[0] * world[0] + m[4] * world[1] + m[8] * world[2] + m[12];
    const y = m[1] * world[0] + m[5] * world[1] + m[9] * world[2] + m[13];
    const w = m[3] * world[0] + m[7] * world[1] + m[11] * world[2] + m[15];
    return { x: ((x / w) * 0.5 + 0.5) * state.width, y: (0.5 - (y / w) * 0.5) * state.height, depth: w };
  };
  const drawPass = (program, target, source, texel) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
    gl.useProgram(program.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source.texture);
    gl.uniform1i(program.uniforms.uSource, 0);
    gl.uniform2f(program.uniforms.uTexel, texel[0], texel[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const render = () => {
    const light = theme.light ? 1 : 0;
    const camera = state.camera;
    const ratio = canvas.height / Math.max(state.height, 1);
    const intro = clamp(state.intro / INTRO_SECONDS, 0, 1), introEase = 1 - (1 - intro) * (1 - intro) * (1 - intro);
    allocate(sceneT, canvas.width, canvas.height);
    gl.bindVertexArray(emptyVao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneT.framebuffer);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // the two thin ribbons of fibers through the space behind the clusters (the component's own shader, kept faint)
    const dotsPerFiber = Math.round(260 * RIBBONS.density);
    const blurCap = 22 * clamp(Math.sqrt(56000 / (RIBBONS.threads * dotsPerFiber * RIBBONS.layers)), 0.45, 1);
    const load = Math.pow((RIBBONS.threads / 72) * RIBBONS.density * (Math.max(0.8 * 0.9, 0.45) ** 2 / 0.64), -0.75);
    gl.useProgram(ribbons.program);
    const u = ribbons.uniforms;
    gl.uniform1f(u.uTime, state.time); gl.uniform1f(u.uTwist, 1.2); gl.uniform1f(u.uRoll, state.roll); gl.uniform1f(u.uWaves, 1); gl.uniform1f(u.uWidth, 0.62);
    gl.uniformMatrix3fv(u.uOrient, false, orientation(0.55 + state.look.x * 0.22, 0.12 - state.look.y * 0.14, 18 * DEG));
    gl.uniform1f(u.uScale, RIBBONS.scale * state.fit);
    gl.uniformMatrix4fv(u.uViewProj, false, camera.viewProj);
    gl.uniform3f(u.uEye, camera.eye[0], camera.eye[1], camera.eye[2]);
    gl.uniform2f(u.uViewport, canvas.width, canvas.height); gl.uniform1f(u.uDpr, ratio);
    gl.uniform1f(u.uFibers, RIBBONS.threads); gl.uniform1f(u.uDots, dotsPerFiber); gl.uniform1f(u.uFlow, state.flow); gl.uniform1f(u.uSize, 1.4);
    gl.uniform1f(u.uFocus, state.focus); gl.uniform1f(u.uDof, DOF); gl.uniform1f(u.uMaxCoc, blurCap); gl.uniform1f(u.uFocal, CAMERA); gl.uniform1f(u.uIntro, introEase);
    gl.uniform4f(u.uPulse, 0, 9, 0, 0); gl.uniform4f(u.uHover, 0, 0, 1, 0); gl.uniform1f(u.uPart, 0); gl.uniform1f(u.uDotLength, 0);
    gl.uniform1f(u.uSparkle, 0.5); gl.uniform1f(u.uDepthSpread, 0.12); gl.uniform1f(u.uVolume, 0.7);
    gl.uniform3f(u.uGlowColor, glow[0], glow[1], glow[2]); gl.uniform3f(u.uLineColor, line[0], line[1], line[2]); gl.uniform3f(u.uSecondaryColor, second[0], second[1], second[2]);
    gl.uniform1f(u.uTips, 0); gl.uniform1f(u.uGradient, 0); gl.uniform1f(u.uFold, 1);
    for (let r = 0; r < RIBBONS.layers; r += 1) {
      const place = PLACEMENTS[r];
      gl.uniform1f(u.uRibbon, r); gl.uniform4f(u.uPlace, place[0], place[1], place[2], place[3]);
      gl.uniform1f(u.uGain, RIBBON_GAIN[r] * load * RIBBONS.gain); gl.uniform1f(u.uTint, RIBBON_TINT[r]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, RIBBONS.threads * dotsPerFiber);
    }

    // the dust of the space
    gl.useProgram(dust.program);
    const d = dust.uniforms;
    gl.uniformMatrix4fv(d.uViewProj, false, camera.viewProj); gl.uniform2f(d.uViewport, canvas.width, canvas.height); gl.uniform1f(d.uDpr, ratio); gl.uniform1f(d.uTime, state.time);
    gl.uniform1f(d.uSize, 2.2); gl.uniform1f(d.uFocus, state.focus); gl.uniform1f(d.uDof, DOF); gl.uniform1f(d.uMaxCoc, 22); gl.uniform1f(d.uFocal, CAMERA);
    gl.uniform1f(d.uIntro, introEase); gl.uniform1f(d.uSparkle, 0.6); gl.uniform1f(d.uScale, 1); gl.uniform1f(d.uGradient, 0); gl.uniform1f(d.uGain, DUST.gain);
    gl.uniform3f(d.uGlowColor, glow[0], glow[1], glow[2]); gl.uniform3f(d.uLineColor, line[0], line[1], line[2]); gl.uniform3f(d.uSecondaryColor, second[0], second[1], second[2]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DUST.count);

    // the fans: grey, blue where a cluster has been picked, in focus where the pointer is
    gl.useProgram(cluster.program);
    gl.bindVertexArray(dotVao);
    const c = cluster.uniforms;
    gl.uniformMatrix4fv(c.uViewProj, false, camera.viewProj); gl.uniformMatrix3fv(c.uOrient, false, camera.orient); gl.uniform1f(c.uScale, SCALE);
    gl.uniform2f(c.uViewport, canvas.width, canvas.height); gl.uniform1f(c.uDpr, ratio); gl.uniform1f(c.uTime, state.time);
    gl.uniform1f(c.uSize, 2.5); gl.uniform1f(c.uFocus, state.focus); gl.uniform1f(c.uDof, DOF); gl.uniform1f(c.uMaxCoc, 20); gl.uniform1f(c.uFocal, CAMERA);
    gl.uniform1f(c.uIntro, introEase); gl.uniform1f(c.uSparkle, 0.5); gl.uniform1f(c.uGain, light ? 2.4 : 1.7);
    actArr.fill(0); act.forEach((v, i) => { actArr[i] = v; });
    gl.uniform1fv(c.uAct, actArr);
    pullArr.fill(0); act.forEach((v, i) => { pullArr[i] = 1 - (1 - v) ** 3; });   // eased: it gathers quickly at first, then settles
    gl.uniform1fv(c.uPull, pullArr); gl.uniform3fv(c.uCentre, centreArr);
    const grey = light ? GREY_LIGHT : GREY_DARK;
    gl.uniform3f(c.uGrey, grey[0], grey[1], grey[2]); gl.uniform3f(c.uBlue, BLUE_RGB[0], BLUE_RGB[1], BLUE_RGB[2]); gl.uniform3f(c.uLineColor, line[0], line[1], line[2]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nDots);
    gl.bindVertexArray(emptyVao);
    gl.disable(gl.BLEND);

    // bloom: bright pass, down the chain, up again (the component's own passes)
    chain.forEach((target, index) => allocate(target, Math.max(1, Math.round(canvas.width / 2 ** (index + 1))), Math.max(1, Math.round(canvas.height / 2 ** (index + 1)))));
    drawPass(bright, chain[0], sceneT, [0.5 / sceneT.width, 0.5 / sceneT.height]);
    for (let i = 1; i < BLOOM_LEVELS; i += 1) drawPass(down, chain[i], chain[i - 1], [1 / chain[i - 1].width, 1 / chain[i - 1].height]);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = BLOOM_LEVELS - 1; i > 0; i -= 1) drawPass(up, chain[i - 1], chain[i], [0.5 / chain[i].width, 0.5 / chain[i].height]);
    gl.disable(gl.BLEND);

    // composite to the canvas: bloom over the scene, vignette and grain
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(composite.program);
    const k = composite.uniforms;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneT.texture);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].texture);
    gl.uniform1i(k.uScene, 0); gl.uniform1i(k.uBloom, 1);
    gl.uniform1f(k.uGlow, 0.85); gl.uniform1f(k.uBrightness, 1); gl.uniform1f(k.uLightMode, light);
    gl.uniform1f(k.uGrain, 0.06); gl.uniform1f(k.uVignette, 0.3); gl.uniform1f(k.uFrame, state.frame % 977);
    gl.uniform2f(k.uView, canvas.width, canvas.height); gl.uniform1f(k.uDpr, ratio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindVertexArray(null);
  };

  return {
    update(dt) {
      const op = sceneEl ? +getComputedStyle(sceneEl).opacity : 1;
      if (!visible || op < 0.01) return;
      const { pointer, look } = state;
      if (!reduce) { state.frame += 1; state.time += dt * 0.5; state.roll += dt * 0.5 * 0.15; state.flow += dt * 0.4 * 12; state.spin += dt * SPIN * spinV; state.intro += dt; }
      spinV += ((active >= 0 ? 0 : 1) - spinV) * (1 - Math.exp(-dt / 0.45));   // the turn eases to a stop on a hovered cluster, and starts again when it is left
      // the pointer tilts and turns the whole thing a little (a soft spring, like the component's look)
      const lookX = pointer.inside ? (pointer.x / state.width - 0.5) * 0.9 : 0, lookY = pointer.inside ? (0.5 - pointer.y / state.height) * 0.9 : 0;
      look.vx += (30 * (lookX - look.x) - 11 * look.vx) * dt; look.vy += (30 * (lookY - look.y) - 11 * look.vy) * dt;
      look.x += look.vx * dt; look.y += look.vy * dt;
      const camera = cameraFor();
      state.camera = camera;

      // the clusters' hearts on screen, and which one the pointer is on
      CLUSTERS.forEach((cl, i) => {
        if (!cen[i]) return;
        const world = applyMat3(camera.orient, [cl.c[0] * SCALE, cl.c[1] * SCALE, cl.c[2] * SCALE]);
        const s = screenOf(camera, world);
        const focalPx = state.height * FOCAL / Math.max(s.depth, 0.1);
        cen[i].x = s.x; cen[i].y = s.y; cen[i].depth = s.depth; cen[i].r = cl.s * SCALE * focalPx * 2.4;
      });
      let pick = -1, best = 1e9;
      if (pointer.inside) cen.forEach((c, i) => { const g = Math.hypot(pointer.x - c.x, pointer.y - c.y) / c.r; if (g < 1 && g + c.depth * 0.02 < best) { best = g + c.depth * 0.02; pick = i; } });
      if (pick !== active && !(pointer.touch && pick < 0 && pointer.inside)) active = pick;   // a touch keeps its pick until another tap
      if (!pointer.inside && !pointer.touch) active = -1;
      showCard(active);
      segs.forEach((_, i) => { act[i] = i === active ? clamp(act[i] + (reduce ? 1 : dt / SPREAD_S), 0, 1) : clamp(act[i] - (reduce ? 1 : dt * RESET), 0, 1); });
      // the focus pulls onto the picked cluster (the others soften into bokeh), and lets go when it is left
      const focusGoal = active >= 0 ? cen[active].depth : CAMERA;
      state.focus += (focusGoal - state.focus) * (1 - Math.exp(-dt / (reduce ? 0.001 : 0.35)));
      // the card sits above its cluster, kept inside the stage
      if (active >= 0) {
        const c = cen[active], r = root.getBoundingClientRect(), hr = host.getBoundingClientRect();
        const w = pop.offsetWidth || 240;
        const x = clamp(c.x, w / 2 + 12, hr.width - w / 2 - 12) + (hr.left - r.left), y = Math.max(c.y - c.r * 0.55, (pop.offsetHeight || 150) + 72) + (hr.top - r.top);
        pop.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 18px))`;
        pop.style.setProperty('--rx', (pointer.x / state.width * 2 - 1).toFixed(3)); pop.style.setProperty('--ry', (pointer.y / state.height * 2 - 1).toFixed(3));
      }
      render();
    },
  };
}
