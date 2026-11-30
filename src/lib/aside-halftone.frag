#version 300 es
precision highp float;
precision highp int;

uniform vec2  u_resolution;
uniform float u_progress;
uniform float u_seed;

out vec4 fragColor;

#define LOOP_RADIUS 0.50
#define CELL 14.0
#define ANGLE 0.785
#define SCALE 1.20
#define WARP 1.50
#define GAIN 1.60
#define TILT 0.25
#define DOT_MAX 1.25

#define PI  3.141592653589793
#define TAU 6.283185307179586

uint hashU(uvec4 v) {
  uint h = v.x * 0x9E3779B1u;
  h ^= v.y + 0x85EBCA6Bu + (h << 6) + (h >> 2);
  h ^= v.z + 0xC2B2AE35u + (h << 6) + (h >> 2);
  h ^= v.w + 0x27D4EB2Fu + (h << 6) + (h >> 2);
  h ^= h >> 15; h *= 0x2C1B3C6Du;
  h ^= h >> 12; h *= 0x297A2D39u;
  h ^= h >> 15;
  return h;
}

float hash41(vec4 p) {
  return float(hashU(uvec4(ivec4(p) + 0x8000))) * (1.0 / 4294967296.0);
}

float vnoise4(vec4 x) {
  vec4 i = floor(x);
  vec4 f = fract(x);
  vec4 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float n0000 = hash41(i + vec4(0.0, 0.0, 0.0, 0.0));
  float n1000 = hash41(i + vec4(1.0, 0.0, 0.0, 0.0));
  float n0100 = hash41(i + vec4(0.0, 1.0, 0.0, 0.0));
  float n1100 = hash41(i + vec4(1.0, 1.0, 0.0, 0.0));
  float n0010 = hash41(i + vec4(0.0, 0.0, 1.0, 0.0));
  float n1010 = hash41(i + vec4(1.0, 0.0, 1.0, 0.0));
  float n0110 = hash41(i + vec4(0.0, 1.0, 1.0, 0.0));
  float n1110 = hash41(i + vec4(1.0, 1.0, 1.0, 0.0));
  float n0001 = hash41(i + vec4(0.0, 0.0, 0.0, 1.0));
  float n1001 = hash41(i + vec4(1.0, 0.0, 0.0, 1.0));
  float n0101 = hash41(i + vec4(0.0, 1.0, 0.0, 1.0));
  float n1101 = hash41(i + vec4(1.0, 1.0, 0.0, 1.0));
  float n0011 = hash41(i + vec4(0.0, 0.0, 1.0, 1.0));
  float n1011 = hash41(i + vec4(1.0, 0.0, 1.0, 1.0));
  float n0111 = hash41(i + vec4(0.0, 1.0, 1.0, 1.0));
  float n1111 = hash41(i + vec4(1.0, 1.0, 1.0, 1.0));

  float a0 = mix(n0000, n1000, u.x);
  float a1 = mix(n0100, n1100, u.x);
  float a2 = mix(n0010, n1010, u.x);
  float a3 = mix(n0110, n1110, u.x);
  float b0 = mix(n0001, n1001, u.x);
  float b1 = mix(n0101, n1101, u.x);
  float b2 = mix(n0011, n1011, u.x);
  float b3 = mix(n0111, n1111, u.x);

  float c0 = mix(a0, a1, u.y);
  float c1 = mix(a2, a3, u.y);
  float d0 = mix(b0, b1, u.y);
  float d1 = mix(b2, b3, u.y);

  return mix(mix(c0, c1, u.z), mix(d0, d1, u.z), u.w) * 2.0 - 1.0;
}

const mat2 FBM_ROT = mat2(0.80, 0.60, -0.60, 0.80);

float fbm4(vec4 p, int octaves, float lacunarity, float gain) {
  float amp = 0.5;
  float sum = 0.0;
  float norm = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    sum += amp * vnoise4(p);
    norm += amp;
    // Only the xy plane turns. zw carry the loop circle, and rotating those
    // would still loop but would drift the two axes out of phase with the
    // pattern, which reads as a wobble rather than a flow.
    p = vec4(FBM_ROT * p.xy, p.zw) * lacunarity + 19.19;
    amp *= gain;
  }
  return sum / max(norm, 1e-5);
}

vec2 loopAxis(float progress, float radius) {
  
  float a = TAU * fract(progress);
  return vec2(cos(a), sin(a)) * radius;
}

float fbmL(vec2 p, vec2 loop, int octaves) {
  return fbm4(vec4(p, loop), octaves, 2.0, 0.5);
}

float bayer2(vec2 a) {
  a = mod(floor(a), 2.0);
  return fract(a.x / 2.0 + a.y * a.y * 0.75);
}
#define bayer4(a) (bayer2(0.5 * (a)) * 0.25 + bayer2(a))
#define bayer8(a) (bayer4(0.5 * (a)) * 0.25 + bayer2(a))

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

vec2 aspectUV(vec2 fragCoord, vec2 res) {
  return (fragCoord - 0.5 * res) / res.y;
}

mat3 rotY(float a) {
  float s = sin(a), c = cos(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotX(float a) {
  float s = sin(a), c = cos(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / u_resolution;
  vec2 loop = loopAxis(u_progress, LOOP_RADIUS);
  float s = floor(u_seed) * 3.7;

  // Screen in pixels, rotated, so the dot pitch is the same at every size
  // relative to the frame height.
  float cellPx = max(5.0, CELL * u_resolution.y / 1080.0);
  vec2 g = rot(ANGLE) * fragCoord / cellPx;
  vec2 cellId = floor(g);
  vec2 local = fract(g) - 0.5;
  // Sample the tone once per dot, at its centre — a dot has one size.
  vec2 centre = rot(-ANGLE) * (cellId + 0.5) * cellPx;
  vec2 p = aspectUV(centre, u_resolution) * SCALE;

  vec2 q = vec2(fbmL(p + s, loop, 3), fbmL(p + vec2(2.9, 4.4) + s, loop, 3));
  float tone = clamp(fbmL(p + WARP * q, loop, 4) * GAIN + 0.5 + (0.5 - uv.y) * TILT, 0.0, 1.0);

  float radius = sqrt(tone) * 0.5 * DOT_MAX;
  float d = length(local);
  float aa = 1.2 / cellPx;
  float ink = 1.0 - smoothstep(radius - aa, radius + aa, d);

  vec3 paper = vec3(233, 227, 208) / 255.0;
  vec3 green = vec3(23, 82, 54) / 255.0;
  fragColor = vec4(mix(paper, green, ink), 1.0);
}

void main() { mainImage(fragColor, gl_FragCoord.xy); }
