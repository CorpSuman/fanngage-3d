// Hero background: the rooftop-and-stadium picture in real depth layers (public/hero/layers, cut from
// art/hero/fan cover.psd: the city under the clouds, the stadium, the rooftop, the two fans in their haze, the out-of-focus flag). The
// painted stadium was replaced: far-clean.webp is a Higgsfield 4K re-render of the city laid out round the 3D stadium (its precinct, roads, car park)
// and the real Solutions stadium (public/stadium, the same GLB) put back on its site: rendered in background Blender (Cycles, night
// lighting, lit windows) from a camera matched to the picture, graded into the art's hazy blue, stadium.webp. Each layer
// moves with the pointer by its depth (parallax) and zooms by its depth on the scroll into the next chapter; the stack
// is revealed by an ink wash. Moving the pointer right reveals more of the picture; moving left veils it so the heading,
// subline and button come into focus. Wherever the pointer passes, ink (from the cursor fluid) washes the picture in.
import * as THREE from 'three';
import { pointer } from '../ui/cursor.js';
import { theme } from '../ui/theme.js';

// The layers, bottom first, placed in the 2560 x 1256 picture (x, y, w, h in pixels, y from the top).
// depth: 0 = far (moves least), 1 = nearest. Only the far layer is opaque.
import { chalState } from '../ui/chalScenes.js';
const IMG_W = 2560, IMG_H = 1256;
const LAYERS = [
  { src: '/hero/layers/far-clean.webp', depth: 0, rect: [0, 0, 2560, 1256] },
  { src: '/hero/layers/stadium.webp', depth: 0.06, rect: [1126, 0, 1229, 628] },
  { src: '/hero/layers/roof.webp', depth: 0.5, rect: [463, 348, 2097, 908] },
  { src: '/hero/layers/fans.webp', depth: 0.8, rect: [0, 0, 2560, 1256] },
  { src: '/hero/layers/flag.webp', depth: 1, rect: [0, 373, 1149, 883] },
];
// The scroll into the Challenges: the camera move rendered in Blender (FanNgage_Scene.blend, collection FanNgage_Stadium,
// camera StadiumCam): N frames from the hero's own view (el 30, az 76, dist 17.6), turning (az 76 > 0) and rising to a drone
// shot straight down (el 89.5, dist 9, the pitch upright), the stadium kept about one size in frame (the page does the
// zooming), centred on its optical axis. Each frame is the middle 1600 x 1000 of
// a 2812 x 1380 render, so a picture-uv offset from the stadium's axis point (ZC) maps to frame uv by SEQ_K.
const SEQ = { n: 91, src: (i) => `/hero/seq/s_${String(i).padStart(2, '0')}.webp` };
const ZC = [0.67, 0.765];                     // the stadium's axis point in picture uv (the hero render's lens shift)
const SEQ_K = [2812 / 1600, 1380 / 1000];
// the end frame (s_39): the new soccer stadium (Stadium_Soccer_Initial.glb) from its long side, low (el 20, az 90), measured from
// its alpha in the 1600 x 1000 frame (aim point at its centre): 1097 x 416 px, its roof's top 216 px above the aim point
const ROOF_W = 1097 / 2812;                   // the stadium's width in the end frame, as a share of the full render width
const LAND_TOP = 216 / 1097;                  // how far its top is above the aim point, in its widths
const ST_SCALE = 0.86;                        // landed: the stadium's size against the infographic (chalScenes.js and site.css --st-k match)
const PITCH_W = 0.47;                         // the pitch's width in the end frame, as a share of the stadium's: the infographic
                                              // sits in the pitch (its box is the pitch's width; the stadium is sized round it)
const ST_DIM = 1.0;                           // and how bright it stays under the cards
const ST_ASPECT = 416 / 1097;                  // the stadium's height / width in the end frame (seen from its long side)
const EDGE_FADE = '0.5';                      // (the old landing's all-round oval fade, no longer used)
// landed: placed like the Global Reach globe (reachGlobe.js), low in the Challenges: LAND_W of the screen's width wide,
// centred, with only its top LAND_SHOW of its height on screen at the bottom; it fades out downwards (LAND_FADE: its
// opacity at the screen's foot) and a little at its far sides
const LAND_W = 0.9, LAND_SHOW = 0.7, LAND_FADE = '0.45';
const LAND_TOP_H = 0.3;                        // landed: the stadium's top at this share of the screen's height above its foot
// The move (seq frames from Ice_hockey_stadium.blend, render_seq.py): frame 0 the hero view, frame (n-1)/2 the ice hockey
// arena seen from its end (the scroll stop in the middle), the last frame the soccer stadium from its long side (az 270).
// Per key frame: the stadium's width as a share of the 2812 px render, the frame centre (aim point) below its top in its
// widths, its height / width, the frame centre right of its middle in its widths (measured from the frames' alpha)
const MID = { share: 0.2799, top: 0.2662, aspect: 0.5184, cx: -0.0019 };
const MID_W = 0.5, MID_H = 0.5;               // the mid stop: at most this share of the screen wide / high, its middle at MID_Y
const MID_Y = 0.42;                            // (of the screen's height, from the foot)
const FLYX = '2.5';                            // the near layers' extra zoom in the fly-in
const LIGHTS = { dim: 0.45, t: [0.08, 0.16, 0.3, 0.38, 0.52, 0.75] }; // landing: the stadium dims on the approach, then its lights blink on (s)
const POOL = '0.0';                           // strength of the faint pool of light under the landed stadium
// the end camera (StadiumCam frame 40, Blender units): position, tilt from straight down, lens (sensor 36 mm)
export const CAM_END = { pos: [0, -0.0785, 9.0997], tilt: (0.5 * Math.PI) / 180, lens: 19.9432 };
const GROUND_Z = '-0.154';                    // the ground's height (the stadium's foot) in Blender units
const GRID_FAR = '0.14';                      // how fast the floor grid fades with distance
const GRID_CELL = '0.5';                      // one grid cell on the ground, in Blender units (the stadium is 5.8 x 7.3)
const GRID = { opacity: 0.22, lightOpacity: 0.16 }; // like the GridScan room
export const groundState = { on: 0 };
// the hand-over to the Solutions stadium (stadium.js): once landed (on), where the full render frame of the stadium's end
// camera sits on screen (NDC: x_screen = kx * x_render + tx) and how far the Solutions section has come up (hand, 0..1)
export const landState = { on: 0, hand: 0, kx: 1, ky: 1, tx: 0, ty: 0, live: 0, liveReady: 0 }; // live: how far the landed frames have handed over to the live 3D stadium (stadium.js, liveReady once loaded)         // how much the landed floor shows (gridScan.js steps back as it comes)
// the hero stadium on hover (picture px, y down): its roof opening, the light gain, how rare the camera flashes are, the
// haze of light over it and its strength; eased in GLOW.in s, out GLOW.out s
const GLOW = { bowl: 'vec2(1730.0, 285.0)', half: 'vec2(405.0, 218.0)', gain: '1.55', flashes: '0.985',
  haze: 'vec2(1730.0, 240.0)', hazeR: 'vec2(600.0, 340.0)', hazeK: '0.2', in: 0.5, out: 0.9 };
