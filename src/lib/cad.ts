/**
 * What the CAD window (Cad.astro) is made of: tools with our own icons, the view cube, and plates lying flat like in Onshape.
 * Names and shortcuts are Onshape's own (checked in the program, December 2026), so they stay in English in every language.
 */
import { turner } from './turntable';
interface Tool { name: string; ink: string; blue?: string; keys?: string }
const dot = (x: number, y: number, r = 1.8) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const TOOLS = {
  undo: { name: 'Undo', ink: 'M9 5 4.500 9.500 9 14M4.500 9.500H14a5 5 0 0 1 0 10h-3' },
  redo: { name: 'Redo', ink: 'M15 5l4.500 4.500L15 14M19.500 9.500H10a5 5 0 0 0 0 10h3' },
  sketch: { name: 'Sketch', keys: 'Shift S', ink: 'M5 17l1-4L15.500 3.500l3 3L9 16z', blue: 'M4 21h16' },
  extrude: { name: 'Extrude', keys: 'Shift E', ink: 'M4 15l8-3.500L20 15l-8 3.500zM4 15v3l8 3.500 8-3.500v-3', blue: 'M12 14V3M8.500 6.500 12 3l3.500 3.500' },
  revolve: { name: 'Revolve', keys: 'Shift W', ink: 'M9 6c6-1.500 11 1 11 6s-5 7.500-11 6M12 15l-3 3 3 3', blue: 'M5 3v18' },
  fillet: { name: 'Fillet', keys: 'Shift F', ink: 'M13 4h7v16H4v-7', blue: 'M4 13a9 9 0 0 1 9-9' },
  chamfer: { name: 'Chamfer', ink: 'M13 4h7v16H4v-7', blue: 'M4 13l9-9' },
  hole: { name: 'Hole', ink: 'M3 5h18v14H3z', blue: dot(12, 12, 4) },
  pattern: { name: 'Linear pattern', ink: 'M4 4h6v6H4z', blue: 'M14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  mirror: { name: 'Mirror', ink: 'M9 7 3 18h6zM15 7l6 11h-6z', blue: 'M12 3v18' },
  plane: { name: 'Plane', ink: 'M5 8l14-4v12L5 20z' },
  line: { name: 'Line', keys: 'L', ink: 'M6.500 17.500l11-11', blue: dot(5, 19) + dot(19, 5) },
  rect: { name: 'Center point rectangle', keys: 'R', ink: 'M4 6h16v12H4z', blue: dot(12, 12) },
  circle: { name: 'Center point circle', keys: 'C', ink: dot(12, 12, 8), blue: dot(12, 12) },
  arc: { name: '3 point arc', keys: 'A', ink: 'M5 17A10 10 0 0 1 19 17', blue: dot(5, 18) + dot(19, 18) + dot(12, 13.500) },
  point: { name: 'Point', ink: '', blue: dot(12, 12, 3) },
  trim: { name: 'Trim', keys: 'M', ink: 'M7 15 17 4M17 15 7 4', blue: dot(6, 18, 2.500) + dot(18, 18, 2.500) },
  dimension: { name: 'Dimension', keys: 'D', ink: 'M4 5v14M20 5v14', blue: 'M4.500 12h15M8 9l-3.500 3L8 15M16 9l3.500 3-3.500 3' },
  coincident: { name: 'Coincident', keys: 'I', ink: 'M4 20l6.500-6.500M13.500 10.500 20 4M13.500 13.500 20 20', blue: dot(12, 12, 2.200) },
  horizontal: { name: 'Horizontal', keys: 'H', ink: 'M4 12h16' },
  vertical: { name: 'Vertical', keys: 'V', ink: 'M12 4v16' },
  insert: { name: 'Insert', keys: 'I', ink: 'M4 8l8-4 8 4v8l-8 4-8-4z', blue: 'M12 8.500v7M8.500 12h7' },
  fastened: { name: 'Fastened mate', keys: 'M', ink: 'M4 14h16v6H4zM7 8h10v6H7z', blue: 'M12 3v14M9.500 3h5' },
  revolute: { name: 'Revolute mate', keys: 'M', ink: 'M12 11v9M6 20h12', blue: 'M8 12.500C5.500 12 4 10.800 4 9.500 4 7.500 7.500 6 12 6s8 1.500 8 3.500c0 1.300-1.500 2.500-4 3M18.500 14.500 16 12.500l2-2.500' },
  slider: { name: 'Slider mate', keys: 'M', ink: 'M3 20h18M7 11h10v9H7z', blue: 'M4 6h16M7 3 4 6l3 3M17 3l3 3-3 3' },
  history: { name: 'Versions and history', ink: 'M7 6v12M10 5h10M10 12h7M10 19h10', blue: dot(7, 5) + dot(7, 12) + dot(7, 19) },
  part: { name: 'Part', ink: 'M4 8.500 12 5l8 3.500V16l-8 3.500L4 16zM4 8.500 12 12l8-3.500M12 12v7.500' },
  origin: { name: 'Origin', ink: dot(12, 12, 3.500) },
  measure: { name: 'Measure', ink: 'M3 9h18v7H3zM7 9v3M11 9v4M15 9v3M19 9v0' },
} satisfies Record<string, Tool>;
export type ToolName = keyof typeof TOOLS;
export const BARS = {
  studio: [['undo', 'redo'], ['sketch'], ['extrude', 'revolve'], ['fillet', 'chamfer', 'hole'], ['pattern', 'mirror'], ['plane']],
  sketch: [['undo', 'redo'], ['extrude', 'revolve'], ['line', 'rect', 'circle', 'arc', 'point'], ['fillet', 'trim', 'mirror', 'pattern'], ['dimension'], ['coincident']],
  assembly: [['undo', 'redo'], ['insert'], ['fastened', 'revolute', 'slider'], ['pattern', 'mirror']],
} as const satisfies Record<string, readonly (readonly ToolName[])[]>;
export const icon = (name: ToolName) => { const t: Tool = TOOLS[name]; return `<svg viewBox="0 0 24 24" class="cad-i" aria-hidden="true"><path d="${t.ink}"/>${t.blue ? `<path class="cad-i__b" d="${t.blue}"/>` : ''}</svg>`; };
/** The buttons on top, with one of them pressed. */
export const bar = (kind: keyof typeof BARS, on?: ToolName) => (BARS[kind] as readonly (readonly ToolName[])[]).map((group) => `<span>${group.map((k) => `<i data-tool="${k}" title="${TOOLS[k].name}"${k === on ? ' data-on' : ''}>${icon(k)}${k === 'sketch' || k === 'insert' ? `<em>${TOOLS[k].name}</em>` : ''}</i>`).join('')}</span>`).join('');
/** One line of the feature list. `on` is the step being edited, `loose` a sketch that can still move, `off` a hidden sketch. */
export interface Row { icon: ToolName; name: string; state?: 'on' | 'off' | 'loose' }
export const row = (r: Row) => `<li${r.state ? ` data-state="${r.state}"` : ''}>${icon(r.icon)}<span>${r.name.replace(/</g, '&lt;')}</span></li>`;

type V = readonly [number, number, number];
const FACES: [string, V, V, V][] = [['Front', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['Right', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['Back', [0, 0, -1], [-1, 0, 0], [0, 1, 0]], ['Left', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['Top', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['Bottom', [0, -1, 0], [1, 0, 0], [0, 0, 1]]];
/** The cube in the corner that says which side you're looking at. x right, y up, z towards the front. */
export function cube(yaw: number, pitch: number) {
  const turn = turner(yaw, pitch), S = 19, at = (v: V) => { const [x, y] = turn(v[0] * S, v[1] * S, v[2] * S); return [x, -y] as const; }, f = (n: number) => n.toFixed(2);
  const axis = (v: V, name: string, color: string) => { const o = at([-1, -1, 1]), e = at([-1 + v[0] * 2.700, -1 + v[1] * 2.700, 1 + v[2] * 2.700]); return Math.hypot(e[0] - o[0], e[1] - o[1]) < 8 ? '' : `<path d="M${o.map(f).join(' ')}L${e.map(f).join(' ')}" stroke="${color}"/><text x="${f(e[0] + (e[0] - o[0]) * 0.13)}" y="${f(e[1] + (e[1] - o[1]) * 0.13 + 3)}" fill="${color}">${name}</text>`; };
  return axis([1, 0, 0], 'X', '#ff8a80') + axis([0, 0, -1], 'Y', '#8fd18a') + axis([0, 1, 0], 'Z', '#8ab8ff') + FACES.map(([name, n, r, u]) => {
    if (turn(...n)[2] < 0.05) return ''; const c = at(n), a = at(r), b = at(u), corner = (i: number, j: number) => `${f(c[0] + a[0] * i + b[0] * j)} ${f(c[1] + a[1] * i + b[1] * j)}`;
    return `<path class="cube__face" d="M${corner(-1, -1)}L${corner(1, -1)}L${corner(1, 1)}L${corner(-1, 1)}Z"/><text class="cube__name" transform="matrix(${[a[0] / S, a[1] / S, -b[0] / S, -b[1] / S, c[0], c[1]].map(f).join(' ')})" y="3.500">${name}</text>`;
  }).join('');
}
