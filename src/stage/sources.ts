import { deformGLSL, landmarks, type BustInfo } from './deform';

export const portrait = '/media/bust-fallback.webp';

export interface PrintSource {
  load(): Promise<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement>;
}

export const still: PrintSource = {
  async load() {
    const image = new Image();
    image.src = portrait;
    await image.decode();
    return image;
  },
};


export async function loadMesh(signal: AbortSignal, progress: (received: number, total: number) => void) {
  const meta = await fetch('/media/bust.json', {signal});
  if (!meta.ok) throw new Error('Bust manifest unavailable');
  const info: BustInfo = await meta.json();
  const vector = (v: number[]) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (!landmarks.every(k => vector(info.anchors[k].p) && vector(info.anchors[k].n)) ||
      !vector(info.bounds.min) || !vector(info.bounds.max) ||
      !Number.isFinite(info.framing.centerY) || !(info.framing.height > 0) ||
      !(info.yaw[0] < 0 && info.yaw[1] > 0) || !(info.bytes > 0 && info.bytes <= 1_800_000))
    throw new Error('Invalid bust manifest');
  const response = await fetch('/media/bust.bin', {signal});
  if (!response.ok || !response.body) throw new Error('Bust data unavailable');
  let received = 0;
  const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      progress(received, Number(response.headers.get('Content-Length')) || info.bytes);
      controller.enqueue(chunk);
    },
  }));
  const file = await new Response(stream).arrayBuffer();
  const magic = new Uint8Array(file, 0, 2);
  const buffer = magic[0] === 0x1f && magic[1] === 0x8b
    ? await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : file;
  const header = new DataView(buffer);
  const vertices = header.getUint32(4, true), indices = header.getUint32(8, true);
  if (header.getUint32(0) !== 0x50374231 || !vertices || !indices || indices % 3 ||
      buffer.byteLength !== 16 + 12 * vertices + 4 * indices) throw new Error('Invalid packed bust');
  const elements = new Uint32Array(buffer, 16 + 12 * vertices);
  if (elements.some(i => i >= vertices)) throw new Error('Invalid bust index');
  return {info, points: new Uint8Array(buffer, 16, vertices * 12), elements};
}
type MeshData = Awaited<ReturnType<typeof loadMesh>>;

export function compileProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message ?? 'Stage program failed to link');
  }
  return program;
}

const meshVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 oct;
layout(location=2) in vec2 baked;
uniform vec3 uMin, uExtent;
uniform float uTurn, uShadowTurn;
uniform mat4 uView;
out vec3 normal, lightPosition;
out vec2 ambient;
const vec3 key = normalize(vec3(.46,.60,-.77));
${deformGLSL}
void main(){
  vec3 p = uMin + position*uExtent;
  vec3 n = vec3(oct, 1.-abs(oct.x)-abs(oct.y));
  n.xy += mix(vec2(1.),vec2(-1.),greaterThanEqual(oct,vec2(0.))) * max(-n.z,0.);
  n = normalize(n);
  vec3 shadowPoint = p, unused = n;
  twist(p, n, uTurn);
  #ifdef SHADOW
    shadowPoint = p;
  #else
    // Sample the last shadow map in the pose that actually cast that map.
    twist(shadowPoint, unused, uShadowTurn);
  #endif
  vec3 right = normalize(cross(vec3(0.,1.,0.), key));
  lightPosition = vec3(dot(shadowPoint,right), dot(shadowPoint,cross(key,right)), -dot(shadowPoint,key))/1.45;
  normal = n;
  ambient = baked;
  #ifdef SHADOW
    gl_Position = vec4(lightPosition,1.);
  #else
    gl_Position = uView*vec4(p,1.);
  #endif
}`;
const litFragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow uShadow;
in vec3 normal, lightPosition;
in vec2 ambient;
out vec4 color;
void main(){
  float lit = texture(uShadow, lightPosition*.5+.5-vec3(0.,0.,.0008));
  float diffuse = max(0.,dot(normalize(normal),normalize(vec3(.46,.60,-.77))))*mix(.38,1.,lit);
  float tone = (.12+.84*diffuse)*mix(.4,1.,ambient.x)*mix(.6,1.,ambient.y);
  color = vec4(vec3(.262+.586*tone),1.);
}`;

