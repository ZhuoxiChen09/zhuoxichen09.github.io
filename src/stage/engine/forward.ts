import {bindTexture, linkPass, texture} from './gl';
import {INKS, PRINT, scalar} from './look';
import {ink, screenRank} from './shaders';
import type {Rect} from './camera';

export interface PassView {
  time: number;
  block: number;
  head: number;
  eye: number;
  keep: Rect[];
}

const squares = `
uniform vec2 viewport;
uniform float seconds;
flat out vec4 paint;
const vec3 deep = ${ink(INKS.deep)}, green = ${ink(INKS.ink)};
const vec3 paper = ${ink(INKS.paper)}, sun = ${ink(INKS.sun)};
void square(vec2 center, float edge) {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) - .5;
  vec2 pos = center + edge*corner;
  gl_Position = vec4(pos/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

const inputVS = `#version 300 es
precision highp float;
uniform highp sampler2D uGhost;
uniform float block, eye;
${squares}
void main() {
  ivec2 site = ivec2(gl_InstanceID%16,gl_InstanceID/16);
  float gray = texelFetch(uGhost,site,0).r;
  vec2 axis = vec2(viewport.x*.5,eye);
  vec2 origin = vec2(viewport.x*.5,viewport.y) + block*(vec2(site)-vec2(7.5,20.5));
  vec2 ray = origin-axis;
  float seed = fract(float(gl_InstanceID)*.618034);
  float stagger = .8*(1.-min(1.,length(ray)/(block*14.)))+.2*seed;
  float lift = clamp(((seconds-.30)*2.-.36*stagger)/.64,0.,1.);
  // Each block travels along its own ray, accelerating through the camera plane.
  float z = lift*lift*(1.+.08*seed);
  float scale = 1./max(.025,1.-z);
  float sweep = (.75*float(site.y)/20.+.15*float(site.x)/15.+.1*seed)*.30;
  if (seconds<sweep || z>=.975) { gl_Position=vec4(2.,2.,0.,1.); return; }
  vec3 tone = gray<.32 ? deep : gray<.58 ? green : paper;
  if (gray>.85 && seconds<.30) tone=sun;
  paint=vec4(tone,1.);
  vec2 spread = ray*(1.+.32*lift) + vec2(seed-.5,fract(seed*17.)-.5)*block*lift*1.45;
  square(axis+spread*scale,block*scale);
}`;

// Keep the same padded, screened boundaries even when a single particle
// grows wider than a whole paragraph. Mask at the destination pixel.
const printFS = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 viewport;
uniform vec4 blocked[6];
uniform float pitch;
flat in vec4 paint;
out vec4 color;
${screenRank}
void main() {
  vec2 at = vec2(gl_FragCoord.x,viewport.y-gl_FragCoord.y);
  float rank = rank4(ivec2(gl_FragCoord.xy/pitch));
  for (int k=0;k<6;k++) {
    vec2 delta = max(blocked[k].xy-at,at-blocked[k].zw)-${scalar(PRINT.padding)};
    if (length(max(delta,0.))<rank*${scalar(PRINT.feather)}) discard;
  }
  color=paint;
}`;

export function forwardRenderer(gl: WebGL2RenderingContext) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const input = linkPass(gl,inputVS,printFS);
  const programs = [input];
  const photo = texture(gl,gl.NEAREST);
  const mask = new Float32Array(24);
  let linked = false;
  function poll() {
    if (linked) return true;
    if (parallel && programs.some(p=>!gl.getProgramParameter(p.program,parallel.COMPLETION_STATUS_KHR))) return false;
    for (const p of programs) p.inspect();
    linked = true;
    return true;
  }
  function start(image: HTMLImageElement) {
    bindTexture(gl,0,photo);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  }
  function draw(view: PassView) {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    view.keep.forEach((r,i)=>mask.set([r.x,r.y,r.x+r.w,r.y+r.h],4*i));
    const u = input.uniforms;
    gl.useProgram(input.program);
    gl.uniform2f(u.viewport,w,h);
    gl.uniform4fv(u.blocked,mask);
    gl.uniform1f(u.pitch,PRINT.cellCss);
    gl.uniform1f(u.seconds,view.time);
    gl.uniform1f(u.eye,view.eye);
    gl.uniform1f(u.block,view.block);
    bindTexture(gl,0,photo);
    gl.uniform1i(u.uGhost,0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,16*21);
  }
  function dispose() {
    gl.deleteTexture(photo);
    for (const p of programs) gl.deleteProgram(p.program);
  }
  return {poll,start,draw,dispose};
}