const ST_FIT = ['1.015', '1.030'];              // the hero stadium's stretch onto the painted one (x, y; see layer())
const HERO_LOW = '0.2';                       // in the hero, its opacity at the very foot (blending into the picture under it)
const HERO_FOOT = ['0.10', '0.17'];           // the fade's band in the layer's height (0 = its bottom): only the stadium's base and floor
// the hand-over to the Solutions stadium, in shares of it: first this picture turns into the Solutions blue in place (and
// its floor goes), then it gives way to the 3D stadium, drawn the same way under it; only then does that one move
export const HAND_OP = 0.85;                   // the Solutions stadium's opacity as it takes over
// (long and overlapping, so the colour never jumps), while it slowly grows by HAND_GROW and sinks HAND_DROP of the screen
const DUO0 = 0.02, DUO1 = 0.38, SWAP0 = 0.18, HAND_FADE = 0.5;
const HAND_GROW = 0.22, HAND_DROP = 0.08;
const DUO_K = (0.9).toFixed(3), DUO_G = (1.1).toFixed(3); // its brightness and contrast in that look (to match the live one)
const LIVE_T = 0.45;
const LOOK_K = (1.7).toFixed(3), LOOK_G = (1.7).toFixed(3); // its brightness and contrast in the Challenges (navy with bright lines, as the live one), easing to DUO_K/DUO_G on the hand-over
//              // its brightness in the Challenges (as the live one looks there), easing to DUO_K on the hand-over
const LOOK0 = 0.8;                            // share of the travel after which the stadium turns into the Solutions' blue look
const FLY_T = 0.3;                            // share of the scroll move spent flying in past the fans (nothing fades yet)
const CITY_DIM = 0.2;                         // how bright the city is left at the first scroll stop (the fans at chest height): dark, not black
const CITY_DIM_E = 0.08;                      // travel (e) by which it is that dark
const FLY = 2.0;                              // how much larger the stadium is at the end of the fly-in
const ST_K = 1 + 0.06 * 1.6;                  // the stadium layer's zoom power (layerUv: depth 0.06)
const ROT0 = 0.35;                            // travel at which the background is gone and the stadium starts to turn
// where the clouds are in the far layer (white = cloud): only they drift
const CLOUDS = '/hero/layers/far-clouds.webp';
// if the layers cannot load, the flat picture stands in as the only (far) layer
const FALLBACK = { src: '/hero/hero-fans.jpg', w: 2000, h: 981 };
// rect in picture uv (v up, as textures are flipped on upload): x0, y0, x1, y1
const uvRect = ([x, y, w, h]) => new THREE.Vector4(x / IMG_W, 1 - (y + h) / IMG_H, (x + w) / IMG_W, 1 - y / IMG_H);

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// the clouds: seconds per flow cycle, how far (picture widths) they slide in one, and the mist's speed
const CLOUD_T = 18, CLOUD_SLIDE = 0.018, CLOUD_MIST = 0.006;
const FRAG = /* glsl */ `
precision highp float;
#define CLOUD_T ${CLOUD_T.toFixed(2)}
#define CLOUD_SLIDE ${CLOUD_SLIDE.toFixed(4)}
#define CLOUD_MIST ${CLOUD_MIST.toFixed(4)}
varying vec2 vUv;
uniform sampler2D uL0, uL1, uL2, uL3, uL4, uCloud, uInk, uSeqA, uSeqB;
uniform vec2 uPan, uZc, uSeqK;
uniform float uCityDim;                                     // the city goes dark as the first zoom ends (CITY_DIM), so the fans and the stadium stay lit
uniform float uZ, uSeqMix, uSeqOn, uSwap, uNear, uCity, uSt, uTravel, uBlur, uFly, uHand, uDuo; // uFly: the fly-in (0..1), uTravel: what follows it
uniform vec4 uGround;                                         // pointer picture uv (xy), pointer on (z), grid strength (w)
uniform vec3 uLineCol;
uniform float uLive;                                          // landed: the live 3D stadium (drawn under this) shows through instead of the frames
uniform float uLook;                                          // landed: it takes the Solutions stadium's blue look (0..1)
uniform vec4 uChal;                                           // a challenge's scene (chalScenes.js): index, strength, time, param
uniform vec4 uFoot;                                           // where it lands, in screen uv: foot y, height, centre x, width
uniform vec4 uR[5];
uniform float uD[5];
uniform float uOn[5];
uniform vec2 uRes, uMouse;
uniform float uGlow;                                          // hero: the pointer is on the stadium, it comes alive (0..1)
uniform float uCloudOn, uImgAspect, uReveal, uZoom, uFade, uIntro, uTime, uLight, uInkOn;
uniform vec3 uBg;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
// a layer's picture uv: zoomed toward the stadium (nearer layers zoom more, so the scroll flies through the
// picture) and shifted with the pointer (nearer layers move more)
// On the scroll into the Challenges (uTravel) the whole picture is scaled about the stadium's axis point uZc, which is carried
// to uPan (the Challenges' centre); nearer layers zoom faster, so they fly past while they fade
vec2 layerUv(vec2 uv, float d, vec2 m) {
  vec2 zc = vec2(0.64, 0.46);
  float z = 1.0 + (uZoom - 1.0) * (0.7 + d * 0.6);
  vec2 p = zc + (uv - zc) / z;
  float zt = pow(uZ, 1.0 + d * 1.6) * pow(1.0 + uFly * ${FLYX}, max(0.0, d - 0.06) * 3.0); // layers nearer than the stadium rush past in the fly-in
  p = uZc + (p - uPan) / zt;
  return p + m * (d - 0.3);
}
// the stadium during the travel: two neighbouring frames of the camera move, cross-faded
// The Challenges' scenes, landed (chalScenes.js), in the stadium's own frame: sl is -1..1 across its roof (end frame: the
// stadium 700 x 869 px about (799.5, 500) of 1600 x 1000), the pitch 0.451 x 0.54 of it, the roof's inner edge 0.714 x 0.748
const vec2 ST_C = vec2(799.5 / 1600.0, 0.5), ST_H = vec2(350.0 / 1600.0, 434.5 / 1000.0), ST_PX = vec2(350.0, 434.5);
vec3 chalLook(vec3 col, float a, vec2 sl, int ci, float ck) {
  float pitch = (1.0 - smoothstep(0.43, 0.47, abs(sl.x))) * (1.0 - smoothstep(0.52, 0.56, abs(sl.y)));
  vec2 rr = sl / vec2(0.72, 0.755);
  float inner = 1.0 - smoothstep(0.93, 1.02, pow(pow(abs(rr.x), 4.0) + pow(abs(rr.y), 4.0), 0.25));
  float stands = inner * (1.0 - pitch);
  float lu = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 grey = vec3(lu * 0.5);
  float g = 0.0, lvl = 1.0;
  if (ci == 0) g = stands * (1.0 - step(0.92, hash(floor(sl * vec2(70.0, 86.0)))));          // a few blue seats left
  if (ci == 1) g = stands * 0.55;                                                           // the stands are silent
  if (ci == 2) {                                                                            // block by block the crowd drains to grey
    float sec = floor((atan(sl.y, sl.x) + 3.14159) / 6.28318 * 18.0);
    float when = hash(vec2(sec, 3.0)) * 0.75;
    g = stands * smoothstep(when, when + 0.08, fract(uChal.z / 6.0) * 1.1);
  }
  if (ci == 3) { lvl = uChal.w; g = stands * (1.0 - smoothstep(0.55, 1.0, lvl)) * 0.8; }    // matchday: full and lit, or empty
  if (ci == 4) g = stands * 0.4;
  col = mix(col, grey, g * ck);
  col *= mix(1.0, mix(1.0, lvl, stands), ck);
  if (ci == 7) {                                                                            // a haze rolls over it
    float n = fbm(sl * 2.6 + vec2(uChal.z * 0.07, uChal.z * 0.02));
    float roof = 1.0 - smoothstep(0.97, 1.06, pow(pow(abs(sl.x), 4.0) + pow(abs(sl.y), 4.0), 0.25)); // the stadium, not its glow
    col = mix(col, vec3(0.36, 0.41, 0.5) * a, roof * ck * (0.45 + 0.45 * n));
  }
  return mix(col, col * 0.22 + vec3(0.0, 0.008, 0.02) * a, pitch * ck * 0.9);             // the pitch darkens under the caption
}
vec4 seqLayer(vec2 uv, vec2 m) {
  vec2 q = 0.5 + ((uv - uPan) / pow(uZ, ${ST_K}) + m * (0.06 - 0.3)) * uSeqK; // as the still stadium layer zooms
  float ck = uChal.y;
  int ci = int(uChal.x + 0.5);
  vec2 sl = (q - ST_C) / ST_H;
  if (ck > 0.001) {
    vec2 px = sl * ST_PX;                                                                   // square end-frame pixels
    sl = px / ST_PX;
    q = ST_C + sl * ST_H;
  }
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0);
  vec4 c = mix(texture2D(uSeqA, q), texture2D(uSeqB, q), uSeqMix);
  c.rgb *= c.a;                                               // (uploaded straight: premultiplied here, not on the CPU)
  if (ck > 0.001) c.rgb = chalLook(c.rgb, c.a, sl, ci, ck);
  return c;
}
// the far layer, with its clouds drifting slowly left to right. Only the clouds move: far-clouds.webp is a cloud mask (made
// from the picture: smooth, unlit, blue-grey areas low in the frame), so the city, roads and car park stay put.
// In the clouds the picture is slid right in two phases that cross-fade (a flow map, so it never jumps back), wobbled by noise
// so the billows change shape as they go, and faint mist wisps travel over it. A sample that lands on the city is not used
// the city moves exactly with the stadium (its depth), so the stadium painted in it stays under the
// 3D one and the 3D one's thinned base keeps blending into it until the city fades
float farD() { return uD[1]; }   // always: at rest too, so the pointer parallax and the intro zoom never slide the 3D stadium off the painted one
vec3 farLayer(vec2 uv, vec2 m) {
  vec2 p = layerUv(uv, farD(), m);
  vec2 pc = clamp(p, 0.001, 0.999);
  vec3 base = texture2D(uL0, pc).rgb;
  float cloud = texture2D(uCloud, pc).g * uCloudOn;
  if (cloud < 0.002) return base;
  float t = uTime / CLOUD_T;
  float ph0 = fract(t), ph1 = fract(t + 0.5);
  vec2 wob = vec2(fbm(p * 3.0 + vec2(uTime * 0.01, 0.0)), fbm(p * 3.0 + vec2(4.1, uTime * 0.008))) - 0.5;
  vec2 d0 = vec2(CLOUD_SLIDE * ph0, 0.0) + wob * 0.006, d1 = vec2(CLOUD_SLIDE * ph1, 0.0) + wob * 0.006;
  vec2 q0 = clamp(p - d0, 0.001, 0.999), q1 = clamp(p - d1, 0.001, 0.999);
  vec3 a = mix(base, texture2D(uL0, q0).rgb, texture2D(uCloud, q0).g);
  vec3 b = mix(base, texture2D(uL0, q1).rgb, texture2D(uCloud, q1).g);
  vec3 moved = mix(a, b, abs(1.0 - 2.0 * ph0));
  float mist = smoothstep(0.45, 0.85, fbm(p * vec2(2.2, 5.0) - vec2(uTime * CLOUD_MIST, 0.0)));
  moved += vec3(0.05, 0.08, 0.16) * mist;
  return mix(base, moved, cloud);
}
// ST_FIT_A: the 3D stadium's bottom-left corner in the layer (picture px 1213, 565 in rect 1126,0,1229,628; v up);
// ST_FIT: its stretch so it covers the painted stadium (painted roof top y 12 vs 28, right x 2250 vs 2235)
const vec2 ST_FIT_A = vec2(${((1213-1126)/1229).toFixed(4)}, ${((628-565)/628).toFixed(4)});
const vec2 ST_FIT = vec2(${ST_FIT[0]}, ${ST_FIT[1]});
// premultiplied sample of a layer, transparent outside its rect
vec4 layer(sampler2D t, int i, vec2 uv, vec2 m) {
  vec2 p = layerUv(uv, uD[i], m);
  vec4 r = uR[i];
  vec2 q = (p - r.xy) / (r.zw - r.xy);
  // the 3D stadium is a touch smaller than the one painted in the picture (its roof top and right side showed past it):
  // stretched from its bottom-left corner to cover it, in the hero only (gone as the camera move takes over)
  if (i == 1) q = ST_FIT_A + (q - ST_FIT_A) / mix(vec2(1.0), ST_FIT, 1.0 - uSwap);
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0);
  return texture2D(t, q) * uOn[i];
}
// The ground the landed stadium stands on, seen through the stadium's own end camera (StadiumCam at frame 40 in
// FanNgage_Scene.blend), so its lines converge exactly like the stadium: picture uv -> full render uv (the inverse of
// seqLayer) -> a ray from the camera -> the ground plane. Returns the ground point (xy, Blender units) and the distance
// (z, < 0 where the ray misses the ground)
vec3 groundHit(vec2 uv, vec2 m) {
  vec2 r = 0.5 + ((uv - uPan) / pow(uZ, ${ST_K}) + m * (0.06 - 0.3));
  vec3 d = vec3((r.x - 0.5) * 36.0, (r.y - 0.5) * 36.0 * 1380.0 / 2812.0, -${CAM_END.lens});
  float cp = ${Math.cos(CAM_END.tilt).toFixed(7)}, sp = ${Math.sin(CAM_END.tilt).toFixed(7)}; // tilted from straight down (yaw 0)
  d = vec3(d.x, cp * d.y - sp * d.z, sp * d.y + cp * d.z);
  vec3 o = vec3(${CAM_END.pos.map((v) => v.toFixed(5)).join(', ')});
  if (d.z > -1e-4) return vec3(0.0, 0.0, -1.0);
  float t = (${GROUND_Z} - o.z) / d.z;
  return vec3((o + d * t).xy, t * length(d));               // z: distance from the camera (the stadium is about 8 away)
}
float gridLines(vec2 p, float cell) {
  vec2 q = p / cell;
  vec2 w = fwidth(q);
  vec2 g = abs(fract(q - 0.5) - 0.5) / max(w, 1e-4);
  float cov = 1.0 - min(min(g.x, g.y), 1.0);
  return mix(cov, 0.0, smoothstep(0.25, 0.6, max(w.x, w.y)));  // lines denser than pixels fade away
}
void main() {
  // cover the screen, keeping the players in view on tall screens
  float sa = uRes.x / uRes.y;
  vec2 s = sa > uImgAspect ? vec2(1.0, uImgAspect / sa) : vec2(sa / uImgAspect, 1.0);
  s *= 0.94;                                                   // margin for the parallax
  vec2 c = vec2(s.x < 0.94 ? clamp(0.64, s.x * 0.5, 1.0 - s.x * 0.5) : 0.5, 0.5);
  vec2 uv = (vUv - 0.5) * s + c;
  vec2 m = uMouse * vec2(0.03, -0.018);
  // the stack, bottom first: far (opaque, clamped at its edges), stadium, roof, fans, flag
  // the city fades out slowly on the travel; as it zooms past its own edges they melt into the background (no clamped streaks)
  vec2 fe = layerUv(uv, farD(), m);
  float edgeIn = smoothstep(0.0, 0.06, fe.x) * smoothstep(1.0, 0.94, fe.x) * smoothstep(0.0, 0.06, fe.y) * smoothstep(1.0, 0.94, fe.y);
  vec3 far = farLayer(uv, m) * uCityDim;
  if (uBlur > 0.0001) {                                       // the city goes out of focus as the travel starts (golden-angle disc)
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 24; i++) {
      float fi = float(i) + 0.5;
      float r = sqrt(fi / 24.0) * uBlur, a = fi * 2.39996;
      acc += texture2D(uL0, clamp(fe + vec2(cos(a), sin(a) * uImgAspect) * r, 0.001, 0.999)).rgb;
    }
    far = mix(far, acc / 24.0, smoothstep(0.0, 0.003, uBlur));
  }
  vec3 img = mix(uBg, far, uCity * mix(1.0, edgeIn, smoothstep(0.0, 0.08, uTravel)));
  vec4 l;
  // the stadium's floodlights breathe a little (a slow, uneven swell), so the far scene feels alive
  float landed = smoothstep(0.5, 1.0, uTravel);
  // landed: the grid floor in the stadium's perspective (the GridScan room's lines, laid on its ground), warming to blue
  // round the pointer; it fades in only as the camera move ends, and fades with distance
  float onGround = smoothstep(0.86, 1.0, uTravel) * uGround.w * (1.0 - uDuo);
  if (onGround > 0.001) {
    vec3 gh = groundHit(uv, m);
    if (gh.z > 0.0) {
      float g = max(gridLines(gh.xy, ${GRID_CELL}) * 0.7, gridLines(gh.xy, ${GRID_CELL} * 4.0));
      float far = exp(-max(length(gh.xy) - 3.5, 0.0) * ${GRID_FAR} * 3.0);  // fades out with distance
      vec3 col0 = uLineCol;
      float glow = 0.0;
      if (uGround.z > 0.5) {
        vec3 ph = groundHit(uGround.xy, m);
        if (ph.z > 0.0) { vec2 dd = gh.xy - ph.xy; glow = exp(-dot(dd, dd) / 1.4); }
      }
      img = mix(img, mix(col0, vec3(0.0, 0.48, 1.0), glow * 0.85), g * far * onGround * (1.0 + glow));
      img = mix(img, vec3(0.0, 0.48, 1.0), glow * far * onGround * 0.08);
    }
  }
  // landed: a faint pool of light under it (an oval, softer than the stadium), so it stands on something
  float pool = 0.0;
  {
    vec2 g = (vUv - vec2(uFoot.z, uFoot.x + uFoot.y * 0.16)) / vec2(uFoot.w * 0.75, uFoot.y * 0.34);
    pool = exp(-dot(g, g) * 1.6) * ${POOL} * landed * uSt * (1.0 - max(uDuo, uLook)); // not under the blue look
    img = mix(img, mix(vec3(0.05, 0.14, 0.32), vec3(0.74, 0.83, 0.97), uLight), pool);
  }
  l = layer(uL1, 1, uv, m);
  if (uSeqOn > 0.5) l = mix(l, seqLayer(uv, m), uSwap);       // the still hands over to the camera move
  // in the hero its lower part thins out, so it settles into the stadium painted in the picture under it; full again as
  // it travels into the Challenges
  {
    vec2 sp = layerUv(uv, uD[1], m);
    float sq = (sp.y - uR[1].y) / (uR[1].w - uR[1].y);         // 0 at the layer's foot, 1 at its top
    l *= mix(mix(${HERO_LOW}, 1.0, smoothstep(${HERO_FOOT[0]}, ${HERO_FOOT[1]}, sq)), 1.0, 1.0 - uCity); // exactly as the city fades out
  }
  // landed (seen from the top), low on the screen like the Global Reach globe: its top (the far stand and roof) whole, fading
  // out towards the screen's foot and softly at its sides; back to whole during the hand-over to Solutions
  {
    float capTop = uFoot.x + uFoot.y;                          // its top edge, in screen uv
    float down = mix(${LAND_FADE}, 1.0, smoothstep(0.0, capTop * 0.6, vUv.y));
    float side = 1.0 - smoothstep(0.82, 1.05, abs(vUv.x - uFoot.z) / max(uFoot.w * 0.5, 1e-4));
    l *= mix(1.0, mix(down * side, 1.0, uDuo), landed);
  }
  l.rgb *= uSt;                                               // dimmed in colour only
  // the hand-over: it turns into the Solutions stadium's look (stadium.js: the same duotone, at its opacity as it takes over)
  // It takes that look already as it lands in the Challenges (uLook: whole, no see-through), so the scenes play on the
  // Solutions stadium's colours and the hand-over needs no change of colour
  float duo = max(uDuo, uLook);
  if (duo > 0.0) {
    vec3 c = l.rgb / max(l.a, 1e-4) / max(uSt, 1e-3);
    float lu = pow(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) * ${DUO_K} * mix(${LOOK_K}, 1.0, uDuo), 0.0, 1.0), mix(${LOOK_G}, ${DUO_G}, uDuo)); // the render is lit brighter than the live model: pulled down to match it
    vec3 dk = lu < 0.5 ? mix(vec3(0.01, 0.04, 0.12), vec3(0.0, 0.48, 1.0), lu * 2.0) : mix(vec3(0.0, 0.48, 1.0), vec3(0.85, 0.93, 1.0), lu * 2.0 - 1.0);
    vec3 lt = mix(vec3(0.55, 0.68, 0.86), vec3(0.0, 0.38, 0.85), lu);
    l = mix(l, vec4(mix(dk, lt, uLight), 1.0) * l.a * mix(1.0, ${HAND_OP.toFixed(3)}, uDuo), duo);
  }
  float cov = l.a * uLive;                                    // where the live stadium shows through (its own silhouette, oval fade and all)
  // hovered in the hero, the stadium comes alive like a match night: the bowl and stands light up (brighter, cooler), camera
  // flashes twinkle in the crowd and a haze of floodlight rises over the roof and spills on the city round it (STADIUM_GLOW)
  if (uGlow > 0.001) {
    float g = uGlow * uCity;
    vec2 sp = layerUv(uv, uD[1], m);
    vec2 P = vec2(sp.x * ${IMG_W}.0, (1.0 - sp.y) * ${IMG_H}.0);         // picture px, y down
    vec2 b = (P - ${GLOW.bowl}) / ${GLOW.half};                          // the roof's opening
    float r = pow(pow(abs(b.x), 4.0) + pow(abs(b.y), 4.0), 0.25);
    float bowl = 1.0 - smoothstep(0.8, 1.08, r);
    float stands = bowl * smoothstep(0.42, 0.62, r);
    vec3 lit = l.rgb * ${GLOW.gain} + vec3(0.16, 0.22, 0.3) * l.a * 0.28;   // cool white floodlight
    l.rgb = mix(l.rgb, lit, g * (0.3 + 0.7 * bowl));
    vec2 cell = floor(P / 6.0);
    float ph = fract(uTime * 0.7 + hash(cell) * 9.0);
    float spot = 1.0 - smoothstep(0.12, 0.42, length(fract(P / 6.0) - 0.5));
    float flash = step(${GLOW.flashes}, hash(cell + 17.0)) * smoothstep(0.0, 0.03, ph) * (1.0 - smoothstep(0.05, 0.22, ph));
    l.rgb += vec3(0.85, 0.92, 1.0) * flash * spot * stands * l.a * g * step(0.001, uTime);
    vec2 hb = (P - ${GLOW.haze}) / ${GLOW.hazeR};
    l.rgb += vec3(0.36, 0.6, 1.0) * exp(-dot(hb, hb) * 1.4) * ${GLOW.hazeK} * g;   // additive: light, no cover
  }
  img = l.rgb * (1.0 + 0.05 * sin(uTime * 0.9) * sin(uTime * 0.37 + 1.3)) + img * (1.0 - l.a);
  l = layer(uL2, 2, uv, m) * uNear; img = l.rgb + img * (1.0 - l.a);   // the roof, fans and flag fade first
  l = layer(uL3, 3, uv, m) * uNear; img = l.rgb + img * (1.0 - l.a);
  l = layer(uL4, 4, uv, m) * uNear; img = l.rgb + img * (1.0 - l.a);
  img = (img - 0.5) * 1.06 + 0.5;                              // a little contrast
  float lum = dot(img, vec3(0.299, 0.587, 0.114));
  img = clamp(mix(vec3(lum), img, 1.08), 0.0, 1.0);            // and saturation

  // the black fog: a soft bank that rolls back to the right as the pointer moves right (more picture) and in again as it
  // moves left. Its edge is wide and billowing (domain-warped, drifting noise), never a straight line; plus cursor ink
  vec2 su = vUv;
  vec2 fp = su * vec2(sa, 1.0);
  vec2 warp = vec2(fbm(fp * 1.4 + vec2(uTime * 0.02, 0.0)), fbm(fp * 1.4 + vec2(5.2, 1.3) - vec2(0.0, uTime * 0.018)));
  float n = fbm(fp * 2.0 + warp * 1.8 + vec2(uTime * 0.03, -uTime * 0.012));
  float edge = mix(1.6, 1.15 - uReveal * 1.6, uIntro);
  float region = smoothstep(edge - 0.2, edge + 0.2, su.x + (n - 0.5) * 0.55);
  // cursor ink, heavily blurred (centre + three rings of taps, rotated per ring) so the reveal melts in with a wide, soft edge
  vec2 px = vec2(1.0 / sa, 1.0) * 0.03;
  float ink = texture2D(uInk, su).b * 0.1;
  for (int i = 0; i < 10; i++) {
    float a = float(i) * 0.6283;
    vec2 o1 = vec2(cos(a), sin(a)) * px;
    vec2 o2 = vec2(cos(a + 0.31), sin(a + 0.31)) * px * 2.2;
    vec2 o3 = vec2(cos(a + 0.16), sin(a + 0.16)) * px * 3.6;
    ink += texture2D(uInk, su + o1).b * 0.04 + texture2D(uInk, su + o2).b * 0.03 + texture2D(uInk, su + o3).b * 0.02;
  }
  ink *= uInkOn;
  float inkMask = smoothstep(0.0, 0.85, ink * 1.6 + (n - 0.5) * 0.15);
  inkMask = inkMask * inkMask * (3.0 - 2.0 * inkMask); // ease the falloff so there is no visible rim
  float mask = clamp(max(max(region, inkMask), smoothstep(0.0, 0.5, uFly)), 0.0, 1.0); // the fly-in shows it all

  vec3 veilDark = img * mix(0.15, 0.04, smoothstep(0.35, 0.75, n)); // the fog is uneven: thicker in the denser puffs
  vec3 veilLight = mix(img, vec3(1.0), 0.88);
  vec3 hidden = mix(veilDark, veilLight, uLight);
  float textSide = smoothstep(0.62, 0.0, su.x) * 0.45 * (1.0 - smoothstep(0.0, 0.6, uFly));        // keep the text side calm even when revealed
  vec3 shown = mix(img, uBg, textSide);
  vec3 col = mix(hidden, shown, mask);
  float vig = smoothstep(1.25, 0.35, length((su - 0.5) * vec2(1.0, 1.25)));
  col = mix(uBg, col, mix(mix(0.55, 1.0, vig), 1.0, smoothstep(0.2, 1.0, uFly)));
  gl_FragColor = vec4(col, uFade * (1.0 - uHand) * (1.0 - cov));            // hands over to the Solutions stadium drawn under it
}`;

