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

export function heroLayout(root: HTMLElement, info:BustInfo, data?:MeshData) {
  // The support vertices of the packed eye band at the yaw limits. They
  // register a cold Character with the same name gutters before the scan
  // downloads. Decode the two X/Z pairs in the shared framing coordinates.
  const outline = data ? eyeOutline(data) : [[31544,77],[32768,303]].map(([x,z]):Vec3 => [
    info.bounds.min[0]+x*(info.bounds.max[0]-info.bounds.min[0])/65535,0,
    info.bounds.min[2]+z*(info.bounds.max[2]-info.bounds.min[2])/65535,
  ]);
  const name = root.querySelector<HTMLElement>('.name-left .name-type')!;
  const portrait = root.querySelector<HTMLElement>('[data-dock=arrive]')!;
  const header = document.querySelector('.topbar')!;
  const opening = root.querySelector('.opening-pin')!, ending = root.querySelector('#contact')!;
  const measure = document.createElement('canvas').getContext('2d')!;
  return (width: number, height: number) => {
    const span = info.crown-info.bottom, top = header.getBoundingClientRect().height+6;
    // The introduction owns the left side. The portrait stands to its right,
    // on the center of the poster that it replaces.
    const headPx = Math.min((height*.94-top)/span, .30*width, 700);
    const eyeY = Math.max(top + info.crown*headPx, height*1.02 + info.bottom*headPx);
    const mount = box(portrait), pin = box(opening);
    const hero: Placement = {cx:mount.x+mount.w/2-pin.x,eyeY,headPx,angle:0,clip:null};
    const half = silhouette(outline,info.yaw,camera(width,height,hero),hero.cx);
    const gap = Math.max(18,.06*headPx), margin = Math.max(24,Math.min(48,.028*width));
    const font = getComputedStyle(name);
    measure.font = font.fontWeight+' 100px '+font.fontFamily;
    const em = measure.measureText(name.textContent!).width/100;
    // The contact scene is still symmetrical, with its figure in the middle.
    // Its frame is wider than the head, and the parted name stays clear of both.
    const offset = Math.max(half+gap,box(root.querySelector('[data-dock=letter]')!).w/2);
    const available = (width/2-offset-margin)/em;
    const css = root.style;
    css.setProperty('--name-offset',offset+'px');
    css.setProperty('--letter-size',Math.min(.16*width,available,260)+'px');
    function localRects(section: Element, selectors: string) {
      const parent = box(section);
      return Array.from(section.querySelectorAll(selectors), el => {
        const r = box(el);
        return {...r, x:r.x-parent.x, y:r.y-parent.y};
      });
    }
    const arrivalCopy = localRects(opening,'.arrival-lede,.arrival-lede .headline,.print-controls');
    const passCopy = [...arrivalCopy, ...localRects(opening,'.name-row'),
      {x:0,y:0,w:width,h:top}];
    const proofCopy = localRects(opening,'.proof-pins a');
    const contactCopy = localRects(ending,'.letter-copy');
    return {hero, half, gap, arrivalCopy, passCopy, proofCopy, contactCopy};
  };
}

function dock(info: BustInfo, r: Rect): Placement {
  const headPx = Math.max(1,r.h*.92/(info.crown-info.bottom));
  return {cx:r.x+r.w/2, eyeY:r.y+.04*r.h+info.crown*headPx, headPx, angle:0, clip:r};
}

