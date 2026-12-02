export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (rect: DOMRect) => clamp(-rect.top / Math.max(1, rect.height - innerHeight));
export const beat = (n: number, start: number, end: number) => {
  const t = clamp((n - start) / (end - start));
  return t * t * (3 - 2 * t);
};
