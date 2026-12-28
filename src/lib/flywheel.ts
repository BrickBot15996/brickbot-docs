/** A flywheel that throws balls. Speed is a fraction of full speed. `mass` is its spin energy at full speed, counted in shots: a shot takes 1. */
export const WHEEL = { light: 3.6, heavy: 8 } as const;
/** A quarter of a second between balls, starting at `first`. Returns the speed at every step and just before each shot. */
export function shoot(mass: number, power = 1.7, first = 5.2, gap = 0.25, shots = 4, end = 8.6, dt = 0.01) {
  let v = 0, next = 0; const speed: [number, number][] = [], before: number[] = [];
  for (let t = 0; t <= end + 1e-9; t += dt) {
    if (next < shots && t >= first + next * gap) { before.push(v); v = Math.sqrt(Math.max(0, v * v - 1 / mass)); next++; }
    speed.push([t, v]); v = Math.min(1, v + ((power * (1 - v)) / mass) * 2.2 * dt); // the motor pushes less the closer it gets to its top speed
  }
  return { speed, before };
}
