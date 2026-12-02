import { NECK } from './engine/look';

export type Vec3 = [number, number, number];
export interface Anchor { p: Vec3; n: Vec3 }
export const landmarks = ['left-temple', 'left-cheek', 'left-collar', 'right-temple', 'right-cheek', 'right-collar'] as const;
export interface BustInfo {
  bounds: { min: Vec3; max: Vec3 };
  anchors: Record<typeof landmarks[number], Anchor>;
  framing: { centerY: number; height: number };
  crown: number; bottom: number; chin: number;
  yaw: [number, number];
  eyes: (Anchor & {r:number})[];
  eye: number; nod: [number, number];
  bytes: number;
}

// In chin-to-crown units, the band starts at the shirt and ends under the jaw.
const { lower, upper, chest } = NECK;
type Pivot = BustInfo['nod'];
// Each operation rotates an ordered pair of axes. The GPU generator and the
// anchor projector consume the same order, pivot, and chest participation.
const rotations = [
  {axes:[2,0], angle:'yaw', base:chest, pivot:false},
  {axes:[1,2], angle:'pitch', base:0, pivot:true},
] as const;
const axis = 'xyz';
export const deformGLSL = `
void twist(inout vec3 p, inout vec3 n, float yaw, float pitch, vec2 nod) {
  p.xz *= -1.; n.xz *= -1.;
  float weight = smoothstep(${lower}, ${upper}, p.y);
  ${rotations.map(({axes:[i,j],angle,base,pivot}) => {
    const pair = axis[i]+axis[j];
    return `{
      float a = ${angle} * mix(${base.toFixed(3)}, 1., weight);
      mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
      vec2 center = ${pivot ? 'vec2(nod.x,-nod.y)' : 'vec2(0.)'};
      p.${pair} = center + r*(p.${pair}-center);
      n.${pair} = r*n.${pair};
    }`;
  }).join('\n')}
}`;

export function deform({p,n}: Anchor, yaw: number, pitch = 0, nod: Pivot = [0,0]): Anchor {
  const point: Vec3 = [-p[0],p[1],-p[2]], normal: Vec3 = [-n[0],n[1],-n[2]];
  const t = Math.max(0,Math.min(1,(p[1]-lower)/(upper-lower)));
  const weight = t*t*(3-2*t);
  for (const {axes:[i,j],angle,base,pivot} of rotations) {
    const a = (angle === 'yaw' ? yaw : pitch)*(base+(1-base)*weight);
    const c = Math.cos(a), s = Math.sin(a);
    const oi = pivot ? nod[0] : 0, oj = pivot ? -nod[1] : 0;
    const x = point[i]-oi, y = point[j]-oj, nx = normal[i], ny = normal[j];
    point[i] = oi+c*x-s*y; point[j] = oj+s*x+c*y;
    normal[i] = c*nx-s*ny; normal[j] = s*nx+c*ny;
  }
  return {p:point,n:normal};
}
