import { project, type Camera, type Placement, type Rect } from './camera';
import { INKS, PRINT } from './look';

export function readArea(gl: WebGL2RenderingContext, rect: Rect, dpr: number, padding = 0) {
  const x = Math.max(0, Math.ceil((rect.x-padding)*dpr-.5));
  const top = Math.max(0, Math.ceil((rect.y-padding)*dpr-.5));
  const right = Math.min(gl.drawingBufferWidth, Math.ceil((rect.x+rect.w+padding)*dpr-.5));
  const bottom = Math.min(gl.drawingBufferHeight, Math.ceil((rect.y+rect.h+padding)*dpr-.5));
  const w = Math.max(0, right-x), h = Math.max(0, bottom-top);
  const bytes = new Uint8Array(w*h*4);
  if (w && h) gl.readPixels(x,gl.drawingBufferHeight-bottom,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  return bytes;
}

export function printStats(gl: WebGL2RenderingContext, view: Camera, pose: Placement, dpr: number, keep: Rect[]) {
  const center = project([0,-.18,0],view), side = .84*pose.headPx;
  const pixels = readArea(gl, {x:center.x-side/2, y:center.y-side/2, w:side, h:side}, dpr);
  const counts = {paper:0, ink:0, deep:0, sun:0, other:0};
  let covered = 0;
  for (let i = 0; i < pixels.length; i+=4) {
    if (!pixels[i+3]) continue;
    covered++;
    let match: keyof typeof counts = 'other';
    if (pixels[i+3] === 255) for (const name of ['paper','ink','deep','sun'] as const) {
      const rgb = INKS[name];
      if (Math.max(Math.abs(rgb[0]-pixels[i]), Math.abs(rgb[1]-pixels[i+1]), Math.abs(rgb[2]-pixels[i+2])) <= 6) {
        match = name;
        break;
      }
    }
    counts[match]++;
  }
  const pct = (n: number) => 100*n/Math.max(covered,1);
  const faceBox = {cover: 400*covered/Math.max(1,pixels.length), paper:pct(counts.paper), ink:pct(counts.ink),
    deep:pct(counts.deep), sun:pct(counts.sun), other:pct(counts.other)};
  let keepOutPainted = 0;
  for (const rect of keep) {
    const data = readArea(gl, rect, dpr, PRINT.padding);
    for (let i=3; i<data.length; i+=4) if (data[i]) keepOutPainted++;
  }
  return {faceBox, faceCenter:center, keepOutPainted};
}
