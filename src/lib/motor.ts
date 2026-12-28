/** A goBILDA 5203 312 RPM motor winding a string onto a 4 cm spool. Friction is ignored. */
export const MOTOR = { freeRpm: 312, stallKgCm: 24.3, stallAmps: 9.2, idleAmps: 0.25 };
export const SPOOL_CM = 2, LIFT_CM = 50;
/** `ratio` is output teeth / motor teeth. `load` is the share of the motor's stall torque in use: at 1 or more it can't move. */
export function lift(kg: number, ratio: number) {
  const load = (kg * SPOOL_CM) / ratio / MOTOR.stallKgCm, stalled = load >= 0.99;
  const cmPerS = stalled ? 0 : (MOTOR.freeRpm * (1 - load) / ratio / 60) * 2 * Math.PI * SPOOL_CM;
  return { load, stalled, cmPerS, seconds: stalled ? Infinity : LIFT_CM / cmPerS, amps: MOTOR.idleAmps + (MOTOR.stallAmps - MOTOR.idleAmps) * Math.min(1, load) };
}
