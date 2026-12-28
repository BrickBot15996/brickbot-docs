/** How far a goBILDA channel bends when you push on its middle. Sizes measured in goBILDA's STEP files: 48 mm wide, 2.5 mm thick, sides 12 mm (1121 low-side) or 48 mm (1120). The holes are left out, so a real one bends a little more. */
const W = 48, T = 2.5, E = 69000; // mm, mm, N/mm² (aluminium)
export const SIDE = { low: 12, normal: 48 } as const;
export function stiffness(side: number, push: 'flat' | 'edge') {
  const s = side - T, base = W * T, legs = 2 * s * T;
  if (push === 'edge') return (T * W ** 3) / 12 + (2 * s * T ** 3) / 12 + legs * (W / 2 - T / 2) ** 2;
  const mid = (base * (T / 2) + legs * (T + s / 2)) / (base + legs);
  return (W * T ** 3) / 12 + base * (mid - T / 2) ** 2 + (2 * T * s ** 3) / 12 + legs * (T + s / 2 - mid) ** 2;
}
/** Millimetres at the middle of a channel held at both ends, with `kg` hanging from it. */
export const bend = (kg: number, side: number, push: 'flat' | 'edge', span = 432) => (kg * 9.81 * span ** 3) / (48 * E * stiffness(side, push));
