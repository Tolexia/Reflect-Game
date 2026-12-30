// All colours are computed in linear light and encoded by three's colorspace chunk.

export const MAX_SEGMENTS = 14
export const MAX_BARS = 8
export const MAX_STONES = 4
export const MAX_CRYSTALS = 5

/** World rectangle covered by the light map; wide enough for ultrawide screens. */
export const LIGHT_AREA = [32, 22]
export const PAPER_SIZE = [72, 50]

export const noise = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`

export const quadVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

/**
 * Light map: rgb = irradiance on the paper, a = distance to the light path.
 * Each beam segment is a real line light, integrated in closed form:
 *   E = integral of h / (D^2 + s^2)^(3/2) ds,  D^2 = d^2 + h^2
 * and is occluded by stones and mirrors through the closest point of the segment.
 */
export const lightFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uArea;
uniform int uSegments, uBars, uStones, uCrystals;
uniform vec4 uSegment[${MAX_SEGMENTS}];
uniform vec3 uSegmentColor[${MAX_SEGMENTS}];
uniform vec4 uBar[${MAX_BARS}];
uniform vec3 uStone[${MAX_STONES}];
uniform vec3 uCrystal[${MAX_CRYSTALS}]; // x, y, charge
uniform vec3 uCrystalColor[${MAX_CRYSTALS}];
const float H = 0.42;

float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }

float visibility(vec2 p, vec2 q) {
  vec2 pq = q - p;
  float len = length(pq);
  float v = 1.0;
  for (int i = 0; i < uStones; i++) {
    vec3 s = uStone[i];
    float t = clamp(dot(s.xy - p, pq) / max(len * len, 1e-4), 0.0, 1.0);
    float d = length(p + pq * t - s.xy) - s.z;
    v *= mix(1.0, smoothstep(-0.05, 0.1 + 0.35 * t * len, d + 0.05), step(0.02, t));
  }
  for (int i = 0; i < uBars; i++) {
    vec2 a = uBar[i].xy, e = uBar[i].zw - a;
    float den = cross2(pq, e);
    if (abs(den) < 1e-4) continue;
    float t = cross2(a - p, e) / den;
    float u = cross2(a - p, pq) / den;
    float w = (0.03 + 0.22 * t * len) / length(e);
    float inside = smoothstep(-w, w, u) * smoothstep(-w, w, 1.0 - u);
    v *= 1.0 - inside * step(0.0, t) * step(t, 0.985) * 0.92;
  }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * uArea;
  vec3 light = vec3(0.0);
  float trace = 10.0;
  for (int i = 0; i < uSegments; i++) {
    vec2 a = uSegment[i].xy, ab = uSegment[i].zw - a;
    float len = length(ab);
    vec2 dir = ab / max(len, 1e-4);
    float s = dot(p - a, dir);
    float c = clamp(s, 0.0, len);
    vec2 q = a + dir * c;
    float perp = dot(p - a, vec2(-dir.y, dir.x));
    trace = min(trace, length(p - q));
    float D2 = perp * perp + H * H;
    float s0 = -s, s1 = len - s;
    float E = H / D2 * (s1 / sqrt(D2 + s1 * s1) - s0 / sqrt(D2 + s0 * s0));
    light += uSegmentColor[i] * E * visibility(p, q);
  }
  for (int i = 0; i < uCrystals; i++) {
    vec2 d = p - uCrystal[i].xy;
    float r2 = dot(d, d);
    light += uCrystalColor[i] * uCrystal[i].z * 1.7 / pow(r2 + 0.5, 1.5) * visibility(p, uCrystal[i].xy);
  }
  gl_FragColor = vec4(light, trace);
}
`

/** Drawn once per level: r = contact shadow, g = soft shadow of the daylight window. */
export const shadeFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uArea;
uniform int uBars, uStones, uCrystals;
uniform vec4 uBar[${MAX_BARS}];
uniform vec3 uStone[${MAX_STONES}];
uniform vec3 uCrystal[${MAX_CRYSTALS}];

