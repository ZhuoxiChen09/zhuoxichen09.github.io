import { project, type Camera } from './engine/camera';
import { beat } from './scenes';
import { deform, landmarks, type Anchor, type BustInfo } from './deform';

function projectAnchor(anchor: Anchor, yaw: number, pitch: number, roll: number, chestYaw: number, nod: BustInfo['nod'], view: Camera) {
  const { p, n } = deform(anchor,yaw,pitch,nod,roll,chestYaw);
  const vx = -p[0], vy = -p[1], vz = view.distance - p[2];
  const facing = (n[0]*vx+n[1]*vy+n[2]*vz) / (Math.hypot(...n)*Math.hypot(vx,vy,vz));
  return { ...project(p, view), visibility: beat(facing,.08,.4) };
}

export function measurePins(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>('#proof')!;
  const links = Array.from(section.querySelectorAll('li'));
  const labels = links.map(li => li.querySelector('a')!);
  const groups = Array.from(section.querySelectorAll('svg g')).map(g => ({
    path:g.querySelector('path')!, rings:g.querySelectorAll('circle'),
  }));
  const svg = section.querySelector('svg')!;
  return (p: number, yaw: number, pitch: number, roll: number, chestYaw: number, info: BustInfo, view: Camera) => {
    const base = svg.getBoundingClientRect();
    const fade = 1-beat(p,.65,.70);
    links.forEach((li,i)=>{
      const reveal = beat(p,.24+i*.044,.34+i*.05)*fade;
      const anchor=projectAnchor(info.anchors[landmarks[i]],yaw,pitch,roll,chestYaw,info.nod,view);
      // Floor only the facing response. The scroll reveal still fades to zero.
      const labelOpacity = Math.max(.84, .42 + .58 * anchor.visibility);
      li.style.setProperty('--pin-opacity',String(reveal * labelOpacity));
      li.style.pointerEvents=reveal>.3?'auto':'none';
      const group=groups[i];
      const rect=labels[i].getBoundingClientRect();
      const left=i<3;
      const start=(left ? rect.right : rect.left)-base.left;
      const y=rect.top+rect.height*.5-base.top;
      const endX=anchor.x-base.left, endY=anchor.y-base.top;
      group.path.setAttribute('d',`M ${start} ${y} h ${left?26:-26} L ${endX} ${endY}`);
      group.path.style.strokeDashoffset=String(1-reveal);
      group.path.style.opacity=String(reveal*anchor.visibility*.55);
      group.rings.forEach(r=>{
        r.setAttribute('cx',String(endX)); r.setAttribute('cy',String(endY));
        r.style.opacity=String(reveal*anchor.visibility);
      });
    });
  };
}
