import { deformGLSL } from '../deform';
import { LIGHT, PRINT, WAKE, INKS, scalar as f, vector as v } from './look';

const meshSpace = `
layout(location=0) in vec3 position;
uniform vec3 uMin, uExtent;
uniform float uTurn, uPitch, uRoll, uChestTurn;
uniform vec2 uNod;
uniform highp vec3 uKey;
${deformGLSL}
vec4 shadowClip(vec3 world) {
  vec3 p = world - ${v(LIGHT.center)};
  vec3 horizontal = normalize(vec3(uKey.z, 0., -uKey.x));
  vec2 xy = vec2(dot(p, horizontal), dot(p, cross(uKey, horizontal)));
  return vec4(xy / ${f(LIGHT.extent)}, -dot(p, uKey) / ${f(LIGHT.shadowHalfDepth)}, 1.);
}`;

export const shadowVS = `#version 300 es
${meshSpace}
void main() {
  vec3 p = uMin + position*uExtent, unused = vec3(0.);
  twist(p, unused, uTurn, uPitch, uRoll, uChestTurn, uNod);
  gl_Position = shadowClip(p);
}`;
export const shadowFS = `#version 300 es
precision mediump float;
void main() {}`;

export const sceneVS = `#version 300 es
${meshSpace}
layout(location=1) in vec2 oct;
layout(location=2) in vec2 baked;
uniform mat4 uView;
out vec3 world, normal, shadowCoord;
out vec2 surface;
void main() {
  world = uMin + uExtent*position;
  normal = vec3(oct, 1.-abs(oct.x)-abs(oct.y));
  normal.xy -= max(-normal.z,0.) * mix(vec2(-1.),vec2(1.),greaterThanEqual(oct,vec2(0.)));
  twist(world, normal, uTurn, uPitch, uRoll, uChestTurn, uNod);
  normal = normalize(normal);
  shadowCoord = .5 + .5*shadowClip(world + normal*${f(LIGHT.normalBias)}).xyz;
  surface = baked;
  gl_Position = uView * vec4(world,1.);
}`;

