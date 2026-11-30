import type { Pose } from './scenes';
import { beat } from './scenes';

const anchors = [
  [.27,.28], [.31,.47], [.24,.79],
  [.74,.28], [.70,.47], [.76,.79],
] as const;

// Image-space cover transform and the same horizontal displacement as the shader.
export const yawScale = .038;
export function projectAnchor(i: number, pose: Pose, yaw: number) {
  const [u,v] = anchors[i];
  const scale = Math.max(pose.w/432,pose.h/560);
  return {
    x: pose.x + pose.w/2 + (u-.5)*432*scale + yaw*pose.w*yawScale*Math.sin(Math.PI*v),
    y: pose.y + pose.h/2 + (v-.5)*560*scale,
    visibility: 1,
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
  return (p: number, pose: Pose, yaw: number) => {
    const base = svg.getBoundingClientRect();
    const fade = 1-beat(p,.65,.70);
    links.forEach((li,i)=>{
      const reveal = beat(p,.24+i*.044,.34+i*.05)*fade;
      const anchor=projectAnchor(i,pose,yaw);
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
        r.style.opacity=String(reveal);
      });
    });
  };
}
