/** The side plate of the DECODE robot, traced from its CAD picture by tools/shots/trace.py. In mm, y down, where it sits on the robot. */
import plate from '../assets/shots/plate.json';
type P = number[][];
const path = (p: P) => `M${p.map(([x, y]) => `${x} ${y}`).join('L')}Z`, ring = ([x, y, r]: number[], more = 0) => `M${x! - r! - more} ${y}a${r! + more} ${r! + more} 0 1 0 ${2 * (r! + more)} 0a${r! + more} ${r! + more} 0 1 0 ${-2 * (r! + more)} 0Z`;
const area = (p: P) => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p.at(i - 1)!; return s + x! * v! - u! * y!; }, 0)) / 2, round = (p: P) => p.reduce((s, [x, y], i) => s + Math.hypot(x! - p.at(i - 1)![0]!, y! - p.at(i - 1)![1]!), 0);
export const OUTLINE = path(plate.outline), POCKETS = plate.pockets.map(path), HOLES = plate.holes.map((h) => ring(h));
/** Bearing holes and the motor's hole, then the screw holes. */
export const BIG = plate.holes.filter(([, , r]) => r! > 4), BOLTS = plate.holes.filter(([, , r]) => r! <= 4), hole = ring;
const drilled = plate.holes.reduce((s, [, , r]) => s + Math.PI * r! * r!, 0), whole = area(plate.outline) - drilled;
/** Grams for `mm` of aluminium with these pockets cut out, each one made `extra` mm bigger all round. */
export const grams = (cut: number[], mm = 3, extra = 0) => (whole - cut.reduce((s, i) => s + area(plate.pockets[i]!) + round(plate.pockets[i]!) * extra, 0)) * mm * 0.0027;
export const POCKET_COUNT = plate.pockets.length;
