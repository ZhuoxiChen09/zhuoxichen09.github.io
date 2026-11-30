export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (rect: DOMRect) => clamp(-rect.top / Math.max(1, rect.height - innerHeight));
export const beat = (n: number, start: number, end: number) => {
  const t = clamp((n - start) / (end - start));
  return t * t * (3 - 2 * t);
};

export type Pose = { x: number; y: number; w: number; h: number; angle: number };

export function dockPose(docks: HTMLElement[], bounds: DOMRect[]): Pose {
  const pose = (dock: HTMLElement): Pose => {
    const r = dock.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, angle: 0 };
  };
  let current = pose(docks[0]);
  for (let i = 1; i < docks.length; i++) {
    const t = beat(innerHeight * .8 - bounds[i].top, 0, innerHeight * .6);
    if (!t) break;
    const next = pose(docks[i]);
    current = {
      x: mix(current.x, next.x, t), y: mix(current.y, next.y, t) - 30 * Math.sin(Math.PI*t),
      w: mix(current.w, next.w, t), h: mix(current.h, next.h, t),
      angle: Math.sin(Math.PI*t) * .045 * (i % 2 ? -1 : 1),
    };
  }
  return current;
}