float bar(vec2 p, vec4 b) {
  vec2 e = b.zw - b.xy;
  return length(p - b.xy - e * clamp(dot(p - b.xy, e) / dot(e, e), 0.0, 1.0)) - 0.08;
}
float solid(vec2 p) {
  float d = 1e3;
  for (int i = 0; i < uBars; i++) d = min(d, bar(p, uBar[i]));
  for (int i = 0; i < uStones; i++) d = min(d, length(p - uStone[i].xy) - uStone[i].z);
  return d;
}
void main() {
  vec2 p = (vUv - 0.5) * uArea;
  float glassD = 1e3;
  for (int i = 0; i < uCrystals; i++) glassD = min(glassD, length(p - uCrystal[i].xy) - 0.5);
  float contact = 0.75 * exp(-max(solid(p), 0.0) * 7.0) + 0.45 * exp(-max(glassD, 0.0) * 9.0);
  // March from the paper towards the window for a shadow that softens with distance.
  vec2 dir = normalize(vec2(-0.55, 0.8));
  float drop = 0.0;
  for (int i = 1; i <= 8; i++) {
    float t = float(i) * 0.055;
    drop = max(drop, (1.0 - smoothstep(-0.02, 0.03 + t * 0.35, solid(p + dir * t))) * (1.0 - t * 0.9));
  }
  gl_FragColor = vec4(min(contact, 0.85), drop, 0.0, 1.0);
}
`

/** Baked once: r = coating mask, g = fibre, b = wash density. */
export const bakeFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uArea;
${noise}
void main() {
  vec2 p = (vUv - 0.5) * uArea;
  // The emulsion is brushed on by hand, mostly sideways: long streaks, ragged ends.
  float streak = fbm(vec2(p.x * 0.35, p.y * 3.2)) - 0.5;
  float ragX = streak * 1.9 + (fbm(p * vec2(1.0, 7.0)) - 0.5) * 0.7;
  float ragY = (fbm(vec2(p.x * 0.8, p.y)) - 0.5) * 0.5;
  float d = max(abs(p.x) - 7.55 + ragX, abs(p.y) - 4.75 + ragY);
  float coat = 1.0 - smoothstep(-0.03, 0.07, d);
  float fibre = 0.55 * vnoise(p * vec2(46.0, 30.0)) + 0.45 * vnoise(p.yx * vec2(70.0, 22.0) + 9.0);
  float wash = 0.62 * fbm(vec2(p.x * 0.5, p.y * 2.6) + 4.0) + 0.38 * fbm(p * 1.7);
  wash += 0.18 * smoothstep(-0.5, 0.0, d); // pigment pools at the edge
  gl_FragColor = vec4(coat, fibre, wash, 1.0);
}
`

