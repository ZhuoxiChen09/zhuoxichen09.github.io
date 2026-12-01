import { yawScale } from './anchors';
import type { Pose } from './scenes';

// One point per CSS print cell. Sampling the mip chain averages the dots
// already present in the source portrait before printing at screen scale.
const vertex = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec4 uRect;
uniform vec2 uViewport, uPointer;
uniform float uCell, uDpr, uYaw, uWake, uAngle, uDissolve, uFront, uSeal;
out vec3 ink;
out float coverage;
const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main(){
  int columns = int(ceil(uRect.z/uCell));
  ivec2 cell = ivec2(gl_VertexID % columns, gl_VertexID / columns);
  vec2 local = (vec2(cell)+.5)*uCell;
  vec2 uv = local/uRect.zw;
  vec2 pixels = vec2(textureSize(uSource,0));
  float scale = max(uRect.z/pixels.x,uRect.w/pixels.y);
  float lod = max(0.,log2(uCell/scale));
  vec2 sampleUV = (uv-.5)*uRect.zw/(pixels*scale)+.5;
  vec4 sampled = textureLod(uSource,sampleUV,lod);
  vec3 rgb = sampled.rgb;
  float tone = clamp((dot(rgb,vec3(.30,.59,.11))-.262)/.586,0.,1.);
  float jitter = (bayer[(cell.x%4)+(cell.y%4)*4] / 16. - .47)*.035;
  float seed = fract(sin(dot(vec2(cell),vec2(12.9898,78.233)))*43758.5453);
  local.x += uYaw * uRect.z * ${yawScale} * sin(3.14159*uv.y);
  local -= uRect.zw*.5;
  local = mat2(cos(uAngle),sin(uAngle),-sin(uAngle),cos(uAngle))*local;
  vec2 pos = uRect.xy + uRect.zw*.5 + local;
  pos += uDissolve*vec2((seed-.5)*180.,60.+420.*seed);
  float wake = uWake * exp(-length(pos-uPointer)/46.);
  coverage = smoothstep(.025,.105,tone+jitter)*(1.-uDissolve)*sampled.a;
  coverage *= mix(1.,1.-smoothstep(.47,.50,length(uv-.5)),uSeal);
  float radius = sqrt(max(0.,tone+jitter))*.58;
  gl_PointSize = max(1.,2.*radius*uCell*uDpr);
  gl_Position = vec4(pos/uViewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  ink = mix(vec3(.051,.208,.137),vec3(.914,.890,.816),smoothstep(.08,.17,tone));
  if(tone>.62 && seed>.986-wake*.045) ink=vec3(.843,.949,.392);
  ink *= 1.-.35*uDissolve;
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 ink;
in float coverage;
out vec4 color;
void main(){
  float alpha=(1.-smoothstep(.34,.5,length(gl_PointCoord-.5)))*coverage;
  if(alpha<.012) discard;
  color=vec4(ink,alpha);
}`;

export function makePrint(canvas: HTMLCanvasElement, source: TexImageSource) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  const texture = gl.createTexture();
  function dispose() {
    gl!.deleteProgram(program);
    gl!.deleteTexture(texture);
  }
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    dispose();
    throw new Error(message ?? 'Print shader link failed');
  }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  let current = source;
  let lastTime = -1;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const u = Object.fromEntries(
    [
      'Rect',
      'Viewport',
      'Pointer',
      'Cell',
      'Dpr',
      'Yaw',
      'Wake',
      'Angle',
      'Dissolve',
      'Front',
      'Seal',
    ].map((k) => [k, loc('u' + k)])
  );
  return {
    dispose,
    setSource(next?: HTMLVideoElement | HTMLCanvasElement) {
      const input = next ?? source;
      const time = next instanceof HTMLVideoElement ? next.currentTime : -1;
      if (current === input && lastTime === time) return;
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        input
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      current = input;
      lastTime = time;
    },
    draw(
      p: Pose,
      yaw: number,
      pointer: number[],
      wake: number,
      dissolve = 0,
      cell = 3.6,
      seal = 0
    ) {
      const dpr = Math.min(devicePixelRatio, innerWidth < 900 ? 2 : 1.5);
      const w = Math.round(innerWidth * dpr),
        h = Math.round(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!p.w || !p.h) return;
      gl.uniform4f(u.Rect, p.x, p.y, p.w, p.h);
      gl.uniform2f(u.Viewport, innerWidth, innerHeight);
      gl.uniform2f(u.Pointer, pointer[0], pointer[1]);
      gl.uniform1f(u.Dpr, dpr);
      gl.uniform1f(u.Cell, cell);
      gl.uniform1f(u.Yaw, yaw);
      gl.uniform1f(u.Angle, p.angle);
      gl.uniform1f(u.Wake, wake);
      gl.uniform1f(u.Dissolve, dissolve);
      gl.uniform1f(u.Front, -0.25);
      gl.uniform1f(u.Seal, seal);
      gl.drawArrays(
        gl.POINTS,
        0,
        Math.ceil(p.w / cell) * Math.ceil(p.h / cell)
      );
    },
  };
}
