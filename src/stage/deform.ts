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
  bytes: number;
}

// In chin-to-crown units, the band starts at the shirt and ends under the jaw.
const { lower, upper, chest } = NECK;
export const deformGLSL = `
void twist(inout vec3 p, inout vec3 n, float yaw) {
  p.xz = -p.xz;
  n.xz = -n.xz;
  float t = clamp((p.y - (${lower})) / ${upper - lower}, 0., 1.);
  float a = yaw * mix(${chest}, 1., t*t*(3.-2.*t));
  float slope = yaw * ${(1-chest)*6/(upper-lower)} * t*(1.-t);
  mat2 rotate = mat2(cos(a),-sin(a),sin(a),cos(a));
  n.y -= slope * (n.x*p.z - n.z*p.x);
  p.xz = rotate*p.xz;
  n.xz = rotate*n.xz;
}`;

export function deform({p,n}: Anchor, yaw: number): Anchor {
  const t = Math.max(0, Math.min(1, (p[1] - lower) / (upper - lower)));
  const a = yaw * (chest + (1-chest) * t*t*(3-2*t));
  const slope = yaw * (1-chest) * 6*t*(1-t) / (upper-lower);
  const c = Math.cos(a), s = Math.sin(a);
  const rotate = (x: number, y: number, z: number): Vec3 => [c*x+s*z, y, c*z-s*x];
  return { p: rotate(-p[0], p[1], -p[2]), n: rotate(-n[0], n[1] - slope*(n[0]*p[2]-n[2]*p[0]), -n[2]) };
}
