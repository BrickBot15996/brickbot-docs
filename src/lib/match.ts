import SCORED from '../assets/match/match.json' with { type: 'json' };
/** A made-up BIOBUZZ match, played by tools/match/play.py. Points: Competition Manual TU15, table 10-2. Times in seconds from the start: 30 autonomous, 8 of pause, 120 driven. */
export const POINTS = { leave: 3, park: 5, tip: 20, cell: 2, garden: 1 };
export const AUTO = 30, DRIVE = 38, LAST = 158, FLOWERS_OPEN = LAST - 60;
/** Match seconds in one second of the film. */
export const SPEED = LAST / 45;
export type Side = 'red' | 'blue';
export const SCORES = SCORED as { at: number; side: Side; points: number; text: string }[];
export const total = (side: Side, at: number) => SCORES.filter((s) => s.side === side && s.at <= at).reduce((n, s) => n + s.points, 0);