// Scroll chooses which physical box contains the print. Switching boxes at
// zero ink makes the handoff reversible, including a jump across several rooms.
export function roomDock(rooms: DOMRect[], runwayBottom: number, sealTop: number, mark: Rect | undefined, headerBottom: number, letterHeight: number, h: number) {
  const rolesIn = beat(h - rooms[3].top, 0, h * .6);
  const study = beat(h - rooms[4].top, 0, h * .72);
  // The short rooms can share a viewport. Release the outgoing mark as it
  // approaches the header, even if the next section is already visible.
  const sealExit = beat(h * .20 - sealTop, 0, h * .24);
  // Without an Aside, the seal hands off directly to the Letter at zero ink.
  const letter = mark ? beat(headerBottom + mark.h * .1 - mark.y, 0, mark.h * 1.6) : sealExit;
  if (letter >= .5) {
    // The Letter dock can initially sit 32% below its final position. Use
    // that entrance bound so the dissolve follows scroll, independently of its spring.
    const entryTop = rooms[5].bottom - .68 * letterHeight;
    const enter = Math.min(2 * letter - 1, beat(h - entryTop, 0, letterHeight * .5));
    return {name:'letter', ink:enter} as const;
  }
  if (mark && sealExit >= .5) return {name:'aside', ink:Math.min(2 * sealExit - 1, beat(h - mark.y, 0, h * .5), 1 - 2 * letter)} as const;
  if (study >= .5) return {name:'study', ink:Math.min(2 * study - 1, 1 - 2 * sealExit)} as const;
  if (rolesIn > 0) return {name:'roles', ink:Math.min(rolesIn, 1 - 2 * study)} as const;
  return {name:'shelf', ink:beat(runwayBottom, h, h * 1.25)} as const;
}

export type RoomPose = ReturnType<typeof roomDock>;
export function dockedLayout(info: BustInfo, rect: Rect, room: RoomPose, dt: number,
  previous?: {scale:number; angle:number}) {
  // Only damp local scale and tilt. The scissor and the center follow the
  // DOM rect immediately, including the frame where a sticky rail releases.
  const target = room.name === 'roles' ? .92 + .08 * room.ink : 1;
  const tilt = room.name === 'roles' ? (1 - room.ink) * .045 : 0;
  const scale = previous ? mix(previous.scale, target, 1 - Math.exp(-14 * dt)) : target;
  const angle = previous ? mix(previous.angle, tilt, 1 - Math.exp(-9 * dt)) : tilt;
  const pose = dock(info, rect);
  pose.headPx *= scale;
  pose.eyeY = rect.y + rect.h / 2 + (pose.eyeY - rect.y - rect.h / 2) * scale;
  pose.angle = angle;
  return {pose, scale, angle};
}

export function imageRect(pose: Placement, info: BustInfo): Rect {
  if (pose.clip) return pose.clip;
  const h = info.framing.height*pose.headPx, w = h*540/700;
  return {x:pose.cx-w/2, y:pose.eyeY-info.framing.centerY*pose.headPx-h/2, w,h};
}

// Fill the small mark from the measured head box, leaving a shoulder band beneath it.
export function smallHeadRect(clip: Rect, head: Character['info']['headBox']): Rect {
  const scale = Math.min(.89*clip.w/head.width, .82*clip.h/head.height);
  const w = head.referenceWidth*scale;
  return {x:clip.x+clip.w/2-(head.x+head.width/2)*scale,
    y:clip.y+.04*clip.h-head.y*scale, w, h:w*700/540};
}

// Register the cartoon's measured crown, chin and temples to the scan's
// head landmarks. The shared scissor clips this image to the moving plate.
export function characterRect(pose: Placement, info: BustInfo, head: Character['info']['headBox']): Rect {
  if (pose.clip && pose.clip.w < 160) return smallHeadRect(pose.clip,head);
  const sx = 2*info.headHalfWidth*pose.headPx/head.width;
  const sy = (info.crown-info.chin)*pose.headPx/head.height;
  const w = head.referenceWidth*sx, h = head.referenceWidth*700/540*sy;
  const clip = pose.clip;
  // The matte starts at the crown (allow one source texel above it).
  // The print pass feathers the hem out completely at reference row 654.
  const crown = Math.max(0, head.y - 4)*sy, hem = h*654/700;
  const fit = clip ? Math.min(1, clip.w/w, clip.h/(hem-crown)) : 1;
  const width = w*fit, height = h*fit;
  const x = pose.cx-(head.x+head.width/2)*sx*fit;
  const y = pose.eyeY-(info.crown*pose.headPx+head.y*sy)*fit;
  // Register the head first, then constrain the printable hair and hoodie.
  return {x:clip ? Math.max(clip.x, Math.min(x,clip.x+clip.w-width)) : x,
    y:clip ? Math.max(clip.y-crown*fit, Math.min(y,clip.y+clip.h-hem*fit)) : y, w:width, h:height};
}
