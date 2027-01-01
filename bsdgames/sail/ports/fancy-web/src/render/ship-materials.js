// How a ship is drawn: planking, sailcloth and rope as extensions of three.js's own materials, so
// they take the scene's sun, sky light, shadows and haze. All three move with the ship's spars:
// each vertex names the spar it belongs to, and `uSpars` says where every spar is now.

import * as THREE from 'three';
import { canvasTexture, oakTexture } from './ship-textures.js';

/** Spar groups in the models: 0 hull, 1-3 masts, 4-15 yards (four a mast), then these two. */
export const SPANKER = 16;
export const BOWSPRIT = 17;
export const SPAR_COUNT = 18;
export const MAX_SAILS = 16;
export const MAX_PORTS = 128;
/** What a gun port shows: its gun run out, its lid shut for heavy weather, or an empty hole. */
export const PORT = { open: 0, shut: 1, lost: 2 };
// Damage-aware planking: up to this many shot holes (charred core, raw splintered rim).
export const MAX_HITS = 24;

const NOISE = /* glsl */ `
float hash21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float hash31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float noise2(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
float layered(vec2 p) { return noise2(p) * 0.55 + noise2(p * 2.1 + 7.0) * 0.3 + noise2(p * 4.3 + 3.0) * 0.15; }`;

// A spar's matrix carries 1 in its last corner while the spar stands and 0 once it is gone.
const SPARS = /* glsl */ `
uniform mat4 uSpars[${SPAR_COUNT}];
uniform vec4 uSnapped; // heights above which the three masts are shot away; the bowsprit's stub length
uniform float uScale;
varying float vShotAway; // above 0 on the part of a mast or bowsprit that has been shot away
bool sparGone(int spar) { return uSpars[spar][3][3] < 0.5; }
// How far a point lies beyond the place where its spar was shot through.
float beyondBreak(vec3 p, int spar) {
  if (spar == 1) return p.y - uSnapped.x;
  if (spar == 2) return p.y - uSnapped.y;
  if (spar == 3) return p.y - uSnapped.z;
  return spar == ${BOWSPRIT} ? -p.z - uSnapped.w : -1.0;
}
vec3 onSpar(vec3 p, int spar) { return (uSpars[spar] * vec4(p * uScale, 1.0)).xyz; }`;

/** The uniforms that place a ship's spars, shared by all her materials. */
export function sparUniforms(scale) {
  return {
    uSpars: { value: Array.from({ length: SPAR_COUNT }, () => new THREE.Matrix4()) },
    uSnapped: { value: new THREE.Vector4(999, 999, 999, 999) },
    uScale: { value: scale },
  };
}

// --- planking, spars and guns ---------------------------------------------------

// Centroid: at the rim of a small triangle a plain varying overshoots, and dark paint would read as
// lit glass.
const HULL_VERTEX = /* glsl */ `
attribute vec4 aPaint;
attribute vec4 aFinish;
attribute vec4 aPart;
attribute vec2 aPlank;
uniform vec4 uPorts[${MAX_PORTS / 4}];
varying vec3 vBody;
varying vec2 vPlank;
centroid varying vec4 vPaint;
centroid varying vec4 vFinish;
centroid varying float vOpening;
${SPARS}
// Barrels and raised lids show at an open port, the shut lid at a shut one.
bool portPartHidden() {
  int kind = int(aPart.z + 0.5);
  if (kind == 0 || kind == 4) return false;
  int port = int(aPart.y + 0.5) - 1;
  int state = int(uPorts[port / 4][port % 4] + 0.5);
  return kind == 3 ? state != ${PORT.shut} : state != ${PORT.open};
}`;

const HULL_PLACE = /* glsl */ `
int spar = int(aPart.x + 0.5);
// all corners of a hidden part land on one point, so nothing of it is drawn
bool hiddenPart = sparGone(spar) || portPartHidden();
vec3 transformed = hiddenPart ? vec3(0.0) : onSpar(position, spar);
vShotAway = beyondBreak(position, spar);`;