export const sceneFS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world, normal, shadowCoord;
in vec2 surface;
uniform sampler2DShadow uDepth;
uniform float uDistance;
uniform highp vec3 uKey;
out vec4 pixel;
float sunlight() {
  if (any(lessThan(shadowCoord,vec3(0.))) || any(greaterThan(shadowCoord,vec3(1.)))) return 1.;
  float sum = 0.;
  for (int j=-1; j<=1; j+=2) for (int i=-1; i<=1; i+=2) {
    vec2 offset = vec2(i,j) * ${f(LIGHT.tapSpacing / LIGHT.shadowSize)};
    sum += texture(uDepth, vec3(shadowCoord.xy + offset, shadowCoord.z));
  }
  return .25 * sum;
}
void main() {
  vec3 key = uKey;
  vec3 n = normalize(normal), eye = normalize(vec3(0.,0.,uDistance) - world);
  float ao = surface.x;
  float sun = sunlight();
  float wrapped = clamp((dot(n,key) + ${f(LIGHT.wrap)}) / ${f(1+LIGHT.wrap)}, 0., 1.);
  float direct = pow(wrapped, ${f(LIGHT.falloff)}) * mix(${f(LIGHT.shadowFloor)},1.,sun);
  float sky = (.5 + .5*n.y) * ${f(LIGHT.skyWeight)};
  float bounce = max(0.,dot(n,normalize(${v(LIGHT.fill)}))) * ${f(LIGHT.fillWeight)};
  float tone = (sky + bounce)*ao*ao + direct*${f(LIGHT.keyWeight)}*mix(${f(LIGHT.occludedKey)},1.,ao);
  float crease = smoothstep(${f(LIGHT.cavityStart)}, ${f(LIGHT.cavityEnd)}, 1.-surface.y);
  tone *= 1. - ${f(LIGHT.creaseWeight)}*crease;

  float glint = sun*ao*pow(max(dot(n,normalize(eye+key)),0.), ${f(LIGHT.specPower)});
  float grazing = pow(1.-clamp(dot(n,eye),0.,1.), ${f(LIGHT.fresnelPower)});
  float edge = grazing*smoothstep(${f(LIGHT.rimMask[0])},${f(LIGHT.rimMask[1])},dot(n,normalize(${v(LIGHT.rim)})));
  tone += ${f(LIGHT.specWeight)}*glint + ${f(PRINT.rimAmt)}*edge;
  tone = pow(clamp(tone*${f(PRINT.exposure)},0.,1.), ${f(PRINT.gamma)});
  pixel = vec4(tone, 0., 0., 1.);
}`;

export const screenVS = `#version 300 es
void main() {
  const vec2 corners[3] = vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));
  gl_Position = vec4(corners[gl_VertexID],0.,1.);
}`;

export const trailFS = `#version 300 es
precision highp float;
uniform sampler2D uHistory;
uniform vec2 uViewport;
uniform vec4 uStroke;
uniform float uStrength, uDecay;
out vec4 pixel;
void main() {
  ivec2 site = ivec2(gl_FragCoord.xy);
  vec3 old = texelFetch(uHistory, site, 0).rgb;
  vec2 point = gl_FragCoord.xy * uViewport / vec2(textureSize(uHistory,0));
  vec2 segment = uStroke.zw-uStroke.xy;
  float square = max(dot(segment,segment),.0001);
  float along = clamp(dot(point-uStroke.xy,segment)/square,0.,1.);
  vec2 delta = point - (uStroke.xy + along*segment);
  float deposit = uStrength * exp(-dot(delta,delta)/${f(WAKE.radius ** 2)});
  float remaining = max(0.,old.r*uDecay-${f(WAKE.floorDecay)});
  vec2 direction = mix(old.r>0. ? old.gb : vec2(.5), .5+.5*segment*inversesqrt(square), deposit);
  pixel = vec4(remaining+(1.-remaining)*deposit,direction,1.);
}`;

export const ink = (value: readonly number[]) => v(value.map(channel => channel/255));

export const screenRank = `
float rank4(ivec2 p) {
  // Interleave two base-four digits to build the ordered threshold.
  ivec2 q = p & 3;
  int swapBits = q.x ^ q.y;
  int rank = (swapBits & 1)*8 + (q.y & 1)*4 + (swapBits & 2) + (q.y >> 1);
  return (float(rank)+.5)*.0625;
}`;

export const compFS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource, uTrail, uAtlas;
uniform vec3 uLens;
uniform vec4 uTileBox;
uniform float uAltStep;
bool atCharacter, atImage;
float stepPx;
uniform bool uImage, uCharacter;
uniform ivec4 uTile;
uniform vec4 uRect, uSealRect, uKeep[4];
uniform int uCount, uRingCount;
uniform vec3 uRings[3];
uniform vec2 uViewport;
uniform float uIntro, uScan, uCellPx, uDpr, uTime, uDissolve, uTravelScale, uSeal, uAngle;
out vec4 pixel;
${screenRank}
float noise(uint seed) {
  seed ^= seed >> 16;
  seed *= 0x7feb352du;
  seed ^= seed >> 15;
  seed *= 0x846ca68bu;
  return float(seed ^ (seed >> 16)) * (1./4294967296.);
}
vec2 css(vec2 cell) {
  vec2 p = (cell+.5)*stepPx/uDpr;
  return vec2(p.x,uViewport.y-p.y);
}
vec4 samplePage(vec2 cell) {
  ivec2 size = textureSize(uSource,0);
  ivec2 sampleCell = ivec2(floor(cell));
  if (atCharacter) {
    vec2 uv = (css(cell)-uTileBox.xy)/uTileBox.zw;
    if (any(lessThan(uv,vec2(0.))) || any(greaterThanEqual(uv,vec2(1.)))) return vec4(0.);
    // Integrate the covered area of each source texel, including fractional
    // edges. Tile-local bounds keep even the smallest marks on their own frame.
    vec2 size = vec2(uTile.zw);
    vec2 halfCell = .5*stepPx/uDpr*size/uTileBox.zw;
    vec2 lo = uv*size-halfCell, hi = uv*size+halfCell;
    ivec2 start = max(ivec2(floor(lo)),ivec2(0));
    ivec2 end = min(ivec2(ceil(hi)),uTile.zw);
    float light = 0., weight = 0.;
    for (int y=start.y;y<end.y;y++) for (int x=start.x;x<end.x;x++) {
      vec2 p = vec2(x,y);
      vec2 overlap = min(hi,p+1.)-max(lo,p);
      vec4 source = texelFetch(uAtlas,uTile.xy+ivec2(x,y),0);
      float area = overlap.x*overlap.y*source.a;
      light += area*source.r;
      weight += area;
    }
    float fade = min(min(uv.x,1.-uv.x)/.04,(654.-uv.y*700.)/24.);
    if (weight<2.*halfCell.x*halfCell.y || rank4(ivec2(cell))>=fade) return vec4(0.);
    return vec4(light/max(weight,.000001),0.,0.,1.);
  }
  if (atImage) {
    vec2 local = css(cell) - (uRect.xy+.5*uRect.zw);
    float c = cos(uAngle), s = sin(uAngle);
    local = mat2(c,-s,s,c)*local;
    if (any(greaterThan(abs(local),.5*uRect.zw))) return vec4(0.);
    float scale = max(uRect.z/float(size.x), uRect.w/float(size.y));
    sampleCell = ivec2(floor(.5*vec2(size)+local/scale));
  }
  if (any(lessThan(sampleCell,ivec2(0))) || any(greaterThanEqual(sampleCell,size))) return vec4(0.);
  vec4 value = texelFetch(uSource,sampleCell,0);
  if (atImage) value.rg = vec2(dot(value.rgb,vec3(.299,.587,.114)),0.);
  return value;
}
void main() {
  vec2 screen = vec2(gl_FragCoord.x/uDpr,uViewport.y-gl_FragCoord.y/uDpr);
  bool alternate = uLens.z>0. && distance(screen,uLens.xy)<uLens.z;
  atCharacter = alternate != uCharacter;
  atImage = atCharacter || (uImage && !uCharacter);
  stepPx = alternate ? uAltStep : uCellPx;
  ivec2 cell = ivec2(floor(gl_FragCoord.xy/stepPx));
  vec2 point = css(vec2(cell));
  float ordered = rank4(cell);
  pixel = vec4(0.);
  if (uIntro < 1. && uIntro <= .62*ordered+.38*clamp(1.-point.y/uViewport.y,0.,1.)) return;
  for (int i=0;i<uCount;i++) {
    vec2 outside = max(uKeep[i].xy-point,point-uKeep[i].zw) - ${f(PRINT.padding)};
    if (length(max(outside,0.)) < ordered*${f(PRINT.feather)}) return;
  }
  if (uSeal>0. && length((point-uSealRect.xy)/uSealRect.zw-.5) > mix(1.,.5,uSeal)) return;
  vec2 sampleAt = vec2(cell);
  vec2 uv = (sampleAt+.5)*stepPx/(uViewport*uDpr);
  vec3 trail = (atImage && !atCharacter) ? vec3(0.) : texture(uTrail,uv).rgb;
  float amount = smoothstep(${f(WAKE.onset)},${f(WAKE.full)},trail.r);
  float threshold = ordered;
  bool spark = false;
  uint seed = uint(cell.x)*0x9e3779b9u + uint(cell.y)*0x85ebca6bu;
  float cellsPerPx = uDpr/stepPx;
  if (uDissolve>0.) {
    // Invert a cell-aligned translation: each source column falls at its
    // own speed. Cull and screen the source cell, so its dot travels intact.
    if (uDissolve>=1.) return;
    float travel = uDissolve * cellsPerPx * uTravelScale;
    float drift = round(travel*${f(PRINT.dissolveDrift)}*.25);
    sampleAt.x -= drift;
    float column = noise(uint(int(sampleAt.x))*0x9e3779b9u);
    sampleAt.y += round(travel*(${f(PRINT.fallStart)}+${f(PRINT.fallRange)}*column));
    ivec2 source = ivec2(sampleAt);
    seed = uint(source.x)*0x9e3779b9u+uint(source.y)*0x85ebca6bu;
    if (noise(seed)<uDissolve) return;
    threshold = rank4(source);
  }
  vec2 contourAt = sampleAt;
  float ring = 0.;
  bool leading = false;
  for (int i=0; i<uRingCount; i++) {
    float depth = uRings[i].z-distance(point,uRings[i].xy);
    if (depth>=0. && depth<28.) {
      ring = max(ring,1.-smoothstep(0.,28.,depth));
      leading = leading || depth<3.;
    }
  }
  float wakeAmount = amount;
  amount = max(amount,ring);
  if (amount>0.) {
    seed += uint(floor(uTime*${f(PRINT.grainHz)}))*0x27d4eb2du;
    vec2 jitter = vec2(noise(seed),noise(seed+1u))*2.-1.;
    vec2 path = (trail.gb*2.-1.) * (${f(PRINT.smear)}*noise(seed+2u));
    path.y += ${f(PRINT.lift)}*noise(seed+3u);
    sampleAt += cellsPerPx*amount*(${f(PRINT.scatter)}*jitter-amount*path);
    // Reverse the screen in the wake core so the grain survives quantization.
    threshold = mix(ordered, mix(1.-ordered,noise(seed+4u),.35), smoothstep(${f(WAKE.grainStart)},${f(WAKE.grainFull)},amount));
    spark = noise(seed+5u) > 1.-${f(PRINT.sparks)}*wakeAmount*wakeAmount;
  }
  float below = uScan-(uViewport.y-gl_FragCoord.y/uDpr);
  bool scanning = !atImage && below>=0. && below<36.;
  if (scanning) {
    if (samplePage(vec2(cell)).a<.5) return;
    ivec2 block = cell/2;
    sampleAt = vec2(block*2)+.5;
    threshold = noise(uint(block.x)*0x9e3779b9u+uint(block.y)*0x85ebca6bu);
  }
  vec4 sampleInk = samplePage(sampleAt);
  if (atCharacter) {
    if (sampleInk.a>.5) {
      float level = min(2.,pow(sampleInk.r,.72)*2.45);
      float index = floor(level)+float(fract(level)>threshold);
      vec3 color = index<.5 ? ${ink(INKS.deep)} : index<1.5 ? ${ink(INKS.ink)} : ${ink(INKS.paper)};
      if (sampleInk.r>.68 && threshold<.07) color=${ink(INKS.sun)};
      pixel = vec4(color,1.);
      if (amount>.15 && noise(seed+11u)<amount*.55) pixel.rgb=${ink(INKS.deep)};
    }
    return;
  }
  if (scanning && sampleInk.a<.5) sampleInk = samplePage(vec2(cell));
  if (sampleInk.a<.5) return;
  // A reversed one-pixel screen has much the same average grey on a moving face.
  // Deposit ink across the stroke and annulus so their shapes survive at reading distance.
  sampleInk.r *= 1.-.50*amount;
  // Only the contour facing the rim source receives lime. Use the mesh
  // coverage before the copy keep-outs, so text cutouts never gain outlines.
  bool rim = !atImage && samplePage(contourAt).a >= .5 && samplePage(contourAt+vec2(2.,1.)).a < .5;
  vec3 color;
  if (rim || (scanning && below<1.) || (leading && noise(seed+6u)<.02)) {
    color = ${ink(INKS.sun)};
  } else if (sampleInk.r>threshold) {
    color = spark ? ${ink(INKS.sun)} : ${ink(INKS.paper)};
  } else {
    color = sampleInk.r<${f(PRINT.deep)}*rank4(ivec2(contourAt)+ivec2(1,3)) ? ${ink(INKS.deep)} : ${ink(INKS.ink)};
  }
  pixel = vec4(color,1.);
}`;
