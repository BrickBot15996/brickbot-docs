/** Draws simple solids (an outline pushed along z) as shaded SVG, seen at an angle. Runs at build time only. */
import { TAU } from './geom';
type P = readonly [number, number];
const YAW = (52 * Math.PI) / 180, PITCH = (20 * Math.PI) / 180;
const s = Math.sin(YAW), c = Math.cos(YAW), st = Math.sin(PITCH), ct = Math.cos(PITCH);
export const Z_AXIS: P = [s, c * st];
const flat = (x: number, y: number, z: number): P => [x * c + z * s, y * ct + (-x * s + z * c) * st];
const path = (pts: P[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

const shade = (hex: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
const LIGHT: P = [-0.45, -0.89];

export const ngon = (n: number, r: number, cx = 0, cy = 0, spin = 0): P[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(spin + (i * TAU) / n), cy + r * Math.sin(spin + (i * TAU) / n)] as const);
export const shift = (pts: readonly P[], x: number, y: number): P[] => pts.map(([a, b]) => [a + x, b + y] as const);

function walls(pts: readonly P[], z0: number, z1: number, color: string, inside: boolean) {
  let area = 0;
  pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; area += x * v - u * y; });
  const way = Math.sign(area) * (inside ? -1 : 1), buckets = new Map<number, string>();
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length], l = Math.hypot(u - x, v - y);
    if (l < 1e-6) return;
    const nx = (way * (v - y)) / l, ny = (-way * (u - x)) / l;
    if (-nx * s * ct - ny * st <= 0.001) return; // faces away
    const k = Math.round((0.5 + 0.34 * (nx * LIGHT[0] + ny * LIGHT[1])) * 8) / 8;
    buckets.set(k, (buckets.get(k) ?? '') + path([flat(x, y, z0), flat(u, v, z0), flat(u, v, z1), flat(x, y, z1)]));
  });
  return [...buckets].map(([k, d]) => { const col = shade(color, k); return `<path d="${d}" fill="${col}" stroke="${col}" stroke-width=".6"/>`; }).join('');
}
export interface Solid { outline: readonly P[]; holes?: (readonly P[])[]; z0: number; z1: number; color: string }
export const outerWalls = (o: Solid) => walls(o.outline, o.z0, o.z1, o.color, false);
export const innerWalls = (o: Solid) => (o.holes ?? []).map((h) => walls(h, o.z0, o.z1, o.color, true)).join('');
export const cap = (o: Solid) => `<path fill-rule="evenodd" d="${[o.outline, ...(o.holes ?? [])].map((h) => path(h.map(([x, y]) => flat(x, y, o.z1)))).join('')}" fill="${o.color}" stroke="${shade(o.color, 0.55)}" stroke-width=".8"/>`;
export const solid = (o: Solid) => outerWalls(o) + cap(o);
