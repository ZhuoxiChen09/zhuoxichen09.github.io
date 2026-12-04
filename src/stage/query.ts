export const motionQuery = '(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)';

// Probe the stage canvas with the same attributes used to print on it.
export function printContext(canvas: HTMLCanvasElement) {
  return canvas.getContext('webgl2', {
    alpha:true, antialias:false, depth:false, premultipliedAlpha:false, powerPreference:'high-performance',
  });
}
