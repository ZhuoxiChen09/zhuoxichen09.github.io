import type { Vec3 } from '../deform';
import { CAMERA } from './look';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Placement {
  cx: number; eyeY: number; headPx: number; angle: number;
  clip: Rect | null;
}

export function camera(width: number, height: number, pose: Placement, framingHeight = height) {
  const focal = 1 / Math.tan(CAMERA.verticalFov * Math.PI / 360);
  const distance = framingHeight * focal / (2 * pose.headPx);
  const near = Math.max(.1, distance - 3), far = distance + 3;
  const dx = 2 * pose.cx / width - 1, dy = 1 - 2 * pose.eyeY / height;
  const z = -(far + near) / (far - near);
  const fy = focal * framingHeight / height;
  const ax = fy * height / width, c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  // Clip W is distance - world Z. Multiplying the shift by W keeps the
  // optical axis parallel while moving the portrait around the page.
  const matrix = new Float32Array([
    ax*c, -fy*s, 0, 0, ax*s, fy*c, 0, 0, -dx, -dy, z, -1,
    dx*distance, dy*distance, -z*distance - 2*near*far/(far-near), distance,
  ]);
  return { matrix, distance, width, height };
}
export type Camera = ReturnType<typeof camera>;

export function project([x, y, z]: Vec3, { matrix: m, width, height }: Camera) {
  const w = m[15] - z;
  return {
    x: width * .5 * (1 + (m[0]*x + m[4]*y + m[8]*z + m[12]) / w),
    y: height * .5 * (1 - (m[1]*x + m[5]*y + m[9]*z + m[13]) / w),
  };
}
