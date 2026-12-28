/**
 * Draws flat parts pushed along z (an outline with holes, from z0 to z1) as shaded SVG, from any side, while the page runs.
 * x goes right, y up, z towards you. The parts must be given from back to front along z. Good for plates; not for shapes that wrap around each other.
 */
type P = readonly [number, number];
export interface Slab { outline: readonly P[]; holes?: readonly (readonly P[])[]; z0: number; z1: number; color: string }
export const ring = (r: number, cx = 0, cy = 0, n = 28): P[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)] as const);
/** A rectangle with rounded corners, centred on cx, cy. */
export function plate(w: number, h: number, r = 0, cx = 0, cy = 0): P[] {
  if (!r) return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
  return [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([sx, sy, a]) => Array.from({ length: 7 }, (_, i) => { const t = ((a! + i * 15) * Math.PI) / 180; return [cx + sx! * (w / 2 - r) + r * Math.cos(t), cy + sy! * (h / 2 - r) + r * Math.sin(t)] as const; }));
}
const tint = (hex: string, k: number) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k))).join(' ')})`;
/** Turns a point: right, up, towards you. */
export function turner(yaw: number, pitch: number) {
  const a = (-yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return (x: number, y: number, z: number) => { const u = x * ca + z * sa, w = -x * sa + z * ca; return [u, y * cb - w * sb, y * sb + w * cb] as const; };
}
/** `yaw` turns the part to show its right side, `pitch` shows its top (degrees). `flat` paints everything one colour: a shadow. */
export function draw(slabs: readonly Slab[], yaw: number, pitch: number, flat?: string) {
  const turn = turner(yaw, pitch);
  const at = (x: number, y: number, z: number) => { const [u, v] = turn(x, y, z); return `${u.toFixed(2)} ${(-v).toFixed(2)}`; }, front = turn(0, 0, 1)[2] >= 0;
  const light = (n: readonly [number, number, number]) => 0.42 + 0.58 * Math.max(0, n[0] * -0.35 + n[1] * 0.55 + n[2] * 0.76);
  const wall = (pts: readonly P[], o: Slab, inside: boolean) => {
    const area = pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]!; return s + x * v - u * y; }, 0), way = Math.sign(area) * (inside ? -1 : 1), faces: { z: number; d: string }[] = [];
    pts.forEach(([x, y], i) => {
      const [u, v] = pts[(i + 1) % pts.length]!, l = Math.hypot(u - x, v - y); if (l < 1e-6) return;
      const n = turn((way * (v - y)) / l, (-way * (u - x)) / l, 0); if (n[2] <= 0.001) return;
      const fill = flat ?? tint(o.color, light(n)); faces.push({ z: turn((x + u) / 2, (y + v) / 2, (o.z0 + o.z1) / 2)[2], d: `<path d="M${at(x, y, o.z0)}L${at(u, v, o.z0)}L${at(u, v, o.z1)}L${at(x, y, o.z1)}Z" fill="${fill}" stroke="${fill}" stroke-width=".4" stroke-linejoin="round"/>` });
    });
    return faces.sort((p, q) => p.z - q.z).map((f) => f.d).join('');
  };
  return (front ? slabs : slabs.toReversed()).map((o) => {
    const z = front ? o.z1 : o.z0, fill = flat ?? tint(o.color, light(turn(0, 0, front ? 1 : -1))), edge = flat ?? tint(o.color, 0.5);
    return (o.holes ?? []).map((h) => wall(h, o, true)).join('') + wall(o.outline, o, false) + `<path fill-rule="evenodd" d="${[o.outline, ...(o.holes ?? [])].map((r) => `M${r.map(([x, y]) => at(x, y, z)).join('L')}Z`).join('')}" fill="${fill}" stroke="${edge}" stroke-width=".35"/>`;
  }).join('');
}
/** Plates that lie on the table, like in a CAD program: z goes up. Same angles as `draw`: yaw 45 and pitch 35 is the usual corner view. `at` gives a point on the drawing. */
export function lying(yaw: number, pitch: number) {
  const k = (-yaw * Math.PI) / 180, c = Math.cos(k), s = Math.sin(k), spun = ([x, y]: P): P => [x * c - y * s, x * s + y * c], turn = turner(0, pitch - 90);
  return {
    draw: (slabs: readonly Slab[]) => draw(slabs.map((o) => ({ ...o, outline: o.outline.map(spun), holes: o.holes?.map((h) => h.map(spun)) })), 0, pitch - 90),
    at: (x: number, y: number, z = 0): [number, number] => { const [u, v] = turn(...(spun([x, y]) as [number, number]), z); return [u, -v]; },
  };
}