const placeHull = (shader) => shader
  .replace('#include <common>', `#include <common>\n${HULL_VERTEX}`)
  .replace('#include <begin_vertex>', `${HULL_PLACE}
vBody = position * uScale;
vPlank = aPlank;
vPaint = aPaint;
vFinish = aFinish;
vOpening = step(3.5, aPart.z);`);

const HULL_SURFACE = /* glsl */ `#include <map_fragment>
if (vShotAway > 0.0) discard;
float glass = step(0.8, vPaint.a);
float painted = step(0.3, vPaint.a) * (1.0 - glass);
float hole = 0.0;
diffuseColor.rgb = mix(vPaint.rgb * vPaint.rgb, uBand, painted);
vec3 plankTexel = texture2D(uOak, vPlank).rgb;
diffuseColor.rgb *= mix(1.0, plankTexel.b * 1.22, vFinish.b);
{
  // years of weather: streaks running down the side, salt and wet toward the waterline
  float grime = layered(vec2(vBody.z * 0.55 + vBody.x, vBody.y * 0.13)) * 0.6 + layered(vec2(vBody.z * 2.6, vBody.y * 0.22)) * 0.4;
  float bare = 1.0 - vFinish.r;
  diffuseColor.rgb *= mix(1.0, 0.66 + 0.62 * grime, 0.75 * bare);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.34, 0.31), smoothstep(3.2, 0.4, vBody.y + grime * 1.4) * bare * 0.16);
  diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(1.1, 0.15, vBody.y + grime * 0.6 - 0.3);
  float n = noise3(vBody * 2.3) * 0.6 + noise3(vBody * 7.1) * 0.4;
  for (int i = 0; i < ${MAX_HITS}; i++) {
    vec4 h = uHits[i];
    if (h.w <= 0.0) continue;
    float d = distance(vBody, h.xyz) / h.w + (n - 0.5) * 0.6;
    if (d > 1.4) continue;
    float core = 1.0 - smoothstep(0.22, 0.27, d);
    // raw oak splintered outward round the hole, in jagged tongues, so a hole reads on a black
    // hull as well as on a pale band
    float tongues = noise3(vBody * 7.0 + h.xyz);
    float splinter = (1.0 - smoothstep(0.27, 0.33 + 0.25 * tongues, d)) * (1.0 - core);
    diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.35, 1.4, d)) * 0.55;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.34, 0.19), splinter * 0.85);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.008, 0.006), core);
    hole = max(hole, core);
  }
  float s = smoothstep(0.55, 0.85, noise3(vBody * 0.35 + 3.0) * 0.7 + noise3(vBody * 1.7) * 0.3 + uSoot * 0.5 - 0.35);
  diffuseColor.rgb *= 1.0 - s * uSoot * 0.8;
}`;

// The models' faces are not all wound the same way, so a surface is lit on the side that is seen.
const FACE_THE_EYE = /* glsl */ `
vec3 normal = normalize(vNormal);
if (dot(normal, vViewPosition) < 0.0) normal = -normal;
vec3 nonPerturbedNormal = normal;`;

const PLANK_RELIEF = /* glsl */ `#include <normal_fragment_maps>
{
  float near = smoothstep(160.0, 30.0, length(vViewPosition)) * vFinish.b * 0.8;
  if (near > 0.0) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 tx = dFdx(vPlank), ty = dFdy(vPlank);
    vec3 T = px * ty.y - py * tx.y, B = py * tx.x - px * ty.x;
    float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
    vec2 slope = (plankTexel.rg * 2.0 - 1.0) * near;
    normal = normalize(normal + T * inv * slope.x + B * inv * slope.y);
  }
}`;

