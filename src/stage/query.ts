export const motionQuery = '(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)';

// This module runs with the router, before the optional stage import. A
// later resize or a client-side trip home is not a new document opening.
export const enteredInMotion = typeof window !== 'undefined' && location.pathname==='/' &&
  !location.hash && !document.hidden && matchMedia(motionQuery).matches;

// Probe the stage canvas with the same attributes used to print on it.
export function printContext(canvas: HTMLCanvasElement) {
  return canvas.getContext('webgl2', {
    alpha:true, antialias:false, depth:false, premultipliedAlpha:false, powerPreference:'high-performance',
  });
}
