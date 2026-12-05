import { deform, type BustInfo, type Vec3 } from '../deform';
import type { Character } from '../character';
import { beat, mix } from '../scenes';
import type { MeshData } from '../sources';
import { camera, project, type Placement, type Rect } from './camera';

export function box(element: Element): Rect {
  const {left:x, top:y, width:w, height:h} = element.getBoundingClientRect();
  return {x,y,w,h};
}

// The eye band turns rigidly. Its perspective extrema lie on the convex hull
// of the XZ section, so the packed vertices need only be visited at load time.
function eyeOutline({points,info}: MeshData) {
  const bytes = new DataView(points.buffer,points.byteOffset,points.byteLength);
  const {min,max} = info.bounds;
  const scale = max.map((v,i) => (v-min[i])/65535);
  const band: Vec3[] = [];
  for (let i=0; i<bytes.byteLength; i+=12) {
    const y = min[1] + bytes.getUint16(i+2,true)*scale[1];
    if (Math.abs(y) <= .2) band.push([min[0]+bytes.getUint16(i,true)*scale[0], y, min[2]+bytes.getUint16(i+4,true)*scale[2]]);
  }
  band.sort((a,b) => a[0]-b[0] || a[2]-b[2]);
  function chain(vertices: Vec3[]) {
    const edge: Vec3[] = [];
    for (const point of vertices) {
      while (edge.length >= 2) {
        const a = edge[edge.length-2], b = edge[edge.length-1];
        if ((b[0]-a[0])*(point[2]-a[2]) > (b[2]-a[2])*(point[0]-a[0])) break;
        edge.pop();
      }
      edge.push(point);
    }
    edge.pop();
    return edge;
  }
  return [...chain(band), ...chain(band.reverse())];
}

function silhouette(outline: Vec3[], yaw: number[], view: ReturnType<typeof camera>, cx: number) {
  let widest = 0;
  for (const p of outline) {
    const anchor = {p,n:[0,0,1] as Vec3};
    const front = deform(anchor,0).p;
    const phase = Math.atan2(front[0],front[2]);
    // At an interior extremum of X/(D-Z), Z = (X²+Z²)/D.
    const angle = Math.acos(Math.hypot(front[0],front[2])/view.distance);
    const candidates = [yaw[0],yaw[1]];
    for (const angleAtPeak of [angle,-angle]) {
      const signed = angleAtPeak-phase;
      const turn = Math.atan2(Math.sin(signed),Math.cos(signed));
      if (turn > yaw[0] && turn < yaw[1]) candidates.push(turn);
    }
    for (const turn of candidates) {
      widest = Math.max(widest, Math.abs(project(deform(anchor,turn).p,view).x - cx));
    }
  }
  return widest;
}

export function heroLayout(root: HTMLElement, data: MeshData) {
  const info = data.info, outline = eyeOutline(data);
  const name = root.querySelector<HTMLElement>('.name-left .name-type')!;
  const header = document.querySelector('.topbar')!;
  const opening = root.querySelector('.opening-pin')!, ending = root.querySelector('#contact')!;
  const measure = document.createElement('canvas').getContext('2d')!;
  return (width: number, height: number) => {
    const span = info.crown-info.bottom, top = header.getBoundingClientRect().height+6;
    const headPx = Math.min((height*1.035-top)/span, .36*width, 760);
    const eyeY = Math.max(top + info.crown*headPx, height*1.02 + info.bottom*headPx);
    const hero: Placement = {cx:width/2,eyeY,headPx,angle:0,clip:null};
    const half = silhouette(outline,info.yaw,camera(width,height,hero),hero.cx);
    const gap = Math.max(18,.06*headPx), margin = Math.max(24,Math.min(48,.028*width));
    const font = getComputedStyle(name);
    measure.font = font.fontWeight+' 100px '+font.fontFamily;
    const em = measure.measureText(name.textContent!).width/100;
    const available = (hero.cx-half-gap-margin)/em;
    const size = Math.round(Math.max(40,Math.min(.074*width,available,.15*height)));
    const css = root.style;
    css.setProperty('--name-size',size+'px');
    css.setProperty('--name-y',eyeY+.02*headPx+'px');
    css.setProperty('--name-offset',half+gap+'px');
    css.setProperty('--letter-size',Math.min(.16*width,available,260)+'px');
    function localRects(section: Element, selectors: string) {
      const parent = box(section);
      return Array.from(section.querySelectorAll(selectors), el => {
        const r = box(el);
        return {...r, x:r.x-parent.x, y:r.y-parent.y};
      });
    }
    const arrivalCopy = localRects(opening,'.arrival-lede,.figure-caption');
    const proofCopy = localRects(opening,'.proof-readout');
    const contactCopy = localRects(ending,'.letter-copy,.letter-caption');
    return {hero, half, gap, arrivalCopy, proofCopy, contactCopy};
  };
}