export function meshSource(gl: WebGL2RenderingContext, {info, points, elements}: MeshData) {
  const cleanup: (() => void)[] = [];
  const dispose = () => { for (const release of cleanup.reverse()) release(); };
  function program(vs: string, fs: string) {
    const p = compileProgram(gl, vs, fs);
    cleanup.push(() => gl.deleteProgram(p));
    gl.useProgram(p);
    gl.uniform3fv(gl.getUniformLocation(p, 'uMin'), info.bounds.min);
    gl.uniform3fv(gl.getUniformLocation(p, 'uExtent'), info.bounds.max.map((v,k) => v-info.bounds.min[k]));
    return {p, turn: gl.getUniformLocation(p, 'uTurn'), view: gl.getUniformLocation(p, 'uView')};
  }
  function buffer(type: number, data: Uint8Array<ArrayBuffer> | Uint32Array<ArrayBuffer>) {
    const b = gl.createBuffer();
    cleanup.push(() => gl.deleteBuffer(b));
    gl.bindBuffer(type, b);
    gl.bufferData(type, data, gl.STATIC_DRAW);
  }
  function texture(filter: number) {
    const t = gl.createTexture()!;
    cleanup.push(() => gl.deleteTexture(t));
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, filter);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target() {
    const f = gl.createFramebuffer();
    cleanup.push(() => gl.deleteFramebuffer(f));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    return f;
  }
  function checkTarget() {
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('Bust render target unavailable');
  }
  try {
    const depth = program(meshVertex.replace('precision highp float;', '#define SHADOW\nprecision highp float;'),
      '#version 300 es\nprecision mediump float;\nvoid main(){}');
    const lit = program(meshVertex, litFragment);
    const shadowTurn = gl.getUniformLocation(lit.p, 'uShadowTurn');
    const vao = gl.createVertexArray();
    cleanup.push(() => gl.deleteVertexArray(vao));
    gl.bindVertexArray(vao);
    buffer(gl.ARRAY_BUFFER, points);
    buffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0);
    gl.vertexAttribPointer(1, 2, gl.SHORT, true, 12, 6);
    gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 12, 10);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    const shadow = target(), map = texture(gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    checkTarget();
    const figure = target(), tone = texture(gl.NEAREST);
    const z = gl.createRenderbuffer();
    cleanup.push(() => gl.deleteRenderbuffer(z));
    gl.bindRenderbuffer(gl.RENDERBUFFER, z);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tone, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    const indexCount = elements.length;
    let width = 0, height = 0, shadowYaw = Infinity, litYaw = Infinity, aspect = 0;
    return {dispose, info, render(w: number, h: number, yaw: number, view: Float32Array) {
      const resize = w !== width || h !== height;
      if (!resize && yaw === litYaw && view[0] === aspect) return tone;
      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      if (Math.abs(shadowYaw-yaw) >= .035) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow);
        gl.viewport(0, 0, 2048, 2048);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(depth.p);
        gl.uniform1f(depth.turn, yaw);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.5, 2);
        gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        shadowYaw = yaw;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, figure);
      if (resize) {
        gl.bindTexture(gl.TEXTURE_2D, tone);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindRenderbuffer(gl.RENDERBUFFER, z);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        checkTarget();
        width = w; height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(lit.p);
      gl.uniform1f(lit.turn, yaw);
      gl.uniform1f(shadowTurn, shadowYaw);
      gl.uniformMatrix4fv(lit.view, false, view);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      litYaw = yaw; aspect = view[0];
      return tone;
    }};
  } catch (error) {
    dispose();
    throw error;
  }
}
