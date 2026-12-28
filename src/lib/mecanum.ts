/** Powers for front left, front right, back left, back right. Forward, right and clockwise turn are positive, from -1 to 1. */
export type Four = [number, number, number, number];
export function mix(forward: number, right: number, turn: number): Four {
  const most = Math.max(1, Math.abs(forward) + Math.abs(right) + Math.abs(turn));
  return [forward + right + turn, forward - right - turn, forward - right + turn, forward + right - turn].map((p) => p / most) as Four;
}
/** Which way each wheel pushes the robot at full power: [right, forward]. The rollers sit at 45°, so half of the push goes sideways. */
export const PUSH: [number, number][] = [[0.5, 0.5], [-0.5, 0.5], [-0.5, 0.5], [0.5, 0.5]];
export const sum = (p: Four): [number, number] => p.reduce<[number, number]>(([x, y], v, i) => [x + v * PUSH[i]![0], y + v * PUSH[i]![1]], [0, 0]);
/** Turns a stick given in field directions into robot directions, for a robot turned `heading` radians counter-clockwise. */
export const fieldToRobot = (forward: number, right: number, heading: number): [number, number] => [forward * Math.cos(heading) - right * Math.sin(heading), forward * Math.sin(heading) + right * Math.cos(heading)];
