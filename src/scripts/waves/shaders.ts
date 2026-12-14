// GLSL ES 3.00 sources for the full-site wave background.
// One fullscreen triangle; every pixel evaluates a stack of silk-like wave layers.

export const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uRes;           // canvas size in device pixels
uniform float uTime;          // seconds since start
uniform float uScroll;        // scroll position in viewport heights
uniform vec2  uMouse;         // cursor in shader space (aspect-corrected)
uniform float uMouseInfl;     // 0..1 cursor influence (eased in JS)
uniform vec4  uRipples[8];    // xy = centre, z = birth time (s), w = amplitude (0 = unused)
uniform int   uLayers;        // number of wave layers (3 on low-end devices, 5 otherwise)
uniform vec3  uBaseA;         // deep background
uniform vec3  uBaseB;         // lighter background
uniform vec3  uLineCol;       // wave line colour
uniform vec3  uHi;            // silver highlight
uniform vec3  uAccent;        // restrained cyan accent
uniform float uLineAlpha;     // overall line strength

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * aspect, uv.y * 2.0 - 1.0);

  // Scrolling drifts the whole field gently, so the waves feel continuous across sections
  p.y += uScroll * 0.35;

  // Cursor: a soft radial push plus a small swirl that fades with distance
  vec2 dm = p - uMouse;
  float r2m = dot(dm, dm);
  float infl = uMouseInfl * exp(-r2m * 2.6);
  vec2 q = p + normalize(dm + vec2(1e-5)) * infl * 0.14 + vec2(-dm.y, dm.x) * infl * 0.12;

  // Click and touch ripples: expanding rings that fade out and blend into the field
  float rippleH = 0.0;
  for (int k = 0; k < 8; k++) {
    vec4 r = uRipples[k];
    if (r.w <= 0.0) continue;
    float age = uTime - r.z;
    if (age < 0.0) continue;
    vec2 dr = q - r.xy;
    float dist = length(dr);
    float x = (dist - age * 0.6) * 9.0;
    float env = r.w * exp(-age * 0.45) * (1.0 - exp(-age * 5.0));
    float w = sin(x) * exp(-x * x * 0.12);
    q += normalize(dr + vec2(1e-5)) * w * env * 0.09;
    rippleH += w * env;
  }

  // Background: a slow vertical blend between the two base tones
  float drift = 0.08 * sin(uTime * 0.05 + p.x * 0.4);
  vec3 col = mix(uBaseA, uBaseB, clamp(uv.y * 0.9 + 0.1 + drift, 0.0, 1.0));

  // Layered silk waves. Back layers are slower and dimmer; front layers are faster and brighter.
  for (int i = 0; i < 5; i++) {
    if (i >= uLayers) break;
    float fi = float(i);
    float depth = fi / 4.0;
    float spd = mix(0.5, 1.0, depth);
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0; // alternate directions for depth
    float t = uTime * spd;

    vec2 lp = q * vec2(1.0 + 0.05 * fi, 1.0);

    // Height field: layered sines plus slow value-noise warp, which gives the silk quality
    float h = lp.y * (1.0 + 0.10 * fi);
    h += 0.20 * sin(lp.x * 1.2 + dir * t * 0.16 + fi * 1.7);
    h += 0.09 * sin(lp.x * 2.6 - dir * t * 0.22 + lp.y * 1.3 + fi * 2.1);
    float wn = vnoise(vec2(lp.x * 0.8 + dir * t * 0.05, lp.y * 1.1 - t * 0.04 + fi * 3.0));
    h += 0.14 * (wn - 0.5);
    h += rippleH * 0.10 * (1.0 - depth * 0.4);

    // Contour lines of the height field: fine, luminous, anti-aliased
    float density = 13.0 + 3.0 * fi;
    float s = h * density;
    float f = fract(s);
    float dist = min(f, 1.0 - f);
    float aa = fwidth(s);
    float lw = 0.045 + 0.01 * depth;
    float line = 1.0 - smoothstep(lw, lw + aa * 1.6, dist);
    float a = uLineAlpha * (0.35 + 0.65 * depth);
    col = mix(col, uLineCol, line * a);

    // Silver crests catch the light sparingly
    float crest = smoothstep(0.86, 1.0, 0.5 + 0.5 * sin(h * 9.0 + t * 0.4));
    col += uHi * crest * line * 0.10 * (0.3 + depth);
  }

  // Restrained cyan glow around the cursor and a faint silver lift from ripples
  col += uAccent * uMouseInfl * exp(-r2m * 3.5) * 0.06;
  col += uHi * clamp(abs(rippleH) * 0.03, 0.0, 0.10);

  // Soft vignette for depth
  col *= 1.0 - 0.18 * dot(uv - 0.5, uv - 0.5);

  // Dither to prevent banding in the gradients
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;

  fragColor = vec4(col, 1.0);
}
`;
