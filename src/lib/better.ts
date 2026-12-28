/** The sums behind the toys in "Make it better". All of them are simple models, good enough to show which way things go. */
export const MATCH = 120;
/** Whole cycles in a match, and how many seconds shorter each has to get for one more. */
export function cycles(parts: number[]) { const one = parts.reduce((a, b) => a + b, 0), n = Math.floor(MATCH / one + 1e-9); return { one, n, more: one - MATCH / (n + 1) }; }
/** Clean matches out of 100, if each of n parts works p percent of the time. */
export const clean = (n: number, p: number) => Math.round(100 * (p / 100) ** n);

const PUSH_N = 60, TOP = 2, STOP = 7; // force of the wheels at standstill (N), top speed (m/s), braking (m/s²)
/** Where a robot of that mass is after t seconds of a trip of d metres, and when it gets there. */
export function trip(kg: number, d: number, t = Infinity) {
  let x = 0, v = 0, s = 0; const dt = 0.005;
  while (s < t && s < 30) { const left = d - x; if (left < 0.002) break; v = v * v >= 2 * STOP * left ? Math.max(0.02, v - STOP * dt) : v + (PUSH_N / kg) * (1 - v / TOP) * dt; x = Math.min(d, x + v * dt); s += dt; }
  return { x, s };
}
/** Cycle time after h hours: only practice, or 20 hours of building something that saves 2 seconds first. */
export const practised = (h: number) => 6 + 9 * Math.exp(-h / 12), rebuilt = (h: number) => (h < 20 ? practised(0) : practised(h - 20) - 2);
/** Three weeks: some days of rebuilding, the rest driving. */
export function weeks(build: number) { const drive = 21 - build, robot = 1 + 0.25 * (1 - Math.exp(-build / 7)), driver = 0.45 + 0.55 * (1 - Math.exp(-drive / 6)), works = build ? 1 - 0.35 * Math.exp(-drive / 4) : 1; return { robot, driver, works, score: robot * driver * works }; }
