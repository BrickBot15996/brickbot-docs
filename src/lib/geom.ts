/** Shapes for the toys, as SVG path strings. Angles are radians, clockwise on screen (y points down). */
export const TAU = Math.PI * 2;
type P = readonly [number, number];
const f = (n: number) => n.toFixed(2);
const polar = (r: number, a: number): P => [r * Math.cos(a), r * Math.sin(a)];
export const poly = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
export const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

const involute = (a: number) => Math.tan(a) - a;
const PRESSURE = (20 * Math.PI) / 180;

/** Outline of a real 20° involute gear, tooth 0 centred on angle 0. Two of these with the same module mesh properly. */
export function gearOutline(teeth: number, module: number): P[] {
  const r = (teeth * module) / 2, base = r * Math.cos(PRESSURE), root = r - 1.25 * module, tip = r + module, from = Math.max(base, root);
  const half = (at: number) => Math.PI / (2 * teeth) - 0.02 * (module / r) + involute(PRESSURE) - involute(Math.acos(Math.min(1, base / at)));
  const rise = [0, 0.15, 0.4, 0.7, 1].map((t) => from + (tip - from) * t);
  const pts: P[] = [], foot = half(from) + (0.22 * module) / r; // a small fillet where the tooth meets the wheel
  for (let i = 0; i < teeth; i++) {
    const c = (i * TAU) / teeth;
    pts.push(polar(root, c - foot), ...rise.map((at) => polar(at, c - half(at))));
    pts.push(...rise.toReversed().map((at) => polar(at, c + half(at))), polar(root, c + foot));
  }
  return pts;
}

/** Bore plus a ring of lightening holes, when there is room for them. Draw with fill-rule="evenodd". */
export function holes(rim: number, bore: number): string {
  const ring = (rim + bore) / 2, size = (rim - bore) * 0.29, n = Math.min(6, Math.floor((ring * TAU) / (size * 2.9)));
  let d = circle(0, 0, bore);
  if (size > 5 && n >= 3) for (let i = 0; i < n; i++) d += circle(...polar(ring, (i * TAU) / n), size);
  return d;
}
export const gear = (teeth: number, module: number, bore = 10) => poly(gearOutline(teeth, module)) + holes((teeth * module) / 2 - 2 * module, bore);

/** Rotation of a gear so that it meshes with its neighbour, which sits at angle `at` as seen from that neighbour. */
export const meshAngle = (neighbour: number, zNeighbour: number, z: number, at: number) => at + Math.PI - Math.PI / z + ((at - neighbour) * zNeighbour) / z;

const wavy = (teeth: number, radius: (phase: number) => number, steps = 12): P[] =>
  Array.from({ length: teeth * steps }, (_, i) => polar(radius((((i / steps + 0.5) % 1) - 0.5)), (i * TAU) / (teeth * steps)));
export const pitchRadius = (teeth: number, pitch: number) => (teeth * pitch) / TAU;
/** Timing pulley: groove 0 is centred on angle 0. */
export const pulleyOutline = (teeth: number, pitch: number) => {
  const r = pitchRadius(teeth, pitch) - pitch * 0.12;
  return wavy(teeth, (x) => r - pitch * 0.38 * Math.sqrt(Math.max(0, 1 - (x / 0.33) ** 2)));
};
export const pulley = (teeth: number, pitch: number, bore = 10) => poly(pulleyOutline(teeth, pitch)) + holes(pitchRadius(teeth, pitch) - pitch * 0.9, bore);
/** Chain sprocket: the seat of roller 0 is centred on angle 0. */
export const sprocket = (teeth: number, pitch: number, bore = 10) => {
  const r = pitchRadius(teeth, pitch);
  return poly(wavy(teeth, (x) => r - pitch * 0.3 + pitch * 0.5 * Math.sin(Math.PI * Math.abs(x)) ** 1.6)) + holes(r - pitch * 0.75, bore);
};

export interface Loop { length: number; d: string; at(s: number): { x: number; y: number; nx: number; ny: number }; start1: number; start2: number; s2: number }
/**
 * A belt or chain round two wheels, travelling clockwise. `sag` lets both straight runs hang down.
 * s = 0 is where it meets wheel 1 (at angle start1); it meets wheel 2 at s2 (angle start2).
 */
