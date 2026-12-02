import type { Pose } from './scenes';
import { beat } from './scenes';
import { deform, landmarks, type Anchor, type BustInfo } from './deform';

function projectAnchor(anchor: Anchor, pose: Pose, yaw: number, view: Float32Array) {
  const { p, n } = deform(anchor, yaw);
  const x = (view[0]*p[0] + view[12]) * pose.w/2;
  const y = -(view[5]*p[1] + view[13]) * pose.h/2;
  const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  return {
    x: pose.x + pose.w/2 + c*x - s*y,
    y: pose.y + pose.h/2 + s*x + c*y,
    visibility: beat(-n[2]/Math.hypot(...n), .08, .4),
  };
}

export function measurePins(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>('#proof')!;
  const links = Array.from(section.querySelectorAll('li'));
  const labels = links.map(li => li.querySelector('a')!);
  const groups = Array.from(section.querySelectorAll('svg g')).map(g => ({
    path:g.querySelector('path')!, rings:g.querySelectorAll('circle'),
  }));
  const svg = section.querySelector('svg')!;
  return (p: number, pose: Pose, yaw: number, info: BustInfo, view: Float32Array) => {
    const base = svg.getBoundingClientRect();
    const fade = 1-beat(p,.65,.70);
    links.forEach((li,i)=>{
      const reveal = beat(p,.24+i*.044,.34+i*.05)*fade;
      const anchor=projectAnchor(info.anchors[landmarks[i]],pose,yaw,view);
      li.style.setProperty('--pin-opacity',String(reveal*(.42+.58*anchor.visibility)));
      li.style.pointerEvents=reveal>.3?'auto':'none';
      const group=groups[i];
      const rect=labels[i].getBoundingClientRect();
      const left=i<3;
      const start=(left ? rect.right+10 : rect.left-10)-base.left;
      const y=rect.top+rect.height*.5-base.top;
      const endX=anchor.x-base.left, endY=anchor.y-base.top;
      group.path.setAttribute('d',`M ${start} ${y} h ${left?26:-26} L ${endX} ${endY}`);
      group.path.style.strokeDashoffset=String(1-reveal);
      group.rings.forEach(r=>{
        r.setAttribute('cx',String(endX)); r.setAttribute('cy',String(endY));
        r.style.opacity=String(reveal*anchor.visibility);
      });
    });
  };
}
