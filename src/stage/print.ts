import { printContext } from './query';
import type { MeshData } from './sources';
import type { Camera, Placement, Rect } from './engine/camera';
import { bindTexture, colorTarget, linkPass, texture } from './engine/gl';
import { PRINT } from './engine/look';
import { meshPasses } from './engine/mesh';
import { printStats } from './engine/probe';
import { screenVS, compFS } from './engine/shaders';
import { cursorTrail } from './engine/trail';

import type { Character } from './character';

interface Frame {
  character?: {asset:Character; index:number};
  view: Camera; pose: Placement; rect: Rect; keep: Rect[];
  intro?: number;
  band?: {active:boolean; row:number; serial:number; reason:string; duration:number};
  rings?: {uniforms:Float32Array; count:number};
  yaw: number; pitch: number; roll: number; chestYaw: number; light: Float32Array; cellCss: number; dissolve: number; seal: number;
}

export function makePrint(canvas: HTMLCanvasElement, source: TexImageSource) {
  const context = printContext(canvas);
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
  let atlas: WebGLTexture | undefined;
  let current = source, videoTime = -1, ready = false;
  let lastFrame: Frame | undefined, frameTime = 0;
  let scene = image, wake = image;
  let comparison: ReturnType<typeof colorTarget> | undefined;
  let clearTrail: WebGLTexture | undefined;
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
  function render(frame: Frame, now: number, inspect = false) {
    frameTime = now;
    lastFrame = frame;
    const { view, pose, rect, keep, yaw, dissolve, seal } = frame;
    const { width, height } = view;
    // The Character is screened at its dock’s CSS cell size. Its native
    // CSS-pixel buffer expands by an integer at DPR 1, 2 and 3.
    dpr = frame.character ? 1 : Math.min(PRINT.maxDpr,devicePixelRatio);
    const w = Math.round(width*dpr), h = Math.round(height*dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const cellPx = Math.max(1, Math.round(frame.cellCss*dpr));
    cellWidth = Math.ceil(w/cellPx);
    cellHeight = Math.ceil(h/cellPx);
    gl.disable(gl.SCISSOR_TEST);
    const tile = frame.character;
    const live = mesh && current === source && !tile;
    scene = image;
    if (tile) {
      if (!atlas) {
        atlas = texture(gl);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile.asset.image);
      }
      scene = atlas;
      if (!inspect && trail) wake = trail.draw(width,height,now);
    } else if (live && mesh && trail) {
      scene = mesh.render(cellWidth,cellHeight,yaw,frame.pitch,frame.roll,frame.chestYaw,frame.light,view,inspect);
      if (!inspect) wake = trail.draw(width,height,now);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!rect.w || !rect.h) return;
    if (pose.clip) {
      const box = pose.clip;
      const x = Math.ceil(box.x*dpr-.5), y = Math.ceil((height-box.y-box.h)*dpr-.5);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x,y,Math.ceil((box.x+box.w)*dpr-.5)-x,Math.ceil((height-box.y)*dpr-.5)-y);
    }

    gl.useProgram(composite.program);
    const u = composite.uniforms;
    bindTexture(gl,0,scene);
    bindTexture(gl,1,wake);
    gl.uniform1i(u.uSource,0);
    gl.uniform1i(u.uTrail,1);
    gl.uniform1i(u.uImage,live ? 0 : 1);
    gl.uniform1i(u.uCharacter,tile ? 1 : 0);
    if (tile) {
      const {columns,frame:size} = tile.asset.info;
      gl.uniform4i(u.uTile,(tile.index%columns)*size.width,Math.floor(tile.index/columns)*size.height,size.width,size.height);
    }
    gl.uniform2f(u.uViewport,width,height);
    gl.uniform4f(u.uRect,rect.x,rect.y,rect.w,rect.h);
    gl.uniform1f(u.uAngle,pose.angle);
    gl.uniform1f(u.uSeal,seal);
    if (seal && pose.clip) gl.uniform4f(u.uSealRect,pose.clip.x,pose.clip.y,pose.clip.w,pose.clip.h);
    gl.uniform1f(u.uDissolve,dissolve);
    // Scale the falling grain to its dock so small marks still print halfway through a dissolve.
    gl.uniform1f(u.uTravelScale,pose.clip ? Math.min(1,pose.clip.h / height) : 1);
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
  // Composite the resident scene twice. Neither draw advances the mesh, trail, ring or clock.
  function difference() {
    if (!ready || !lastFrame || current!==source || !mesh) return;
    const {width:w,height:h} = canvas, u = composite.uniforms;
    comparison ??= colorTarget(gl,false);
    comparison.size(w,h);
    if (!clearTrail) {
      clearTrail = texture(gl);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    }
    gl.useProgram(composite.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER,comparison.buffer);
    gl.viewport(0,0,w,h);
    bindTexture(gl,0,scene);
    const count = lastFrame.rings?.count ?? 0;
    const capture = (field: WebGLTexture, rings: number) => {
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (lastFrame!.pose.clip) gl.enable(gl.SCISSOR_TEST);
      bindTexture(gl,1,field);
      gl.uniform1i(u.uRingCount,rings);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const pixels = new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    };
    const withEffects = capture(wake,count), withoutEffects = capture(clearTrail,0);
    gl.disable(gl.SCISSOR_TEST);
    bindTexture(gl,1,wake);
    gl.uniform1i(u.uRingCount,count);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const changed = new Uint8Array(w*h);
    const before = new Uint32Array(withoutEffects.buffer), after = new Uint32Array(withEffects.buffer);
    for (let i=0;i<changed.length;i++) changed[i] = Number(before[i]!==after[i]);
    return {changed,withEffects,withoutEffects,width:w,height:h,time:frameTime,
      rings:Array.from(lastFrame.rings?.uniforms.subarray(0,3*count) ?? [])};
  }
  return {
    cellCss, poll, render, difference,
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
    placement() {
      if (!ready || !lastFrame || gl.isContextLost()) return;
      const {pose, rect} = lastFrame;
      const box = pose.clip ?? rect;
      return {time:frameTime, css:[pose.cx,pose.eyeY,pose.headPx,rect.x,rect.y,rect.w,rect.h,box.x,box.y,box.w,box.h]};
    },
    probe() {
      if (!ready || !lastFrame || gl.isContextLost()) return {ready:false};
      gl.finish();
      const start = performance.now();
      render(lastFrame,frameTime,true);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      const ms = performance.now()-start;
      return {ready:true, ms, yaw:lastFrame.yaw, pitch:lastFrame.pitch, roll:lastFrame.roll, chestYaw:lastFrame.chestYaw, band:lastFrame.band, intro:lastFrame.intro, eyeY:lastFrame.pose.eyeY, cells:[cellWidth,cellHeight], headPx:lastFrame.pose.headPx,
        ...printStats(gl,lastFrame.view,lastFrame.pose,dpr,lastFrame.keep), wakeMax:trail?.maximum() ?? 0};
    },
    dispose() {
      mesh?.dispose(); trail?.dispose(); comparison?.dispose();
      if (clearTrail) gl.deleteTexture(clearTrail);
      if (atlas) gl.deleteTexture(atlas);
      gl.deleteTexture(image);
      gl.deleteProgram(composite.program);
    },
  };
}