const HULL_GLOW = /* glsl */ `#include <emissivemap_fragment>
{
  // stern windows and lanterns: lamplight inside, the sky on the panes
  float edgeOn = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 4.0);
  vec3 sky = vec3(0.0);
  #if NUM_HEMI_LIGHTS > 0
    sky = hemisphereLights[0].skyColor;
  #endif
  totalEmissiveRadiance += glass * (vPaint.rgb * vPaint.rgb * vec3(1.0, 0.72, 0.4) * 0.55 + sky * (0.05 + 0.4 * edgeOn));
  // firelight through the open ports, and a few scorched seams glowing near the rail
  float f = noise3(vBody * 0.9 + vec3(0.0, -uTime * 2.0, uTime * 0.7));
  float flicker = 0.6 + 0.4 * noise3(vec3(uTime * 6.0, vBody.z * 0.2, 0.0));
  float seam = smoothstep(0.82, 0.95, f) * smoothstep(3.0, 0.0, abs(vBody.y - uRailHeight) * 0.7);
  totalEmissiveRadiance += vec3(1.0, 0.38, 0.08) * uBurn * flicker * (vOpening * 3.5 + seam * 0.8);
}`;

export function hullMaterial(spars, { band, railHeight }) {
  const u = {
    ...spars,
    uPorts: { value: Array.from({ length: MAX_PORTS / 4 }, () => new THREE.Vector4()) },
    uHits: { value: Array.from({ length: MAX_HITS }, () => new THREE.Vector4(0, -999, 0, 0)) },
    uSoot: { value: 0 },
    uBurn: { value: 0 },
    uTime: { value: 0 },
    uOak: { value: oakTexture() },
    uBand: { value: new THREE.Color(band) },
    uRailHeight: { value: railHeight },
  };
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = placeHull(sh.vertexShader)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(uSpars[int(aPart.x + 0.5)]) * normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vBody;
varying vec2 vPlank;
centroid varying vec4 vPaint;
centroid varying vec4 vFinish;
centroid varying float vOpening;
varying float vShotAway;
uniform sampler2D uOak;
uniform vec3 uBand;
uniform vec4 uHits[${MAX_HITS}];
uniform float uSoot;
uniform float uBurn;
uniform float uTime;
uniform float uRailHeight;
${NOISE}`)
      .replace('#include <map_fragment>', HULL_SURFACE)
      // bare metal has only the sun and sky to mirror here, so it keeps some colour of its own
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vFinish.g, 0.95, hole);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.r * 0.5 * (1.0 - hole);')
      .replace('#include <normal_fragment_begin>', FACE_THE_EYE)
      .replace('#include <normal_fragment_maps>', PLANK_RELIEF)
      .replace('#include <emissivemap_fragment>', HULL_GLOW)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vFinish.a;\nreflectedLight.indirectSpecular *= vFinish.a;');
  };
  mat.userData.u = u;
  const shadow = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  shadow.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = placeHull(sh.vertexShader);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShotAway;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (vShotAway > 0.0) discard;');
  };
  return { mat, shadow };
}

// --- sails ----------------------------------------------------------------------

const SAIL_VERTEX = /* glsl */ `
attribute vec3 aHead;   // the point of the yard or stay this vertex hangs from
attribute vec3 aAcross; // how the cloth runs with u, along the head, and with v, down from it
attribute vec3 aDown;
attribute vec4 aSail;   // which sail; 0 square, 1 jib, 2 spanker; spar group
attribute vec4 aCloth;  // u, v, and the sail's width and height in metres
uniform vec2 uSails[${MAX_SAILS}]; // how far set (0 furled … 1, below 0 gone), how torn
uniform float uTime;
uniform float uBillow;  // + fills toward the bow, - aback
uniform float uLee;     // which side the fore-and-aft sails belly to: + starboard
uniform float uFlutter;
varying vec4 vCloth;
varying vec3 vSail;     // which sail, how torn, 1 while rolled up
${SPARS}
${NOISE}
float belly(float u, float v, float kind) {
  float a = max(4.0 * u * (1.0 - u), 0.0);
  if (kind < 0.5) return pow(a, 0.75) * (0.1 + 0.9 * sin(3.14159 * clamp(0.06 + 0.76 * v, 0.0, 1.0)));
  if (kind < 1.5) return pow(max(sin(3.14159 * pow(clamp(u, 0.0, 1.0), 0.85)), 0.0), 0.9) * sin(3.14159 * clamp(v, 0.0, 1.0) * 0.92);
  return pow(a, 0.8) * sin(3.14159 * clamp(v * 0.86 + 0.07, 0.0, 1.0));
}
void sailShape(out vec3 at, out vec3 n, out float rolled) {
  float id = aSail.x, kind = aSail.y;
  float set = max(uSails[int(id + 0.5)].x, 0.0);
  vec2 q = aCloth.xy;
  float fill = kind < 0.5 ? uBillow : abs(uBillow);
  float depth = aCloth.z * (kind < 0.5 ? 0.155 : 0.1) * fill * smoothstep(0.0, 0.9, set);
  depth *= 1.0 + 0.05 * sin(uTime * 1.7 + id * 2.0 + q.x * 3.0);
  vec3 out1 = kind < 0.5 ? vec3(0.0, 0.0, -1.0) : vec3(uLee, 0.0, 0.0);
  const float e = 0.02;
  float b = belly(q.x, q.y, kind);
  float bu = (belly(q.x + e, q.y, kind) - belly(q.x - e, q.y, kind)) / (2.0 * e);
  float bv = (belly(q.x, q.y + e, kind) - belly(q.x, q.y - e, kind)) / (2.0 * e);
  float shiver = sin(uTime * 7.0 + q.y * 9.0 + q.x * 5.0 + id) * uFlutter * set * b * 1.6;
  at = mix(aHead, position, set) + out1 * (b * depth + shiver);
  n = normalize(cross(aAcross + out1 * bu * depth, aDown * max(set, 0.05) + out1 * bv * depth) + 1e-6);
  // below a sixth set, the cloth winds into a roll on its yard, thinner toward the arms
  rolled = smoothstep(0.16, 0.0, set);
  if (rolled > 0.0) {
    float turn = q.y * 8.5;
    float r = (kind < 0.5 ? 0.3 : 0.16) * (0.75 + 0.5 * noise2(vec2(q.x * 14.0, id * 7.0))) * (1.0 - 0.55 * pow(abs(q.x * 2.0 - 1.0), 2.0));
    vec3 side = kind < 0.5 ? vec3(0.0, 0.0, -1.0) : vec3(1.0, 0.0, 0.0);
    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 roll = aHead + side * cos(turn) * r + up * (sin(turn) * r + (kind < 0.5 ? 0.22 : 0.0));
    at = mix(at, roll, rolled);
    n = normalize(mix(n, side * cos(turn) + up * sin(turn), rolled));
  }
}`;

const placeSail = (shader) => shader
  .replace('#include <common>', `#include <common>\n${SAIL_VERTEX}`)
  .replace('#include <begin_vertex>', `
int sailSpar = int(aSail.z + 0.5);
vec3 sailAt; vec3 sailNormal; float sailRolled;
sailShape(sailAt, sailNormal, sailRolled);
vec2 sailState = uSails[int(aSail.x + 0.5)];
vec3 transformed = sailState.x < 0.0 || sparGone(sailSpar) ? vec3(0.0) : onSpar(sailAt, sailSpar);
vCloth = aCloth;
vSail = vec3(aSail.x, sailState.y, sailRolled);
vShotAway = 0.0;`);

// Round shot and chain leave holes: a cell of either grid may hold one, more of them as the
// rigging is cut up. Discards inside a hole and returns how close to a scorched edge this is.
const SAIL_HOLES = /* glsl */ `
varying vec4 vCloth;
varying vec3 vSail;
${NOISE}
float cutHoles(vec2 m) {
  float torn = vSail.y;
  if (torn < 0.01 || vSail.z > 0.5) return 0.0;
  float scorch = 0.0;
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? 1.9 : 3.7;
    vec2 g = m / size + vSail.x * 3.7 + float(k) * 5.0;
    vec2 cell = floor(g);
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
      vec2 c = cell + vec2(a, b);
      if (hash21(c + vSail.x) >= torn * (k == 0 ? 0.42 : 0.34)) continue;
      vec2 away = (g - c - 0.25 - 0.5 * vec2(hash21(c + 3.1), hash21(c + 8.7))) * size;
      away.y *= away.y > 0.0 ? 0.55 : 1.0;
      float r = k == 0 ? 0.16 + 0.32 * hash21(c + 5.0) : 0.45 + 0.95 * torn * hash21(c + 6.0);
      float edge = length(away) - r * (0.7 + 0.6 * noise2(m * 5.0 + c * 3.0));
      if (edge < 0.0) discard;
      scorch = max(scorch, smoothstep(0.22, 0.0, edge));
    }
  }
  return scorch;
}`;

const SAIL_SURFACE = /* glsl */ `#include <map_fragment>
vec2 clothAt = vec2((vCloth.x - 0.5) * vCloth.z, vCloth.y * vCloth.w);
vec3 weave = texture2D(uCanvas, clothAt / 3.2).rgb;
float detail = smoothstep(170.0, 30.0, length(vViewPosition));
{
  vec2 m = clothAt;
  float scorch = cutHoles(m);
  diffuseColor.rgb *= weave.b * 1.22;
  // cloths 62 cm wide sewn edge to edge, reef bands with their points, a roped hem
  float seam = abs(fract(m.x / 0.62) - 0.5) * 0.62;
  diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.035, 0.012, 0.31 - seam) * mix(0.25, 1.0, detail);
  diffuseColor.rgb *= 0.92 + 0.12 * hash21(vec2(floor(m.x / 0.62), vSail.x));
  if (vSquare > 0.5) for (int i = 0; i < 3; i++) {
    float y = vCloth.w * (0.11 + 0.105 * float(i));
    diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(0.15, 0.1, abs(m.y - y));
    float point = length(vec2((fract(m.x / 0.62) - 0.5) * 0.62, (m.y - y - 0.18) * 0.35));
    diffuseColor.rgb *= 1.0 - 0.5 * detail * smoothstep(0.05, 0.02, point);
  }
  float hem = min(min(vCloth.x, 1.0 - vCloth.x) * vCloth.z, min(vCloth.y, 1.0 - vCloth.y) * vCloth.w);
  diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.05, 0.14, hem));
  diffuseColor.rgb *= 0.8 + 0.34 * layered(m * 0.33 + vSail.x * 5.0);
  diffuseColor.rgb *= 1.0 - uSoot * 0.6 * smoothstep(0.3, 0.8, layered(m * 0.3 + 7.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.022, 0.016), scorch * 0.8);
  if (vSail.z > 0.5) diffuseColor.rgb *= 0.72 + 0.28 * sin(vCloth.x * vCloth.z * 4.0 + sin(vCloth.y * 30.0));
}`;

const SAIL_RELIEF = /* glsl */ `#include <normal_fragment_maps>
{
  vec2 crease = (weave.rg * 2.0 - 1.0) * 0.24 * detail;
  vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  normal = normalize(normal + normalize(cross(normal, up) + 1e-4) * crease.x + up * crease.y);
}`;

// The sun shines through canvas: the shaded side of a sail glows warm.
const LIGHT_THROUGH = /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  float behind = max(dot(-normal, directionalLights[0].direction), 0.0) * (1.0 - vSail.z);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    behind *= getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
  #endif
  reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * directionalLights[0].color * behind * 0.42 * vec3(1.0, 0.86, 0.62);
}
#endif`;

