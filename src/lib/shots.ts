/** Real parts photographed straight on from the robot's CAD (tools/shots), as pictures for a toy's SVG. One unit is one millimetre. */
import boxes from '../assets/shots/boxes.json';
export type ShotName = keyof typeof boxes;
const files = import.meta.glob<string>('../assets/shots/*.webp', { eager: true, query: '?url', import: 'default' });
export const url = (name: ShotName) => files[`../assets/shots/${name}.webp`]!;
/** x, y, width and height in mm, as the part sits on the robot (or from its `pivot` in tools/shots/shots.json). */
export const box = (name: ShotName) => boxes[name] as [number, number, number, number];
const image = (name: ShotName, x: number, y: number, w: number, h: number, more: string) => `<image href="${url(name)}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" ${more}/>`;
/** Where it sits on the robot: shots from the same side line up with each other. */
export const lay = (name: ShotName, k = 1, more = '') => { const [x, y, w, h] = box(name); return image(name, x * k, y * k, w * k, h * k, more); };
/** With its middle on (x, y). */
export const put = (name: ShotName, x = 0, y = 0, k = 1, more = '') => { const [, , w, h] = box(name); return image(name, x - (w * k) / 2, y - (h * k) / 2, w * k, h * k, more); };
/** An arm from (0, 0) to (l, 0): a real square beam with its first and last hole on the ends, or a channel when it is long. */
export const bar = (l: number) => (l > 60 ? put('channel-side', l / 2, 0, (l + 8) / 216) : put('beam-face', l / 2, 0, l / 48));