export function createHero(stage, { reduced, fluid }) {
  const state = { zoom: 1, fade: 1, intro: reduced ? 1 : 0, video: 0, travel: 0 }; // video: 1 while the Book a Demo film plays; travel: 0 hero .. 1 Challenges
  const host = document.querySelector('.hero__copy');
  const loader = new THREE.TextureLoader();
  const prep = (t) => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  Promise.all(LAYERS.map((L) => loader.loadAsync(L.src))).then((ts) => {
    ts.forEach((t, i) => { mat.uniforms['uL' + i].value = prep(t); mat.uniforms.uOn.value[i] = 1; });
    loader.load(CLOUDS, (c) => { mat.uniforms.uCloud.value = c; mat.uniforms.uCloudOn.value = 1; }); // no mask, no drift
    ready = true;
    loadSeq();
  }).catch(() => loader.load(FALLBACK.src, (t) => { // flat picture: one far layer, nothing above it
    mat.uniforms.uL0.value = prep(t);
    mat.uniforms.uImgAspect.value = FALLBACK.w / FALLBACK.h;
    ready = true;
  }));
  let ready = false;
  // the camera-move frames: fetched after the layers, decoded as needed; two textures hold the pair on screen
  const seqImgs = [];
  const seqTex = [new THREE.Texture(), new THREE.Texture()].map((t) => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
  const seqOn = [-1, -1];
  let seqLoaded = 0;
  function loadSeq() {
    for (let i = 0; i < SEQ.n; i++) {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { im.ok = true; seqLoaded++; if (seqLoaded === SEQ.n) mat.uniforms.uSeqOn.value = 1; };
      im.src = SEQ.src(i); seqImgs.push(im);
    }
  }
  // the pair on screen: frames i and i + 1. The two textures ping-pong, so a step to the next pair uploads only the one
  // new frame (the other is already there); the frames just ahead and behind are decoded in advance so an upload never waits
  const seqPair = (i) => {
    const want = [i, i + 1];
    for (const f of want) {
      if (seqOn.includes(f) || !seqImgs[f]?.ok) continue;
      const slot = want.includes(seqOn[0]) ? 1 : 0;
      const t = seqTex[slot], im = seqImgs[f];
      // three allocates a texture's storage once, at its first image's size: the sharper stop frames are larger, so a
      // change of size frees the slot first (else the upload would not fit and the old frame would stay on screen)
      if (t.image && (t.image.naturalWidth !== im.naturalWidth || t.image.naturalHeight !== im.naturalHeight)) t.dispose();
      t.image = im; t.needsUpdate = true; seqOn[slot] = f;
    }
    const a = seqOn.indexOf(i), b = seqOn.indexOf(i + 1);
    if (a >= 0 && b >= 0) { mat.uniforms.uSeqA.value = seqTex[a]; mat.uniforms.uSeqB.value = seqTex[b]; }
    for (let k = i - 2; k <= i + 4; k++) { const im = seqImgs[k]; if (im?.ok && !im.warm) { im.warm = true; im.decode?.().catch(() => {}); } }
    return a >= 0 && b >= 0;
  };
  const stageEl = document.querySelector('.depth__stage');
  const solEl = document.querySelector('#solutions');
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      uL0: { value: null }, uL1: { value: null }, uL2: { value: null }, uL3: { value: null }, uL4: { value: null }, uCloud: { value: null }, uInk: { value: null },
      uR: { value: LAYERS.map((L) => uvRect(L.rect)) }, uD: { value: LAYERS.map((L) => L.depth) }, uOn: { value: [1, 0, 0, 0, 0] },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2() }, uCloudOn: { value: 0 }, uImgAspect: { value: IMG_W / IMG_H },
      uReveal: { value: 0.45 }, uZoom: { value: 1 }, uFade: { value: 1 }, uIntro: { value: state.intro },
      uTime: { value: 0 }, uLight: { value: 0 }, uGlow: { value: 0 }, uInkOn: { value: fluid ? 1 : 0 }, uBg: { value: new THREE.Vector3() },
      uSeqA: { value: seqTex[0] }, uSeqB: { value: seqTex[1] }, uSeqMix: { value: 0 }, uSeqOn: { value: 0 }, uSwap: { value: 0 },
      uPan: { value: new THREE.Vector2(ZC[0], ZC[1]) }, uZc: { value: new THREE.Vector2(ZC[0], ZC[1]) }, uSeqK: { value: new THREE.Vector2(SEQ_K[0], SEQ_K[1]) },
      uZ: { value: 1 }, uNear: { value: 1 }, uCity: { value: 1 }, uCityDim: { value: 1 }, uSt: { value: 1 }, uTravel: { value: 0 }, uBlur: { value: 0 }, uFly: { value: 0 }, uHand: { value: 0 }, uDuo: { value: 0 }, uFoot: { value: new THREE.Vector4(-1, 0.3, 0.5, 0.4) }, uChal: { value: new THREE.Vector4(-1, 0, 0, 0) }, uLook: { value: 0 }, uLive: { value: 0 }, uGround: { value: new THREE.Vector4() }, uLineCol: { value: new THREE.Color() },
    },
    transparent: true, depthTest: false, depthWrite: false,
  });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const mouse = new THREE.Vector2();
  let onScreen = true;
  const u_visible = () => onScreen;
  // the scroll into the Challenges, from state.travel (depth.js): roof, fans and flag fade first, the city slowly; the picture
  // scales about the stadium and carries it to the middle of the Challenges (the infographic's centre), where it ends
  // ST_END infographic widths wide and dimmed under the cards, while the frames swing the camera down and round
  function travel(size) {
    const u = mat.uniforms, e = state.travel;
    const stTop = stageEl ? stageEl.getBoundingClientRect().top : 0;
    onScreen = !stageEl || stTop > -size.h;
    // the hand-over: as the Solutions section comes up the stadium stays where it landed (the stage scrolls away round it)
    // while this picture fades out over the Solutions stadium, which starts from the same view (stadium.js)
    const hand = solEl ? Math.min(1, Math.max(0, (size.h - solEl.getBoundingClientRect().top) / size.h)) : 0;
    const lift = Math.min(0, stTop);
    u.uDuo.value = state.travel > 0.999 ? sm(DUO0, DUO1, hand) : 0;
    u.uHand.value = state.travel > 0.999 ? sm(SWAP0, HAND_FADE, hand) : 0;
    // one continuous move, in two halves with a scroll stop between (depth.js): k1 hero -> the ice hockey arena in the middle
    // of the screen, k2 -> landed at the foot of the Challenges. Zoom, turn (the frames) and glide all run together; the
    // page's glide (snap.js) eases each half, so these run linearly with it
    const k1 = Math.min(1, e / 0.5), k2 = Math.max(0, (e - 0.5) / 0.5);
    u.uFly.value = sm(0, 0.6, k1);                        // the fans, roof and flag rush past and out of the frame
    u.uTravel.value = k2;
    u.uNear.value = 1 - sm(0.12, 0.5, k1);
    u.uCity.value = 1 - sm(0.15, 0.7, k1);                // the city fades as the stadium turns away from it
    u.uCityDim.value = 1 - (1 - CITY_DIM) * sm(0, 0.25, k1);
    u.uBlur.value = 0;
    u.uSt.value = light;
    u.uSwap.value = sm(0.0, 0.05, k1);
    u.uLook.value = 0;
    const fp = e * (SEQ.n - 1), i0 = Math.min(SEQ.n - 2, Math.floor(fp));
    const paired = e > 0 && seqPair(i0);
    u.uSeqMix.value = paired ? fp - i0 : 0;
    // picture uv of a screen point, as in the shader
    const sa = size.w / size.h, ia = u.uImgAspect.value;
    const s = sa > ia ? [1, ia / sa] : [sa / ia, 1]; s[0] *= 0.94; s[1] *= 0.94;
    const cx = s[0] < 0.94 ? Math.min(1 - s[0] * 0.5, Math.max(s[0] * 0.5, 0.64)) : 0.5;
    const toPic = (x, y) => [(x - 0.5) * s[0] + cx, (y - 0.5) * s[1] + 0.5];   // screen uv (y up) -> picture uv
    const zFor = (wpx, share) => wpx / ((share * size.w) / s[0]);           // the zoom that shows a frame's stadium wpx wide
    // the mid stop: the arena centred at MID_Y
    const mw = Math.min(size.w * MID_W, (size.h * MID_H) / MID.aspect), mh = mw * MID.aspect;
    const mTop = size.h * (1 - MID_Y) - mh / 2;
    const P1 = toPic(0.5 + (mw * MID.cx) / size.w, 1 - (mTop + mw * MID.top) / size.h), z1 = zFor(mw, MID.share);
    // landed: LAND_W of the screen wide, its top LAND_TOP_H of the screen's height above the foot
    const tx = 0.5, sw = size.w * LAND_W, sh = sw * ST_ASPECT;
    const top = size.h * (1 - LAND_TOP_H);
    let ty = 1 - (top + sw * LAND_TOP) / size.h;
    u.uFoot.value.set(1 - (top + sh) / size.h, sh / size.h, tx, sw / size.w);
    // the hand-over: it sinks and grows gently as the Solutions section comes up
    const hg = state.travel > 0.999 ? sm(0, 1, hand) : 0;
    ty -= HAND_DROP * hg;
    const P2 = toPic(tx, ty), z2 = zFor(sw, ROOF_W);
    const L = (a, b, k) => a + (b - a) * k;
    const pan = e <= 0.5 ? [L(ZC[0], P1[0], k1), L(ZC[1], P1[1], k1)] : [L(P1[0], P2[0], k2), L(P1[1], P2[1], k2)];
    u.uPan.value.set(pan[0], pan[1]);
    const zs = e <= 0.5 ? Math.exp(Math.log(Math.max(0.05, z1)) * k1) : Math.exp(L(Math.log(Math.max(0.05, z1)), Math.log(Math.max(0.05, z2)), k2));
    const zg = zs * (1 + HAND_GROW * hg);
    u.uZ.value = Math.pow(zg, 1 / ST_K);
    // the full render frame on screen (as seqLayer maps it, with the pointer's parallax), for the hand-over
    const Zk = zg, mx = u.uMouse.value.x * 0.03 * 0.24, my = -u.uMouse.value.y * 0.018 * 0.24;
    landState.kx = Zk / s[0]; landState.ky = Zk / s[1];
    landState.tx = 2 * (mx * Zk + u.uPan.value.x - cx) / s[0];
    landState.ty = 2 * (my * Zk + u.uPan.value.y - 0.5) / s[1];
    landState.on = state.travel > 0.999 && u.uSeqOn.value > 0 && size.w > 900 ? 1 : 0;   // landed (desktop): the live 3D stadium can take over (stadium.js)
    landState.hand = hand;
    chalState.dx = (mx * Zk / s[0]) * size.w;            // the pointer's parallax on the landed stadium, in px (chalScenes.js)
    chalState.dy = -(my * Zk / s[1]) * size.h - lift;    // (it lands lift px below the figure's centre)
  }
  let reveal = 0.45;
  let landT = -1, light = 1, stGlow = 0;

  return {
    state,
    resize({ w, h }) { mat.uniforms.uRes.value.set(w, h); },
    update({ t, dt, size }) {
      const u = mat.uniforms;
      // after the Challenges the stage scrolls away: the stadium follows the infographic (travel reads its live position)
      // and the picture stops drawing once the stage is off screen
      // the landing: the stadium dims on its last approach, then its lights blink on
      if (state.travel > 0.985) { if (landT < 0) landT = t; } else landT = -1;
      const lt = LIGHTS.t, x = landT < 0 || reduced ? -1 : t - landT;
      const on = x < 0 ? 0 : x < lt[0] ? 0 : x < lt[1] ? 1 : x < lt[2] ? 0.15 : x < lt[3] ? 1 : x < lt[4] ? 0.3 : sm(lt[4], lt[5], x);
      const glow = x > lt[4] ? 0.12 * Math.exp(-(x - lt[5]) * 2.5) * sm(lt[4], lt[5], x) : 0;
      light = reduced ? 1 : landT < 0 ? 1 - (1 - LIGHTS.dim) * sm(0.86, 0.985, state.travel) : LIGHTS.dim + (1 - LIGHTS.dim) * on + glow;
      travel(size);
      // landed, nothing hovered: the dim, soft frames; while a challenge's scene plays the crisp live 3D stadium (stadium.js, the
      // same view) takes over from them in LIVE_T s
      const liveTo = landState.on && landState.liveReady && !reduced && landState.hand < 0.15 && chalState.i >= 0 ? 1 : 0;
      landState.live += (liveTo - landState.live) * Math.min(1, dt / LIVE_T);
      if (Math.abs(liveTo - landState.live) < 0.002) landState.live = liveTo;
      if (!liveTo) landState.live = 0;   // leaving the landing (scrolling back up): the frames take over at once, no holes for a frame
      u.uLive.value = landState.live;
      chalState.vis = state.travel > 0.999 ? 1 - u.uDuo.value : 0;
      u.uChal.value.set(chalState.i, chalState.k * chalState.vis, chalState.t, chalState.w);
      const visible = state.fade > 0.002 && onScreen;
      if (fluid) fluid.params.hero = visible && state.travel < 0.3; // slower, wider ink while the hero is on screen
      if (!visible) return;
      const k = 1 - Math.exp(-dt * 3.2);
      const tx = pointer.active && !reduced ? (pointer.x / size.w) * 2 - 1 : 0;
      const ty = pointer.active && !reduced ? (pointer.y / size.h) * 2 - 1 : 0;
      mouse.x += (tx - mouse.x) * k;
      mouse.y += (ty - mouse.y) * k;
      const target = pointer.active && !reduced ? Math.min(1, Math.max(0, (pointer.x / size.w - 0.18) / 0.72)) : 0.45;
      reveal += (target - reveal) * k * 0.8;
      u.uMouse.value.copy(mouse);
      {
        // the pointer in picture uv (the shader's cover mapping) for the floor's glow; the line colour as the GridScan room
        const sa = size.w / size.h, ia = IMG_W / IMG_H;
        const sx = (sa > ia ? 1 : sa / ia) * 0.94, sy = (sa > ia ? ia / sa : 1) * 0.94;
        const cx = sx < 0.94 ? Math.min(Math.max(0.64, sx * 0.5), 1 - sx * 0.5) : 0.5;
        const on = pointer.active && !reduced && pointer.x > -999;
        u.uGround.value.set((pointer.x / size.w - 0.5) * sx + cx, (1 - pointer.y / size.h - 0.5) * sy + 0.5, on ? 1 : 0,
          0);   // (no floor grid under the new stadium: it was drawn through the old top-down end camera)
        u.uLineCol.value.setRGB(0.62 - 0.22 * theme.light, 0.66 - 0.23 * theme.light, 0.74 - 0.24 * theme.light);
        groundState.on = 0;
        // on the stadium? (its roof outline in picture px, a superellipse; the hero only, at rest)
        const px = u.uGround.value.x * IMG_W, py = (1 - u.uGround.value.y) * IMG_H;
        const ex = Math.abs(px - 1731) / 520, ey = Math.abs(py - 288) / 278;
        const over = on && state.travel < 0.01 && Math.pow(ex ** 4 + ey ** 4, 0.25) < 1;
        stGlow += ((over ? 1 : 0) - stGlow) * (1 - Math.exp(-dt / (over ? GLOW.in : GLOW.out) * 2.2));
        u.uGlow.value = stGlow < 0.002 ? 0 : stGlow;
      }
      u.uReveal.value = reveal;
      u.uZoom.value = state.zoom;
      u.uFade.value = state.fade * (1 - state.video);
      u.uIntro.value = state.intro;
      u.uTime.value = reduced ? 0 : t; // reduced motion: still clouds, still fog
      u.uLight.value = theme.light;
      u.uBg.value.setScalar(theme.light);
      u.uInk.value = fluid ? fluid.texture : null;
      // the copy comes into focus as the picture is veiled (pointer left), and softens as it is revealed (right)
      if (host && !reduced) {
        const f = Math.max(0, (reveal - 0.35) / 0.65);
        host.style.setProperty('--focus-o', (1 - f * 0.62).toFixed(3));
        host.style.setProperty('--focus-blur', `${(f * 4).toFixed(2)}px`);
        host.style.setProperty('--focus-x', `${(-mouse.x * 12).toFixed(1)}px`);
      }
    },
    renderPre(r) { if (ready && state.fade * (1 - state.video) > 0.002 && u_visible()) r.render(scene, cam); },
  };
}
