import { printContext } from './query';
import type { MeshData } from './sources';
import type { Camera, Placement, Rect } from './engine/camera';
import { bindTexture, colorTarget, linkPass, texture } from './engine/gl';
import { PRINT } from './engine/look';
import { meshPasses } from './engine/mesh';
import { printStats } from './engine/probe';
import { screenVS, compFS } from './engine/shaders';
import { cursorTrail } from './engine/trail';
import { forwardRenderer, type PassView } from './engine/forward';

import type { Character } from './character';

type Tile = {asset:Character; index:number};
interface Frame {
  pass?: PassView;
  cartoon?: boolean;
  character?: Tile;
  lens?: {x:number;y:number;radius:number;rect:Rect;meshView:Camera;tile:Tile};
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
  let forward: ReturnType<typeof forwardRenderer> | undefined;
  const preparePass = () => forward ??= forwardRenderer(gl);
  const composite = linkPass(gl,screenVS,compFS);
  const image = texture(gl);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.disable(gl.BLEND);
  gl.disable(gl.DITHER);
  gl.clearColor(0,0,0,0);
  let mesh: ReturnType<typeof meshPasses> | undefined;
  const trail = cursorTrail(gl);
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
    dpr = frame.character || frame.pass ? 1 : Math.min(PRINT.maxDpr,devicePixelRatio);
    const w = Math.round(width*dpr), h = Math.round(height*dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const cellPx = Math.max(1, Math.round(frame.cellCss*dpr));
    cellWidth = Math.ceil(w/cellPx);
    cellHeight = Math.ceil(h/cellPx);
    gl.disable(gl.SCISSOR_TEST);
    if (frame.pass && forward && frame.pass.time<1.85) {
      // Cache the stationary scan while the small input blocks are on
      // screen. A skip then needs only the final composite.
      if (mesh && !frame.character) {
        const ratio = Math.min(PRINT.maxDpr,devicePixelRatio);
        const step = Math.max(1,Math.round(cellCss*ratio));
        mesh.render(Math.ceil(Math.round(width*ratio)/step),Math.ceil(Math.round(height*ratio)/step),
          yaw,frame.pitch,frame.roll,frame.chestYaw,frame.light,view,false);
      }
      forward.draw(frame.pass);
      return;
    }
    const flight = frame.pass && forward;
    const tile = frame.character;
    const lens = frame.lens;
    const activeTile = tile ?? lens?.tile;
    const live = mesh && current === source && !frame.cartoon && (!tile || lens);
    scene = image;
    if (activeTile) {
      if (!atlas) {
        atlas = texture(gl);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,activeTile.asset.image);
      }
      scene = atlas;
    }
    if (live && mesh) {
      const step = tile && lens ? Math.max(1,Math.round(cellCss*dpr)) : cellPx;
      scene = mesh.render(Math.ceil(w/step),Math.ceil(h/step),yaw,frame.pitch,frame.roll,frame.chestYaw,frame.light,lens?.meshView ?? view,inspect);
    }
    if (!inspect) wake = trail.draw(width,height,now);
    // During unfolding, print one texel per destination cell. Its centre
    // and footprint in CSS pixels are identical to the full-size composite.
    if (flight) flight.grid.size(cellWidth,cellHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER,flight?.grid.buffer ?? null);
    gl.viewport(0,0,flight ? cellWidth : w,flight ? cellHeight : h);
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
    bindTexture(gl,2,frame.cartoon ? forward!.poster : atlas ?? image);
    gl.uniform1i(u.uAtlas,2);
    gl.uniform3f(u.uLens,lens?.x ?? 0,lens?.y ?? 0,lens?.radius ?? 0);
    gl.uniform1f(u.uAltStep,(tile ? cellCss : activeTile?.asset.info.cell ?? cellCss)*dpr);
    const tileBox = lens?.rect ?? rect;
    gl.uniform4f(u.uTileBox,tileBox.x,tileBox.y,tileBox.w,tileBox.h);
    gl.uniform1i(u.uSource,0);
    gl.uniform1i(u.uTrail,1);
    gl.uniform1i(u.uImage,live ? 0 : 1);
    gl.uniform1i(u.uCharacter,tile || frame.cartoon ? 1 : 0);
    if (frame.cartoon) gl.uniform4i(u.uTile,0,0,540,700);
    else if (activeTile) {
      const {columns,frame:size} = activeTile.asset.info;
      gl.uniform4i(u.uTile,(activeTile.index%columns)*size.width,Math.floor(activeTile.index/columns)*size.height,size.width,size.height);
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
    gl.uniform1f(u.uScan,!seal && frame.band?.active && (!dissolve || frame.band.reason==='replay') ? frame.band.row : -10000);
    gl.uniform1i(u.uRingCount,frame.rings?.count ?? 0);
    if (frame.rings?.count) gl.uniform3fv(u.uRings,frame.rings.uniforms);
    gl.uniform1f(u.uDpr,flight ? dpr/cellPx : dpr);
    gl.uniform1f(u.uCellPx,flight ? 1 : cellPx);
    keep.forEach((r,i) => rectangles.set([r.x,r.y,r.x+r.w,r.y+r.h],4*i));
    gl.uniform4fv(u.uKeep,rectangles);
    gl.uniform1i(u.uCount,keep.length);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.SCISSOR_TEST);
    if (flight) flight.draw(frame.pass!,cellPx);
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
  const side = 64;
  // Each fragment owns a disjoint integer box, including partial edge bins.
  // Count lens coverage per pixel too, so a boundary bin can contribute to
  // both prints. Store the two means with two bytes each for sparse ink.
  const boxFilter = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uPrint;
uniform vec3 uCircle;
out vec4 coverage;
void main() {
  ivec2 size = textureSize(uPrint,0);
  ivec2 bin = ivec2(gl_FragCoord.xy);
  ivec2 lo = bin * size / ${side};
  ivec2 hi = (bin+1) * size / ${side};
  vec2 ink = vec2(0.);
  for (int y=lo.y; y<hi.y; y++) {
    for (int x=lo.x; x<hi.x; x++) {
      float alpha = texelFetch(uPrint,ivec2(x,y),0).a;
      vec2 delta = vec2(x,y) + .5 - uCircle.xy;
      ink += vec2(dot(delta,delta)<uCircle.z*uCircle.z ? alpha : 0., alpha);
    }
  }
  ivec2 span = hi-lo;
  vec2 mean = ink / float(span.x*span.y);
  coverage = vec4(fract(255.*mean),floor(255.*mean)/255.);
}`;

  let coverage: ReturnType<typeof colorTarget> | undefined;
  let reduction: ReturnType<typeof linkPass> | undefined;
  let snapshot: WebGLTexture | undefined;
  let sourceWidth = 0, sourceHeight = 0;
  let pack: WebGLBuffer | null = null;
  let pending: {sync:WebGLSync; width:number; height:number} | undefined;
  const sample = new Uint8Array(side*side*4);
  let shareAt=-Infinity, other=0, displayedOther=0, previousDissolve=0;
  let previousCharacter=false;

  function characterShare() {
    const lens=lastFrame?.lens;
    const character=!!lastFrame?.character;
    const dissolve=lastFrame?.dissolve ?? 0;
    if (!lens || !lastFrame) {
      if (pending) gl.deleteSync(pending.sync);
      pending = undefined;
      displayedOther = other = 0;
    } else {
      sampleCoverage(lens);
      // Keep measuring the outgoing print, but reserve the next throttled
      // text write for the handoff instead of a last change to its hundredths.
      if (dissolve<=previousDissolve || character!==previousCharacter) displayedOther=other;
    }
    previousDissolve=dissolve;
    previousCharacter=character;
    // Measure always uses Specimen. Arrive can switch prints while a read
    // is in flight, so assign the sampled fraction to the current model.
    return character ? 1-displayedOther : displayedOther;
  }

  function sampleCoverage(lens: NonNullable<Frame['lens']>) {
    if (pending) {
      const status = gl.clientWaitSync(pending.sync,0,0);
      if (status===gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(pending.sync);
      if (status!==gl.WAIT_FAILED) {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,sample);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        other = measureShare(pending);
      }
      pending = undefined;
    }
    if (frameTime-shareAt<120) return;
    reduction ??= linkPass(gl,screenVS,boxFilter);
    if (!coverage) {
      if (parallel && !gl.getProgramParameter(reduction.program,parallel.COMPLETION_STATUS_KHR)) return;
      reduction.inspect();
      coverage = colorTarget(gl,false);
      coverage.size(side,side);
      snapshot = texture(gl);
      pack = gl.createBuffer();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);
      gl.bufferData(gl.PIXEL_PACK_BUFFER,sample.byteLength,gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    shareAt=frameTime;
    const {width:w,height:h}=canvas;
    // Keep the composite on the GPU. Only the small averages cross the bus.
    bindTexture(gl,3,snapshot!);
    if (sourceWidth!==w || sourceHeight!==h) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      sourceWidth=w; sourceHeight=h;
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,coverage.buffer);
    gl.viewport(0,0,side,side);
    gl.useProgram(reduction.program);
    gl.uniform1i(reduction.uniforms.uPrint,3);
    gl.uniform3f(reduction.uniforms.uCircle,lens.x*dpr,h-lens.y*dpr,lens.radius*dpr);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);
    gl.readPixels(0,0,side,side,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if (sync) pending = {sync,width:w,height:h};
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
  }

  function measureShare({width,height}: NonNullable<typeof pending>) {
    // Undo the mean with the exact bin area. The common scale cancels.
    let total=0, interior=0;
    for (let y=0; y<side; y++) {
      const rows=Math.floor((y+1)*height/side)-Math.floor(y*height/side);
      for (let x=0; x<side; x++) {
        const area=rows*(Math.floor((x+1)*width/side)-Math.floor(x*width/side));
        const i=4*(y*side+x);
        interior+=area*(255*sample[i+2]+sample[i]);
        total+=area*(255*sample[i+3]+sample[i+1]);
      }
    }
    return total ? interior/total : 0;
  }
  // Compare the async result with the composite that was still on screen
  // when the GPU read was queued. Only ?debug reads the drawing buffer.
  let reference: {time:number; character:boolean; other:number; intro:number; dissolve:number} | undefined;
  let pixels = new Uint8Array(0);
  function debugShare() {
    const previous = pending;
    const value = characterShare();
    const lens = lastFrame?.lens;
    if (!lastFrame || !lens) {
      reference = undefined;
      return value;
    }
    const changed = pending !== previous;
    const measurement = changed && previous && reference
      ? {...reference, measured:other}
      : undefined;
    if (changed && pending) {
      const {width:w,height:h} = canvas;
      if (pixels.length!==4*w*h) pixels = new Uint8Array(4*w*h);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let total=0, interior=0;
      for (let y=0; y<h; y++) {
        const dy=(h-y-.5)/dpr-lens.y;
        const dx=Math.sqrt(Math.max(0,lens.radius*lens.radius-dy*dy));
        const left=(lens.x-dx)*dpr, right=(lens.x+dx)*dpr;
        for (let x=0; x<w; x++) if (pixels[(y*w+x)*4+3]) {
          total++;
          if (x+.5>=left && x+.5<right) interior++;
        }
      }
      reference = {time:frameTime, character:!!lastFrame.character, other:interior/Math.max(1,total),
        intro:lastFrame.intro ?? 1, dissolve:lastFrame.dissolve};
    }
    window.dispatchEvent(new CustomEvent('stage-lens', {detail:{
      time:frameTime, character:!!lastFrame.character, value, measurement,
    }}));
    return value;
  }
  return {
    cellCss, poll, render, difference, preparePass,
    resetTrail:trail.reset,
    characterShare: new URLSearchParams(location.search).has('debug') ? debugShare : characterShare,
    useMesh(data: MeshData) {
      mesh = meshPasses(gl,data);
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
      forward?.dispose();
      mesh?.dispose(); trail?.dispose(); comparison?.dispose(); coverage?.dispose();
      if (snapshot) gl.deleteTexture(snapshot);
      if (reduction) gl.deleteProgram(reduction.program);
      if (pending) gl.deleteSync(pending.sync);
      gl.deleteBuffer(pack);
      if (clearTrail) gl.deleteTexture(clearTrail);
      if (atlas) gl.deleteTexture(atlas);
      gl.deleteTexture(image);
      gl.deleteProgram(composite.program);
    },
  };
}
