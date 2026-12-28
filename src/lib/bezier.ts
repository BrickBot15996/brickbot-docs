export interface Pt { x: number; y: number }
/** A point on a cubic curve, and the direction it's going in there. */
export function cubic([a, b, c, d]: readonly [Pt, Pt, Pt, Pt], t: number) {
  const u = 1 - t, mix = (k: 'x' | 'y') => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k], slope = (k: 'x' | 'y') => 3 * (u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]));
  return { x: mix('x'), y: mix('y'), angle: Math.atan2(slope('y'), slope('x')) };
}
