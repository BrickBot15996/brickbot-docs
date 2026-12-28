/** The curve a + b·x + c·x² that passes closest to all the points. */
export function fitCurve(p: readonly [number, number][]): [number, number, number] {
  const s = (f: (x: number, y: number) => number) => p.reduce((n, [x, y]) => n + f(x, y), 0), m = [0, 1, 2].map((r) => [...[0, 1, 2].map((c) => s((x) => x ** (r + c))), s((x, y) => y * x ** r)]);
  for (let i = 0; i < 3; i++) { const best = [0, 1, 2].slice(i).reduce((a, r) => (Math.abs(m[r]![i]!) > Math.abs(m[a]![i]!) ? r : a), i); [m[i], m[best]] = [m[best]!, m[i]!]; for (let r = 0; r < 3; r++) if (r !== i) { const k = m[r]![i]! / m[i]![i]!; m[r] = m[r]!.map((v, c) => v - k * m[i]![c]!); } }
  return [0, 1, 2].map((i) => m[i]![3]! / m[i]![i]!) as [number, number, number];
}
export const onCurve = ([a, b, c]: readonly number[], x: number) => a! + b! * x + c! * x * x;