export function loop(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, sag = 0): Loop {
  const phi = Math.atan2(y2 - y1, x2 - x1), dist = Math.hypot(x2 - x1, y2 - y1), beta = Math.acos((r1 - r2) / dist);
  const straight = Math.sqrt(dist ** 2 - (r1 - r2) ** 2), run = straight + (8 * sag ** 2) / (3 * straight); // parabola length
  const a1 = r1 * (TAU - 2 * beta), a2 = r2 * 2 * beta, length = a1 + run + a2 + run;
  const on = (x: number, y: number, r: number, a: number) => ({ x: x + r * Math.cos(a), y: y + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
  const start1 = phi + beta, start2 = phi - beta;
  const span = (from: ReturnType<typeof on>, to: ReturnType<typeof on>, t: number) => {
    const tx = to.x - from.x, ty = to.y - from.y + 4 * sag * (1 - 2 * t), l = Math.hypot(tx, ty);
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t + 4 * sag * t * (1 - t), nx: ty / l, ny: -tx / l };
  };
  const p1 = on(x1, y1, r1, start1), p2 = on(x1, y1, r1, start2), p3 = on(x2, y2, r2, start2), p4 = on(x2, y2, r2, start1);
  const at = (raw: number) => {
    let s = ((raw % length) + length) % length;
    if (s < a1) return on(x1, y1, r1, start1 + s / r1);
    if ((s -= a1) < run) return span(p2, p3, s / run);
    if ((s -= run) < a2) return on(x2, y2, r2, start2 + s / r2);
    return span(p4, p1, (s - a2) / run);
  };
  const bend = (a: typeof p1, b: typeof p1) => `Q${f((a.x + b.x) / 2)} ${f((a.y + b.y) / 2 + 2 * sag)} ${f(b.x)} ${f(b.y)}`;
  const d = `M${f(p1.x)} ${f(p1.y)}A${f(r1)} ${f(r1)} 0 ${beta < Math.PI / 2 ? 1 : 0} 1 ${f(p2.x)} ${f(p2.y)}${bend(p2, p3)}A${f(r2)} ${f(r2)} 0 ${beta > Math.PI / 2 ? 1 : 0} 1 ${f(p4.x)} ${f(p4.y)}${bend(p4, p1)}Z`;
  return { length, d, at, start1, start2, s2: a1 + run };
}
/** Rotation of both wheels once the loop has moved on by `moved` teeth, so the teeth sit in their grooves. */
export const wheelAngles = (l: Loop, count: number, z1: number, z2: number, moved: number): [number, number] => [
  l.start1 + (moved * TAU) / z1,
  l.start2 + ((moved - (l.s2 * count) / l.length) * TAU) / z2,
];
/** The teeth on the inside of a belt. */
export function beltTeeth(l: Loop, count: number, moved: number, height: number): string {
  const pitch = l.length / count, w = pitch * 0.27;
  let d = '';
  for (let i = 0; i < count; i++) {
    const { x, y, nx, ny } = l.at((i + moved) * pitch), tx = -ny, ty = nx;
    const p = (along: number, inward: number): P => [x + tx * along - nx * inward, y + ty * along - ny * inward];
    d += poly([p(-w, 0), p(-w * 0.85, height * 0.65), p(-w * 0.4, height), p(w * 0.4, height), p(w * 0.85, height * 0.65), p(w, 0)]);
  }
  return d;
}
/** Chain links as line segments: `outer` and `inner` plates alternate, `pins` are zero-length (round caps draw them). `count` must be even. */
export function chainLinks(l: Loop, count: number, moved: number) {
  const pitch = l.length / count, pts = Array.from({ length: count + 1 }, (_, i) => l.at((i + moved) * pitch));
  let outer = '', inner = '', pins = '';
  for (let i = 0; i < count; i++) {
    const a = pts[i], b = pts[i + 1], seg = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
    if (i % 2) inner += seg; else outer += seg;
    pins += `M${f(a.x)} ${f(a.y)}h.01`;
  }
  return { outer, inner, pins };
}