export const paperVertex = /* glsl */ `
varying vec2 vPos;
void main() { vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

export const paperFragment = /* glsl */ `
precision highp float;
varying vec2 vPos;
uniform sampler2D uLight, uBake, uShade;
uniform vec2 uArea, uOrigin;
uniform float uAmbient, uDevelop, uFront;
${noise}
void main() {
  vec2 uv = vPos / uArea + 0.5;
  vec4 light = texture2D(uLight, uv);
  // The paper is larger than its maps: let the light die out before they end.
  vec2 rim = abs(uv - 0.5);
  light.rgb *= 1.0 - smoothstep(0.42, 0.5, max(rim.x, rim.y));
  vec3 bake = texture2D(uBake, uv).rgb;
  vec2 shade = texture2D(uShade, uv).rg;
  float grain = (bake.g - 0.5) * 0.35 + (hash(floor(vPos * 90.0)) - 0.5) * 0.06;

  // Exposure front, travelling out of the last crystal.
  float r = length(vPos - uOrigin) + (bake.b - 0.5) * 1.6;
  float shown = uDevelop > 0.0 ? 1.0 - smoothstep(uFront - 0.9, uFront, r) : 0.0;
  float edge = (r - uFront) * 1.6;
  float front = uDevelop > 0.0 ? exp(-edge * edge) : 0.0;

  vec2 g = abs(fract(vPos + 0.5) - 0.5);
  float grid = (1.0 - smoothstep(0.008, 0.024, min(g.x, g.y))) * step(max(abs(vPos.x) - 7.01, abs(vPos.y) - 4.01), 0.0);

  vec3 cream = vec3(0.80, 0.74, 0.62) * (1.0 + grain);
  vec3 undeveloped = vec3(0.115, 0.27, 0.46) * (0.72 + 0.6 * bake.b + grain);
  undeveloped += grid * 0.05;
  vec3 prussian = mix(vec3(0.002, 0.026, 0.13), vec3(0.016, 0.115, 0.34), bake.b) * (1.0 + grain * 1.4);
  float line = 1.0 - smoothstep(0.035, 0.065, light.a + (bake.g - 0.5) * 0.03);
  float bleed = exp(-light.a * 3.2);
  prussian = mix(prussian, vec3(0.13, 0.36, 0.64), bleed * 0.6);
  prussian = mix(prussian, vec3(0.90, 0.92, 0.90), max(line, grid * 0.16));

  vec3 night = mix(cream * 0.8, undeveloped, bake.r) * (uAmbient * vec3(0.5, 0.72, 1.0) * (1.0 - shade.r) + light.rgb * 0.66 * (1.0 - 0.45 * shade.r));
  night = night / (1.0 + night * 0.35);
  vec3 day = mix(cream, prussian, bake.r) * 0.98 * (1.0 - 0.62 * max(shade.r * 0.8, shade.g));
  vec3 color = mix(night, day, shown) + front * vec3(0.55, 0.75, 1.0) * 0.7;
  color *= 1.0 - 0.55 * smoothstep(8.0, 17.0, length(vPos * vec2(1.0, 1.25))) ;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

export const solidVertex = /* glsl */ `
varying vec3 vNormal, vWorld, vLocal;
void main() {
  vLocal = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

const studio = /* glsl */ `
// A drawing table lit by one long window and a small lamp.
vec3 studio(vec3 r) {
  float window = smoothstep(0.35, 0.5, r.z) * (1.0 - smoothstep(0.45, 0.62, abs(r.x + 0.35))) * smoothstep(-0.25, 0.0, r.y);
  float lamp = smoothstep(0.93, 0.98, dot(r, normalize(vec3(0.62, -0.35, 0.7))));
  return vec3(0.05, 0.08, 0.13) + vec3(0.75, 0.88, 1.0) * window + vec3(1.0, 0.85, 0.65) * lamp * 0.9;
}
`

export const glassFragment = /* glsl */ `
precision highp float;
varying vec3 vNormal, vWorld, vLocal;
uniform vec3 uTint;
uniform float uGlow, uDay, uBody;
${studio}
void main() {
  vec3 n = normalize(vNormal), v = normalize(cameraPosition - vWorld);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fresnel = 0.06 + 0.94 * pow(1.0 - ndv, 3.0);
  vec3 refl = studio(reflect(-v, n)) * mix(0.75, 1.35, uDay);
  vec3 through = studio(refract(-v, n, 0.68) * vec3(1.0, 1.0, -1.0));
  vec3 body = uTint * (uBody + through * 0.3);
  refl = mix(refl, refl * uTint, min(1.0, uBody * 1.4));
  float core = exp(-dot(vLocal.xy, vLocal.xy) * 5.0);
  // Lit glass keeps its facets: each one catches the inner light differently.
  float facet = 0.62 + 0.38 * dot(n, normalize(vec3(-0.45, 0.6, 0.66)));
  vec3 lit = mix(uTint, vec3(1.0), 0.12 + 0.75 * core) * (0.95 * facet + 0.6 * core);
  vec3 color = mix(body + refl * (0.3 + fresnel), lit + refl * 0.3, uGlow);
  float alpha = clamp(mix(0.30 + uBody * 0.55 + fresnel * 0.6 + refl.r * 0.35, 0.93, uGlow), 0.0, 1.0);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`

export const metalFragment = /* glsl */ `
precision highp float;
varying vec3 vNormal, vWorld, vLocal;
uniform vec3 uTint;
uniform float uGloss, uDay;
uniform sampler2D uLight;
uniform vec2 uArea;
${studio}
void main() {
  vec3 n = normalize(vNormal), v = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
  // Pick up the light of the paper just outside the face.
  vec3 near = texture2D(uLight, (vWorld.xy + n.xy * 0.3) / uArea + 0.5).rgb;
  vec3 refl = studio(reflect(-v, n)) * mix(0.8, 1.5, uDay);
  vec3 color = uTint * (refl * uGloss + near * 0.22 * (0.4 + uGloss) + 0.10 + 0.25 * uDay * n.z) + refl * fresnel * 0.4;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

export const beamVertex = /* glsl */ `
attribute vec4 aSegment;
attribute vec3 aColor;
varying vec2 vP;
varying float vLen;
varying vec3 vColor;
const float W = 0.55;
void main() {
  vec2 a = aSegment.xy, d = aSegment.zw - a;
  vLen = length(d);
  vec2 dir = d / max(vLen, 1e-4);
  vP = vec2(mix(-W, vLen + W, position.x + 0.5), position.y * 2.0 * W);
  vColor = aColor;
  vec2 w = a + dir * vP.x + vec2(-dir.y, dir.x) * vP.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 0.3, 1.0);
}
`

export const beamFragment = /* glsl */ `
precision highp float;
varying vec2 vP;
varying float vLen;
varying vec3 vColor;
uniform float uOpacity;
void main() {
  float x = vP.x - clamp(vP.x, 0.0, vLen);
  float d = length(vec2(x, vP.y));
  float core = exp(-d * d * 1500.0);
  float inner = exp(-d * d * 170.0) * 0.5;
  float halo = pow(max(0.0, 1.0 - d / 0.55), 3.0) * 0.20;
  gl_FragColor = vec4((vec3(1.0) * core + vColor * (inner + halo)) * uOpacity, 1.0);
}
`

export const flareVertex = /* glsl */ `
attribute vec4 aFlare; // x, y, size, strength
attribute vec3 aColor;
varying vec2 vP;
varying vec3 vColor;
void main() {
  vP = position.xy * 2.0;
  vColor = aColor * aFlare.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(aFlare.xy + position.xy * 2.0 * aFlare.z, 0.42, 1.0);
}
`

export const flareFragment = /* glsl */ `
precision highp float;
varying vec2 vP;
varying vec3 vColor;
uniform float uOpacity;
void main() {
  float d = length(vP);
  float fall = pow(max(0.0, 1.0 - d), 2.5);
  float hot = exp(-d * d * 60.0);
  gl_FragColor = vec4((vColor * fall * 0.6 + vec3(hot) * min(1.0, vColor.r + vColor.g)) * uOpacity, 1.0);
}
`
