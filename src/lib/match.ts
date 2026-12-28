/** A made-up BIOBUZZ match. Points: Competition Manual TU15, table 10-2. Times in seconds from the start: 30 autonomous, 8 of pause, 120 driven. */
export const POINTS = { leave: 3, park: 5, tip: 20, bottom: 5, flower: 2, cell: 2, garden: 1 };
export const AUTO = 30, DRIVE = 38, LAST = 158, FLOWERS_OPEN = LAST - 60;
export type Side = 'red' | 'blue';
export interface Score { at: number; side: Side; points: number; text: string; bot?: number }
const P = POINTS;
export const SCORES: Score[] = [
  { at: 3, side: 'red', points: 2 * P.leave, text: 'leave2' }, { at: 4, side: 'blue', points: P.leave, text: 'leave1' },
  { at: 15, side: 'red', points: P.tip, text: 'tipAuto', bot: 0 }, { at: 24, side: 'blue', points: P.tip, text: 'tipAuto', bot: 2 }, { at: 30, side: 'red', points: P.park, text: 'park' },
  { at: 60, side: 'red', points: P.tip, text: 'tip', bot: 0 }, { at: 74, side: 'blue', points: P.tip, text: 'tip', bot: 2 }, { at: 92, side: 'red', points: P.tip, text: 'tip', bot: 0 }, { at: 118, side: 'blue', points: P.tip, text: 'tip', bot: 2 }, { at: 128, side: 'red', points: P.tip, text: 'tip', bot: 0 },
  { at: 158, side: 'red', points: 2 * P.park + P.bottom + 6 * P.flower, text: 'endRed' }, { at: 158, side: 'blue', points: P.park + 2 * P.bottom + 11 * P.flower, text: 'endBlue' },
];
export const total = (side: Side, at: number) => SCORES.filter((s) => s.side === side && s.at <= at).reduce((n, s) => n + s.points, 0);
/** Where each robot is: [second, x, y], in inches. */
export const PATHS: [number, number, number][][] = [
  [[0, 10, 62], [3, 28, 62], [8, 30, 78], [15, 30, 78], [21, 18, 96], [30, 30, 84], [38, 30, 84], [42, 30, 50], [47, 48, 16], [54, 30, 60], [60, 30, 60], [70, 48, 16], [84, 32, 50], [92, 32, 50], [104, 48, 16], [112, 30, 44], [120, 30, 74], [128, 30, 74], [142, 32, 40], [150, 30, 26], [156, 14, 24], [158, 14, 24]],
  [[0, 10, 34], [3, 26, 30], [12, 46, 18], [20, 46, 18], [29, 14, 40], [38, 11, 40], [48, 10, 110], [62, 40, 126], [80, 70, 118], [98, 80, 126], [112, 94, 128], [130, 60, 120], [144, 12, 112], [156, 12, 46], [158, 12, 46]],
  [[0, 134, 82], [4, 118, 82], [14, 114, 66], [24, 114, 66], [38, 114, 66], [48, 128, 48], [66, 114, 74], [74, 114, 74], [88, 128, 48], [108, 112, 84], [118, 112, 84], [134, 128, 48], [148, 118, 86], [156, 130, 106], [158, 130, 106]],
  [[0, 134, 32], [38, 134, 32], [50, 112, 14], [62, 92, 24], [74, 92, 24], [88, 126, 14], [98, 126, 14], [112, 92, 24], [126, 74, 16], [138, 56, 14], [158, 56, 14]],
];
export function pose(bot: number, at: number) {
  const path = PATHS[bot]!, i = Math.max(1, path.findIndex(([s]) => s >= at)), [s0, x0, y0] = path[i - 1]!, [s1, x1, y1] = path[i]!, k = Math.min(1, Math.max(0, (at - s0) / (s1 - s0))), e = k * k * (3 - 2 * k);
  return { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e };
}
