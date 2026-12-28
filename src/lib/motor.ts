/** A goBILDA 5203 312 RPM motor winding a string onto a 4 cm spool. Friction is ignored. */
export const MOTOR = { freeRpm: 312, stallKgCm: 24.3, stallAmps: 9.2, idleAmps: 0.25 };
export const SPOOL_CM = 2, LIFT_CM = 50;
/** `ratio` is output teeth / motor teeth. `load` is the share of the motor's stall torque in use: at 1 or more it can't move. */
export function lift(kg: number, ratio: number) {
  const load = (kg * SPOOL_CM) / ratio / MOTOR.stallKgCm, stalled = load >= 0.99;
  const cmPerS = stalled ? 0 : (MOTOR.freeRpm * (1 - load) / ratio / 60) * 2 * Math.PI * SPOOL_CM;
  return { load, stalled, cmPerS, seconds: stalled ? Infinity : LIFT_CM / cmPerS, amps: MOTOR.idleAmps + (MOTOR.stallAmps - MOTOR.idleAmps) * Math.min(1, load) };
}
/** goBILDA 5203 motors by their speed at 12 V: [RPM, stall torque in kg·cm]. All of them stall at about 9.2 A. */
export const MOTORS: [number, number][] = [[1620, 5.4], [1150, 7.9], [435, 18.7], [312, 24.3], [223, 38], [117, 68.4], [84, 93.6]];
/** Time to pull `kg` over `cm` with a spool of `mm`. `loss` is the share of the pull lost to friction. */
export function pull(rpm: number, stall: number, kg: number, cm: number, mm: number, motors = 1, loss = 0) {
  const load = (kg * (mm / 20)) / (1 - loss) / (stall * motors), stuck = load >= 0.95;
  return { load, stuck, seconds: stuck ? Infinity : cm / (((rpm * (1 - load)) / 60) * Math.PI * (mm / 10)), amps: 0.25 + 8.95 * Math.min(1, load) };
}
/** The fastest motor that uses at most `most` of its stall torque. */
export const pickMotor = (kg: number, mm: number, motors: number, loss: number, most = 0.5) => MOTORS.filter(([r, s]) => pull(r, s, kg, 1, mm, motors, loss).load <= most).sort((a, b) => pull(...a, kg, 1, mm, motors, loss).seconds - pull(...b, kg, 1, mm, motors, loss).seconds)[0];
/** Battery voltage while it gives this many amps. The drop per amp covers the battery and its wires. */
export const volts = (amps: number) => 13 - 0.09 * amps;