function dock(info: BustInfo, r: Rect): Placement {
  const headPx = Math.max(1,r.h*.92/(info.crown-info.bottom));
  return {cx:r.x+r.w/2, eyeY:r.y+.04*r.h+info.crown*headPx, headPx, angle:0, clip:r};
}

function blend(a: Placement, b: Placement, t: number, viewport: Rect): Placement {
  if (t >= 1) return b;
  if (t <= 0) return a;
  const ac = a.clip ?? viewport, bc = b.clip ?? viewport;
  const clip = a.clip || b.clip ? {
    x:mix(ac.x,bc.x,t), y:mix(ac.y,bc.y,t), w:mix(ac.w,bc.w,t), h:mix(ac.h,bc.h,t),
  } : null;
  return {cx:mix(a.cx,b.cx,t), eyeY:mix(a.eyeY,b.eyeY,t), headPx:mix(a.headPx,b.headPx,t),
    angle:mix(a.angle,b.angle,t), clip};
}

export function dockedLayout(info: BustInfo, hero: Placement, viewport: Rect, bounds: DOMRect[],
  docks: HTMLElement[], mark: Rect, aside: number, last: Placement | undefined, dt: number) {
  let pose = hero;
  for (let i=2;i<docks.length;i++) {
    const t = beat(viewport.h*.8-bounds[i].top,0,viewport.h*.6);
    if (!t) break;
    const next = i===5 ? {...hero,eyeY:hero.eyeY+Math.max(0,bounds[i].top)} : dock(info,box(docks[i]));
    pose = blend(pose,next,t,viewport);
    const arc = Math.sin(Math.PI*t);
    pose = {...pose,eyeY:pose.eyeY-30*arc,angle:pose.angle+arc*.045*(i%2 ? -1 : 1)};
  }
  pose = blend(pose,dock(info,mark),aside,viewport);
  if (!last || Math.abs(last.eyeY-pose.eyeY)>viewport.h*.6) return pose;
  const result = blend(last,pose,1-Math.exp(-14*dt),viewport);
  result.angle = mix(last.angle,pose.angle,1-Math.exp(-9*dt));
  if (!pose.clip && Math.abs(result.headPx-pose.headPx)<.1 && Math.abs(result.eyeY-pose.eyeY)<.1) result.clip = null;
  return result;
}

export function imageRect(pose: Placement, info: BustInfo): Rect {
  if (pose.clip) return pose.clip;
  const h = info.framing.height*pose.headPx, w = h*540/700;
  return {x:pose.cx-w/2, y:pose.eyeY-info.framing.centerY*pose.headPx-h/2, w,h};
}

// Register the cartoon's measured crown, chin and temples to the scan's
// head landmarks. The shared scissor clips this image to the moving plate.
export function characterRect(pose: Placement, info: BustInfo, head: Character['info']['headBox']): Rect {
  const sx = 2*info.headHalfWidth*pose.headPx/head.width;
  const sy = (info.crown-info.chin)*pose.headPx/head.height;
  return {x:pose.cx-(head.x+head.width/2)*sx, y:pose.eyeY-info.crown*pose.headPx-head.y*sy,
    w:head.referenceWidth*sx, h:head.referenceWidth*700/540*sy};
}