// Cloth is lit from both sides, so its shadow is looked up a little toward the sun whichever way it
// faces; pushed the other way, a sail would lie in its own shadow.
const SHADOW_TOWARD_SUN = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
{
  mat4 m = directionalShadowMatrix[0]; // its depth grows away from the sun
  vec3 toSun = -vec3(m[0][2], m[1][2], m[2][2]);
  if (dot(transformNormalByInverseViewMatrix(transformedNormal, viewMatrix), toSun) < 0.0) transformedNormal = -transformedNormal;
}
#endif
#include <shadowmap_vertex>`;

export function sailMaterial(spars) {
  const u = {
    ...spars,
    uSails: { value: Array.from({ length: MAX_SAILS }, () => new THREE.Vector2(1, 0)) },
    uTime: { value: 0 },
    uBillow: { value: 0.8 },
    uLee: { value: 1 },
    uFlutter: { value: 0.1 },
    uGlow: { value: 0 },
    uSoot: { value: 0 },
    uCanvas: { value: canvasTexture() },
  };
  const mat = new THREE.MeshStandardMaterial({ color: '#e7dfca', roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = placeSail(sh.vertexShader)
      .replace('#include <common>', '#include <common>\nvarying float vSquare;')
      .replace('#include <beginnormal_vertex>', `
vec3 seenAt; vec3 seenNormal; float seenRolled;
sailShape(seenAt, seenNormal, seenRolled);
vSquare = 1.0 - step(0.5, aSail.y);
vec3 objectNormal = mat3(uSpars[int(aSail.z + 0.5)]) * seenNormal;`)
      .replace('#include <shadowmap_vertex>', SHADOW_TOWARD_SUN);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uCanvas;
uniform float uGlow;
uniform float uSoot;
varying float vSquare;
${SAIL_HOLES}`)
      .replace('#include <map_fragment>', SAIL_SURFACE)
      .replace('#include <normal_fragment_begin>', FACE_THE_EYE)
      .replace('#include <normal_fragment_maps>', SAIL_RELIEF)
      .replace('#include <lights_fragment_end>', LIGHT_THROUGH)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  mat.userData.u = u;
  const shadow = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  shadow.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = placeSail(sh.vertexShader);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${SAIL_HOLES}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ncutHoles(vec2((vCloth.x - 0.5) * vCloth.z, vCloth.y * vCloth.w));');
  };
  return { mat, shadow };
}

// --- ropes ----------------------------------------------------------------------

export function ropeMaterial(spars) {
  const u = { ...spars, uViewHeight: { value: 720 } };
  const mat = new THREE.MeshLambertMaterial({ color: '#40352b', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aFrom; // where the rope is made fast, and to which spar
attribute vec4 aTo;
attribute vec3 aCord; // thickness and sag in metres; for a ratline, the mast it belongs to
uniform float uViewHeight;
varying float vCover;
${SPARS}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `
int sparA = int(aFrom.w + 0.5), sparB = int(aTo.w + 0.5);
bool parted = sparGone(sparA) || sparGone(sparB) || beyondBreak(aFrom.xyz, sparA) > 0.0 || beyondBreak(aTo.xyz, sparB) > 0.0;
// ratlines hang between shrouds, not on a spar: they go as soon as their mast leans
int ratlineOf = int(aCord.z + 0.5);
if (ratlineOf > 0 && (sparGone(ratlineOf) || uSpars[ratlineOf][1][1] < 0.999)) parted = true;
vShotAway = 0.0;
vec3 ropeA = onSpar(aFrom.xyz, sparA), ropeB = onSpar(aTo.xyz, sparB);
float along1 = position.x;
vec3 transformed = mix(ropeA, ropeB, along1);
transformed.y -= aCord.y * uScale * 4.0 * along1 * (1.0 - along1);`)
      .replace('#include <project_vertex>', `
vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
{
  // never thinner than a pixel: a distant rope fades instead of breaking into dots
  vec3 toEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-mvPosition.xyz);
  vec3 across = normalize(cross((modelViewMatrix * vec4(ropeB - ropeA, 0.0)).xyz + 1e-4, toEye));
  float pixel = (isOrthographic ? 1.0 : -mvPosition.z) * 2.0 / (projectionMatrix[1][1] * uViewHeight);
  float thick = aCord.x * uScale;
  float drawn = max(thick, pixel * 1.15);
  vCover = pow(min(thick / (pixel * 1.15), 1.0), 0.85);
  if (aCord.z > 0.5) vCover *= isOrthographic ? 0.0 : smoothstep(420.0, 60.0, -mvPosition.z);
  mvPosition.xyz += across * drawn * 0.5 * position.y;
}
gl_Position = parted || vCover < 0.02 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCover;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vCover;');
  };
  mat.userData.u = u;
  return mat;
}
