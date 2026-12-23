import {bindTexture, colorTarget, linkPass, texture} from './gl';
import {INKS, PRINT, scalar} from './look';
import {ink, screenRank} from './shaders';
import type {Rect} from './camera';
import {featureMaps} from './features';

export interface PassView {
  time: number;
  block: number;
  head: number;
  cx: number;
  eye: number;
  keep: Rect[];
}

const squares = `
uniform vec2 viewport;
// The figure's own axis. The introduction sits beside it.
uniform float cx;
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
  vec2 axis = vec2(cx,eye);
  vec2 origin = vec2(cx,viewport.y) + block*(vec2(site)-vec2(7.5,20.5));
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

const column = `
uniform float head, eye;
vec2 slot(float order) {
  return vec2(cx,eye+head*(.13+1.30*(order-.5)));
}`;

const mapVS = `#version 300 es
precision highp float;
uniform highp sampler2D layer;
uniform float depth;
${squares}
${column}
void main() {
  ivec2 size = textureSize(layer,0);
  ivec2 site = ivec2(gl_VertexID,gl_InstanceID);
  float value = texelFetch(layer,site,0).r;
  float order = (float(site.y*size.x+site.x)+.5)/float(size.x*size.y);
  float flatten = smoothstep(0.,1.,((seconds-1.5)/.35-.38*order)/.62);
  if (depth>0.) flatten=0.;
  float scale = head*.82/float(size.x);
  vec2 local = (vec2(site)+.5-.5*vec2(size))*scale;
  // Rotate each receding plane about its horizontal centre line.
  float angle = depth*.28;
  float distanceToCamera = 3.4*head;
  float perspective = distanceToCamera/(distanceToCamera+depth*head-local.y*sin(angle));
  vec2 axis = vec2(cx,eye+head*(.14-.27*depth));
  vec2 plane = axis+vec2(local.x,local.y*cos(angle))*perspective;
  vec2 pos = mix(plane,slot(order),flatten);
  float arc = 4.*flatten*(1.-flatten);
  pos.y -= .22*arc*length(plane-slot(order));
  float edge = mix(scale*perspective,head*1.30/336.,flatten);
  paint = vec4(value,depth,depth>0. ? smoothstep(1.50,1.78,seconds) : 0.,0.);
  gl_PointSize=edge;
  gl_Position=vec4(pos/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

// Each column entry fans out into the corresponding patch of screened
// Character cells. The endpoints come from the normal print compositor.
const unfoldVS = `#version 300 es
precision highp float;
uniform highp sampler2D grid;
uniform float cell;
${squares}
${column}
void main() {
  ivec2 site=ivec2(gl_VertexID,gl_InstanceID);
  paint=texelFetch(grid,site,0);
  if (paint.a<.5) {gl_Position=vec4(2.,2.,0.,1.); return;}
  vec2 dest=(vec2(site)+.5)*cell;
  dest.y=viewport.y-dest.y;
  vec2 relative = (dest-vec2(cx,eye))/head;
  vec2 region = clamp(floor(16.*relative+vec2(8.,9.)),vec2(0.),vec2(15.,20.));
  float order=(region.y*16.+region.x+.5)/336.;
  vec2 start=slot(order);
  float delay=.36*clamp(length(relative)+.14*fract(dot(vec2(site),vec2(.37,.61))),0.,1.);
  float t=smoothstep(0.,1.,((seconds-1.85)/.39-delay)/.64);
  vec2 pos=mix(start,dest,t);
  float arch=t*(1.-t)*4.;
  pos.y-=arch*(.22*length(dest-start)+.04*head);
  pos.x+=arch*head*.13*(fract(order*79.)-.5);
  gl_PointSize=mix(head*1.30/336.,cell,t);
  gl_Position=vec4(pos/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

// Keep the same padded, screened boundaries even when a single particle
// grows wider than a whole paragraph. Mask at the destination pixel.
const printFS = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 viewport;
uniform vec4 blocked[6];
uniform float pitch, seconds;
flat in vec4 paint;
out vec4 color;
${screenRank}
void main() {
  vec2 at = vec2(gl_FragCoord.x,viewport.y-gl_FragCoord.y);
  float rank = rank4(ivec2(gl_FragCoord.xy/pitch));
  // Once seated, inherit the compositor's exact cell-centred clearance.
  for (int k=0;k<6 && seconds<2.24;k++) {
    vec2 delta = max(blocked[k].xy-at,at-blocked[k].zw)-${scalar(PRINT.padding)};
    if (length(max(delta,0.))<rank*${scalar(PRINT.feather)}) discard;
  }
  if (paint.a==1.) { color=paint; return; }
  if (rank<paint.b) discard;
  float back=smoothstep(0.,1.,paint.g);
  float level=mix(.22+2.4*paint.r,.12+.88*paint.r,back);
  float tone=floor(level)+float(fract(level)>rank);
  vec3 ink=tone<.5 ? ${ink(INKS.deep)} : tone<1.5 ? ${ink(INKS.ink)} : ${ink(INKS.paper)};
  if (tone>2.5 && rank<.07) ink=${ink(INKS.sun)};
  color=vec4(ink,1.);
}`;

export function forwardRenderer(gl: WebGL2RenderingContext) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const input = linkPass(gl,inputVS,printFS);
  const maps = featureMaps(gl);
  const plane = linkPass(gl,mapVS,printFS);
  const unfold = linkPass(gl,unfoldVS,printFS);
  const grid = colorTarget(gl,false);
  const programs = [input,maps.convolution,plane,unfold];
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
  function start(image: HTMLImageElement, poster: HTMLImageElement) {
    maps.compute(poster);
    bindTexture(gl,0,photo);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  }
  function draw(view: PassView, cell=4) {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    view.keep.forEach((r,i)=>mask.set([r.x,r.y,r.x+r.w,r.y+r.h],4*i));
    const program = view.time<.8 ? input : view.time<1.85 ? plane : unfold;
    const u = program.uniforms;
    gl.useProgram(program.program);
    gl.uniform2f(u.viewport,w,h);
    gl.uniform4fv(u.blocked,mask);
    gl.uniform1f(u.pitch,PRINT.cellCss);
    gl.uniform1f(u.seconds,view.time);
    gl.uniform1f(u.eye,view.eye);
    gl.uniform1f(u.cx,view.cx);
    if (program===unfold) {
      gl.uniform1f(u.head,view.head);
      gl.uniform1f(u.cell,cell);
      gl.uniform1i(u.grid,0);
      bindTexture(gl,0,grid.color);
      gl.drawArraysInstanced(gl.POINTS,0,Math.ceil(w/cell),Math.ceil(h/cell));
      return;
    }
    if (program===plane) {
      gl.uniform1f(u.head,view.head);
      gl.uniform1i(u.layer,0);
      maps.layers.forEach(({target,width,height},i)=>{
        const start=[.8,1,1.2][i];
        if (view.time<start || (i<2 && view.time>=1.78)) return;
        const step = (at:number)=>Math.max(0,Math.min(1,(view.time-at)/.18));
        const depth = (i<1 ? step(1) : 0) + (i<2 ? step(1.2) : 0);
        bindTexture(gl,0,target.color);
        gl.uniform1f(u.depth,depth);
        gl.drawArraysInstanced(gl.POINTS,0,width,height);
      });
      return;
    }
    gl.uniform1f(u.block,view.block);
    bindTexture(gl,0,photo);
    gl.uniform1i(u.uGhost,0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,16*21);
  }
  function dispose() {
    maps.dispose();
    grid.dispose();
    gl.deleteTexture(photo);
    for (const p of programs) gl.deleteProgram(p.program);
  }
  return {poll,start,draw,dispose,read:maps.read,grid,poster:maps.cartoon};
}
