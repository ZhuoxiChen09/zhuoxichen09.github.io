// Distances in the print and wake are CSS pixels. Depth bias and neck height
// are measured in the scan's chin-to-crown units.
// Owner decision, 2 Dec 2026: turn the resting head right, lift the chin and tilt the crown left.
export const REST = { yaw: 0.62, pitch: 0.03, roll: 0.05 } as const;
export const LIGHT = {
  azimuth: -.8, elevation: .5,
  rim: [.8, .32, -.5], fill: [.62, -.2, .76],
  shadowSize: 2048, extent: 1.3, center: [0, -.3, 0], offset: [1.6, 3],
  normalBias: .0065, tapSpacing: 1.25, shadowHalfDepth: 2.5,
  wrap: .24, falloff: 1.45, shadowFloor: .16, keyWeight: 1.02,
  skyWeight: .17, fillWeight: .1, occludedKey: .5,
  cavityStart: .12, cavityEnd: .55, creaseWeight: .52,
  specPower: 30, specWeight: .16, fresnelPower: 2.6, rimMask: [-.35, .45],
} as const;

export function lightDirection(azimuth: number, elevation: number) {
  return new Float32Array([Math.sin(azimuth)*Math.cos(elevation), Math.sin(elevation),
    Math.cos(azimuth)*Math.cos(elevation)]);
}

export const PRINT = {
  cellCss: 1, maxCellCss: 4, maxDpr: 2,
  exposure: 1.1, gamma: 1, rimAmt: .22, deep: .2,
  scatter: 8, smear: 12, lift: 16, sparks: .07, grainHz: 30,
  padding: 16, feather: 48, dissolveDrift: 180, fallStart: 60, fallRange: 420,
} as const;
export const INKS = {
  paper: [233, 227, 208], ink: [23, 82, 54], deep: [13, 53, 35], sun: [215, 242, 100],
} as const;
export const WAKE = {
  radius: 56, halfLife: .55, minSpeed: 30, fullSpeed: 1200,
  scale: .25, strength: .95, floorDecay: .0045,
  onset: .025, full: .9, grainStart: .04, grainFull: .45,
} as const;
export const CAMERA = { verticalFov: 18 } as const;
export const NECK = { lower: -.68, upper: -.45, chest: .36 } as const;

// Keep shader literals floating-point even when the tuning value is an integer.
export const scalar = (n: number) => Number.isInteger(n) ? n.toFixed(1) : String(n);
export const vector = (v: readonly number[]) => 'vec' + v.length + '(' + v.map(scalar).join(',') + ')';
