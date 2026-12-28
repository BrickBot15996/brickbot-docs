/** Belts round two pulleys. Millimetres. */
export const pitchDiameter = (teeth: number, pitch: number) => (teeth * pitch) / Math.PI;
/** The exact length of a belt round pulleys with `a` and `b` teeth whose shafts are `dist` apart. */
export function beltLength(a: number, b: number, pitch: number, dist: number) {
  const r = pitchDiameter(a, pitch) / 2, R = pitchDiameter(b, pitch) / 2, tilt = Math.asin((R - r) / dist);
  return 2 * dist * Math.cos(tilt) + Math.PI * (r + R) + 2 * tilt * (R - r);
}
/** Where to put the shafts so that a belt with `teeth` teeth fits, or undefined if it's too short to go round. */
export function shaftDistance(a: number, b: number, pitch: number, teeth: number) {
  let lo = Math.abs(pitchDiameter(b, pitch) - pitchDiameter(a, pitch)) / 2 + 1e-6, hi = teeth * pitch; if (beltLength(a, b, pitch, lo) > teeth * pitch) return undefined;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (beltLength(a, b, pitch, m) < teeth * pitch) lo = m; else hi = m; }
  return lo;
}
/** How many teeth of the smaller pulley the belt touches. */
export function inMesh(a: number, b: number, pitch: number, dist: number) { const tilt = Math.asin(Math.abs(pitchDiameter(b, pitch) - pitchDiameter(a, pitch)) / 2 / dist); return Math.floor((Math.min(a, b) * (Math.PI - 2 * tilt)) / (2 * Math.PI)); }
