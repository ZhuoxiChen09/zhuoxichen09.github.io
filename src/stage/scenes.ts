export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (rect: DOMRect) => clamp(-rect.top / Math.max(1, rect.height - innerHeight));

// The opening pins for `openingScreens` viewports and the project sheet rises over
// its last one. The beats below are written for a sheet that enters at .6875, so a
// shorter opening keeps the same choreography with less scrolling before the work.
export const openingScreens = 3;
const authored = .6875, enters = (openingScreens - 2) / (openingScreens - 1);
export const openingProgress = (rect: DOMRect) => {
  const p = progress(rect);
  return p < enters ? p * authored / enters : authored + (p - enters) * (1 - authored) / (1 - enters);
};
export const openingScroll = (p: number) => p < authored
  ? p * enters / authored : enters + (p - authored) * (1 - enters) / (1 - authored);
export const beat = (n: number, start: number, end: number) => {
  const t = clamp((n - start) / (end - start));
  return t * t * (3 - 2 * t);
};
