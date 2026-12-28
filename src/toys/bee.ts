import floor from '../assets/match/floor.webp?url';
import { box, lay } from '../lib/shots';

/** This season's robot cut open, seen from the side, in mm of its CAD: x to the front, y down, the floor at 12. The balls have their real size, 72.7 mm, and rest where they do on the robot. */
export const BALL = 72.7, FLOOR = 11.9;
const STOPS = [[122, 124], [182.5, 83.8], [252, 62.3], [321.5, 40.9], [392, 24.5], [900, 24.5]] as const, AXLE = [133.4, 265.8] as const, UP = 71.5, REACH = 72, BEND = 0.728;
const roller = (x: number, y: number, back = false) => `<g transform="translate(${x} ${-y})"><g data-ref="belt" ${back ? 'data-back' : ''}>${lay('bee-roller')}</g></g>`;
/** Everything that moves has a data-ref: belt (the rollers), wheel, gate, aside, ball, row. */
export const bee = (balls: number) => `<g transform="translate(118 0)">${lay('bee-shooter')}</g><g transform="translate(${AXLE[0]} ${-AXLE[1]})"><g data-ref="wheel">${lay('bee-wheel')}</g></g>${roller(176.9, 144.3)}${roller(323.6, 99.4)}${roller(59.2, 144.3, true)}${roller(76.7, 83.1, true)}${lay('bee-lane')}<g data-ref="gate">${lay('bee-gate')}</g><g data-ref="aside" transform="translate(94 0)">${lay('bee-gate-open')}</g>${Array.from({ length: balls }, () => `<g data-ref="ball">${lay('bee-ball')}</g>`).join('')}<g data-ref="row"><g data-ref="roller">${lay('bee-row')}</g></g>`;
/** Where a ball is after `s` mm of its way in: 0 is right under the stopper, minus one ball the place behind it. Past the stopper it goes up, under the flywheel and out over the lip of the hood. `drop` bends the flight down. */
export function way(s: number, drop = 0.00014): [number, number] {
  if (s <= 0) { let left = -s; for (let i = 1; ; i++) { const [a, b] = STOPS[i - 1]!, [c, d] = STOPS[i]!, l = Math.hypot(c - a, d - b); if (left <= l || i === STOPS.length - 1) return [a + ((c - a) * left) / l, -(b + ((d - b) * left) / l)]; left -= l; } }
  if (s < UP) return [122 - (4 * s) / UP, -(124 + s)];
  const turn = Math.min(BEND, (s - UP) / REACH), a = -1.786 - turn, d = Math.max(0, s - UP - BEND * REACH), y = AXLE[1] + REACH * Math.sin(a) + 0.81 * d - drop * d * d, x = AXLE[0] + REACH * Math.cos(a) - 0.59 * d;
  return [x, -Math.max(BALL / 2 - FLOOR, y)];
}
/** The same robot from above, front up, its middle on 0, `size` long. The turret looks back, as it does at the start. */
export function beeTop(size: number) { const [x, y, w, h] = box('bee-base-top'), k = size / h; return `<g transform="scale(${k.toFixed(5)}) translate(${(-x - w / 2).toFixed(1)} ${(-y - h / 2).toFixed(1)})">${lay('bee-base-top')}${lay('bee-turret-top')}</g>`; }
/** The real field from above, 144 units wide, its middle on 0. The walls stick out a little. */
export const FIELD = `<image href="${floor}" x="-73.7" y="-73.7" width="147.4" height="147.4"/>`;
