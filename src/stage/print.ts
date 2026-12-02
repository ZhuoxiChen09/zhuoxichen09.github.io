import type { MeshData } from './sources';
import { camera, type Camera, type Placement, type Rect } from './engine/camera';
import { bindTexture, linkPass, texture } from './engine/gl';
import { PRINT, LIGHT, lightDirection } from './engine/look';
import { meshPasses } from './engine/mesh';
import { printStats } from './engine/probe';
import { screenVS, compFS } from './engine/shaders';
import { cursorTrail } from './engine/trail';

interface Frame {
  view: Camera; pose: Placement; rect: Rect; keep: Rect[];
  intro?: number;
  band?: {active:boolean; row:number; serial:number; reason:string; duration:number};
  rings?: {uniforms:Float32Array; count:number};
  yaw: number; pitch: number; light: Float32Array; cellCss: number; dissolve: number; seal: number;
}

export function makePrint(canvas: HTMLCanvasElement, source: TexImageSource) {
  const context = canvas.getContext('webgl2', {
    alpha:true, antialias:false, depth:false, premultipliedAlpha:false, powerPreference:'high-performance',
  });
  if (!context) return;
  const gl = context;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const composite = linkPass(gl,screenVS,compFS);
  const image = texture(gl);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.disable(gl.BLEND);
  gl.disable(gl.DITHER);
  gl.clearColor(0,0,0,0);
  let mesh: ReturnType<typeof meshPasses> | undefined, trail: ReturnType<typeof cursorTrail> | undefined;
  let current = source, videoTime = -1, ready = false;
  let lastFrame: Frame | undefined;
  let cellWidth = 0, cellHeight = 0, dpr = 1;
  const rectangles = new Float32Array(16);
  const cellCss = Math.min(PRINT.maxCellCss,Math.max(1,Number(new URLSearchParams(location.search).get('cell')) || PRINT.cellCss));

  function poll() {
    if (ready) return true;
    const passes = [composite, ...(mesh?.programs ?? []), ...(trail ? [trail.pass] : [])];
    if (parallel && passes.some(p => !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) return false;
    for (const pass of passes) pass.inspect();
    mesh?.initialize();
    ready = true;
    return true;
  }
  function render(frame: Frame, now: number) {
    lastFrame = frame;
    const { view, pose, rect, keep, yaw, dissolve, seal } = frame;
    const { width, height } = view;
    dpr = Math.min(PRINT.maxDpr,devicePixelRatio);
    const w = Math.round(width*dpr), h = Math.round(height*dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const cellPx = Math.max(1, Math.round(frame.cellCss*dpr));
    cellWidth = Math.ceil(w/cellPx);
    cellHeight = Math.ceil(h/cellPx);
    gl.disable(gl.SCISSOR_TEST);
    const live = mesh && current === source;
    let scene = image, wake = image;
    if (live && mesh && trail) {
      scene = mesh.render(cellWidth,cellHeight,yaw,frame.pitch,frame.light,view);
      wake = trail.draw(width,height,now);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!rect.w || !rect.h) return;
    if (pose.clip) {
      const box = pose.clip;
      const x = Math.floor(box.x*dpr), y = Math.floor((height-box.y-box.h)*dpr);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x,y,Math.ceil((box.x+box.w)*dpr)-x,Math.ceil((height-box.y)*dpr)-y);
    }

    gl.useProgram(composite.program);
    const u = composite.uniforms;
    bindTexture(gl,0,scene);
    bindTexture(gl,1,wake);
    gl.uniform1i(u.uSource,0);
    gl.uniform1i(u.uTrail,1);
    gl.uniform1i(u.uImage,live ? 0 : 1);
    gl.uniform2f(u.uViewport,width,height);
    gl.uniform4f(u.uRect,rect.x,rect.y,rect.w,rect.h);
    gl.uniform1f(u.uAngle,pose.angle);
    gl.uniform1f(u.uSeal,seal);
    gl.uniform1f(u.uDissolve,dissolve);
    gl.uniform1f(u.uTime,now/1000);
    gl.uniform1f(u.uIntro,frame.intro ?? 1);
    gl.uniform1f(u.uScan,dissolve===0 && frame.band?.active ? frame.band.row : -10000);
    gl.uniform1i(u.uRingCount,frame.rings?.count ?? 0);
    if (frame.rings?.count) gl.uniform3fv(u.uRings,frame.rings.uniforms);
    gl.uniform1f(u.uDpr,dpr);
    gl.uniform1f(u.uCellPx,cellPx);
    keep.forEach((r,i) => rectangles.set([r.x,r.y,r.x+r.w,r.y+r.h],4*i));
    gl.uniform4fv(u.uKeep,rectangles);
    gl.uniform1i(u.uCount,keep.length);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.SCISSOR_TEST);
  }
  return {
    cellCss, poll, render,
    useMesh(data: MeshData) {
      mesh = meshPasses(gl,data);
      trail = cursorTrail(gl);
      ready = false;
    },
    move(x: number, y: number, now: number) { trail?.move(x,y,now); },
    setSource(next?: HTMLCanvasElement | HTMLVideoElement) {
      const input = next ?? source;
      const time = next instanceof HTMLVideoElement ? next.currentTime : -1;
      if (input === current && time === videoTime) return;
      bindTexture(gl,0,image);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
      current = input; videoTime = time;
    },
    probe() {
      if (!ready || !lastFrame || gl.isContextLost()) return {ready:false};
      gl.finish();
      const start = performance.now();
      render(lastFrame,start);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      const ms = performance.now()-start;
      return {ready:true, ms, yaw:lastFrame.yaw, pitch:lastFrame.pitch, band:lastFrame.band, intro:lastFrame.intro, eyeY:lastFrame.pose.eyeY, cells:[cellWidth,cellHeight], headPx:lastFrame.pose.headPx,
        ...printStats(gl,lastFrame.view,lastFrame.pose,dpr,lastFrame.keep), wakeMax:trail?.maximum() ?? 0};
    },
    // The offline packer submits one image and immediately reads the detached canvas.
    draw(rect: Rect & {angle: number}) {
      gl.useProgram(composite.program);
      if (!poll()) throw new Error('Poster program unavailable');
      const pose = {cx:rect.x+rect.w/2,eyeY:rect.y+rect.h/2,headPx:rect.h,angle:rect.angle,clip:null};
      const view = camera(canvas.clientWidth || innerWidth,canvas.clientHeight || innerHeight,pose);
      render({rect,pose,view,keep:[],yaw:0,pitch:0,light:lightDirection(LIGHT.azimuth,LIGHT.elevation),cellCss,dissolve:0,seal:0},performance.now());
    },
    dispose() {
      mesh?.dispose(); trail?.dispose();
      gl.deleteTexture(image);
      gl.deleteProgram(composite.program);
    },
  };
}
