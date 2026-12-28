import { Toy } from '../lib/toy';
import { lying, plate, ring, type Slab } from '../lib/turntable';
import { spin } from '../lib/spin';
import { bar, cube, icon, row, TOOLS, type Row, type ToolName } from '../lib/cad';

const M4 = [-16, -8].map((x) => ring(2.25, x, 0)), WINDOW = plate(18, 9, 0, 10, 0), BLOCK = plate(26, 17, 0, 10, 0), TOP = 4, RIM = 7;
type Mark = readonly [text: string, x: number, y: number, z: number, dx: number, dy: number];
interface Stage { row: Row; use: ToolName[]; tabs?: [string[], string]; fields: [string, string][]; shape?: readonly (readonly [number, number])[]; z?: number; marks?: Mark[] }
/** Every step as it really goes in Onshape. The block comes before the window: a rim drawn round the window would fill it in again. */
const STAGES: Stage[] = [
  { row: { icon: 'sketch', name: 'Sketch 1' }, use: ['sketch', 'rect', 'dimension'], fields: [['Sketch plane', 'Top plane']], shape: plate(52, 24), z: 0, marks: [['52', 0, -12, 0, -4, 5], ['24', 26, 0, 0, 5, 3]] },
  { row: { icon: 'extrude', name: 'Extrude 1' }, use: ['extrude'], tabs: [['New', 'Add', 'Remove'], 'New'], fields: [['Faces and sketch regions', 'Faces of Sketch 1'], ['End type', 'Blind'], ['Depth', '4 mm']] },
  { row: { icon: 'sketch', name: 'Sketch 2' }, use: ['sketch', 'point', 'dimension'], fields: [['Sketch plane', 'Face of Extrude 1']], z: TOP, marks: [['8', -8, 0, TOP, -1, -4], ['16', -16, 0, TOP, -1, -4]] },
  { row: { icon: 'hole', name: 'Ø 4.5 mm THRU' }, use: ['hole'], tabs: [['Inch', 'Metric'], 'Metric'], fields: [['Sketch points', 'Sketch 2'], ['Hole type', 'Clearance'], ['Size', 'M4'], ['Fastener fit', 'Normal'], ['Termination', 'Through all']] },
  { row: { icon: 'sketch', name: 'Sketch 3' }, use: ['sketch', 'rect', 'dimension'], fields: [['Sketch plane', 'Face of Extrude 1']], shape: BLOCK, z: TOP, marks: [['26', 10, 8.5, TOP, 3, -2], ['17', 23, 0, TOP, 2.5, 3.5]] },
  { row: { icon: 'extrude', name: 'Extrude 2' }, use: ['extrude'], tabs: [['New', 'Add', 'Remove'], 'Add'], fields: [['Faces and sketch regions', 'Faces of Sketch 3'], ['End type', 'Blind'], ['Depth', '3 mm']] },
  { row: { icon: 'sketch', name: 'Sketch 4' }, use: ['sketch', 'rect', 'dimension'], fields: [['Sketch plane', 'Face of Extrude 2']], shape: WINDOW, z: RIM, marks: [['18', 10, 4.5, RIM, 2.5, -1.5], ['9', 19, 0, RIM, 1.8, 3.2]] },
  { row: { icon: 'extrude', name: 'Extrude 3' }, use: ['extrude'], tabs: [['New', 'Add', 'Remove'], 'Remove'], fields: [['Faces and sketch regions', 'Faces of Sketch 4'], ['End type', 'Through all']] },
  { row: { icon: 'fillet', name: 'Fillet 1' }, use: ['fillet'], fields: [['Entities to fillet', '4 edges'], ['Radius', '5 mm']] },
], LAST = STAGES.length - 1;
class BracketSteps extends Toy {
  view = { yaw: 45, pitch: 35 }; now = 0;
  setup() { spin(this.querySelector('svg[role="img"]')!, this.view, () => this.scene()); this.$('next').addEventListener('click', () => { this.now = Math.min(LAST, this.now + 1); this.draw(); }); this.$('back').addEventListener('click', () => { this.now = Math.max(0, this.now - 1); this.draw(); }); this.draw(); }
  scene() {
    const n = this.now, s = STAGES[n]!, flat = lying(this.view.yaw, this.view.pitch), color = '#93b4cc', cut = n >= 7 ? [WINDOW] : [], holes = [...(n >= 3 ? M4 : []), ...cut], at = (x: number, y: number, z: number) => flat.at(x, y, z).map((v) => v.toFixed(2)).join(' ');
    const slabs: Slab[] = n === 0 ? [] : [{ outline: plate(52, 24, n >= 8 ? 5 : 0), holes, z0: 0, z1: TOP, color }, ...(n >= 5 ? [{ outline: BLOCK, holes: cut, z0: TOP, z1: RIM, color }] : [])];
    const lines = this.view.pitch < 0 ? '' : (s.shape ? `<path class="cad__sketch" d="M${s.shape.map(([x, y]) => at(x, y, s.z!)).join('L')}Z"/>` : '') + (n === 2 ? [-16, -8].map((x) => `<circle class="cad__point" r=".9" transform="translate(${at(x, 0, TOP)})"/>`).join('') : '') + (s.marks ?? []).map(([text, x, y, z, dx, dy]) => { const [u, v] = flat.at(x, y, z); return `<text class="cad__dim" x="${(u + dx).toFixed(2)}" y="${(v + dy).toFixed(2)}">${text}</text>`; }).join('');
    this.$('scene').innerHTML = `${flat.draw(slabs)}${lines}${n ? '' : `<circle class="cad__origin" r=".7" transform="translate(${at(0, 0, 0)})"/>`}`; this.$('cube').innerHTML = cube(this.view.yaw, this.view.pitch);
  }
  draw() {
    const n = this.now, s = STAGES[n]!; this.scene(); this.text('title', s.row.name);
    this.$('fields').innerHTML = (s.tabs ? `<p class="cad__seg">${s.tabs[0].map((x) => `<span${x === s.tabs![1] ? ' data-on' : ''}>${x}</span>`).join('')}</p>` : '') + s.fields.map(([k, v]) => `<p class="cad__f"><span>${k}</span><b>${v}</b></p>`).join('');
    this.$('rows').innerHTML = row({ icon: 'origin', name: 'Default geometry' }) + STAGES.slice(0, n + 1).map((x, i) => row({ ...x.row, state: i === n ? 'on' : x.row.icon === 'sketch' ? 'off' : undefined })).join(''); this.text('count', `(${n + 5})`); this.text('made', `(${n ? 1 : 0})`); this.$('parts').innerHTML = n ? row({ icon: 'part', name: 'Part 1' }) : '';
    this.$('use').innerHTML = s.use.map((k) => { const keys = 'keys' in TOOLS[k] ? (TOOLS[k] as { keys: string }).keys : ''; return `<li>${icon(k)}${TOOLS[k].name}${keys ? `<span class="keys">${keys.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</span>` : ''}</li>`; }).join('');
    const drawing = s.row.icon === 'sketch', b = this.$<HTMLElement>('bar'); b.dataset.kind = drawing ? 'sketch' : 'studio'; b.innerHTML = bar(drawing ? 'sketch' : 'studio', s.use[drawing ? 1 : 0]);
    this.text('no', this.say('step', { n: n + 1, all: STAGES.length })); this.status((this.t.steps as unknown as string[])[n]!); this.$<HTMLButtonElement>('back').disabled = n === 0; this.$<HTMLButtonElement>('next').disabled = n === LAST;
  }
}
customElements.define('bracket-steps', BracketSteps);

const path = (q: readonly (readonly [number, number])[]) => `M${q.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L')}Z`;
class PrintLayers extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const n = Number(this.value('n')), full = n <= 4 || n > 16, at = n % 2 ? 45 : -45, gap = full ? 0.9 : 5, shape = [plate(52, 24, 5), ...M4, WINDOW].map(path).join(''), wall = (inset: number) => [plate(52 - inset * 2, 24 - inset * 2, 5 - inset), ...[-16, -8].map((x) => ring(2.25 + inset, x, 0)), plate(18 + inset * 2, 9 + inset * 2, 0, 10, 0)].map(path).join('');
    this.text('n', this.say('of', { n, all: 20 })); let lines = ''; for (let x = -60; x <= 60; x += gap) lines += `M${x} -60V60`;
    this.$('scene').innerHTML = `<clipPath id="layer"><path clip-rule="evenodd" d="${wall(1)}"/></clipPath><path class="print__base" fill-rule="evenodd" d="${shape}"/><g clip-path="url(#layer)"><path class="print__fill" transform="rotate(${at})" d="${lines}"/></g>${[0.25, 0.7].map((i) => `<path class="print__wall" d="${wall(i)}"/>`).join('')}`;
    this.status(this.t[n === 1 ? 'first' : n <= 4 ? 'floor' : n <= 16 ? 'middle' : 'roof']!);
  }
}
customElements.define('print-layers', PrintLayers);

class WrongPrints extends Toy {
  now = 0; solved = new Set<number>();
  setup() {
    this.addEventListener('click', (e) => {
      const p = (e.target as Element).closest<HTMLElement>('[data-print]'), c = (e.target as Element).closest<HTMLElement>('[data-cause]');
      if (p) { this.now = Number(p.dataset.print); this.querySelectorAll('[data-print]').forEach((b) => b.setAttribute('aria-pressed', String(b === p))); this.querySelectorAll('[data-cause]').forEach((b) => b.setAttribute('aria-pressed', 'false')); this.status(this.solved.has(this.now) ? this.answer(this.now) : this.t.ask!, this.solved.has(this.now) ? 'good' : 'plain'); }
      if (c) { const i = Number(c.dataset.cause), ok = i === this.now; this.querySelectorAll('[data-cause]').forEach((b) => b.setAttribute('aria-pressed', String(b === c))); if (ok) { this.solved.add(i); this.querySelector(`[data-print="${i}"]`)!.toggleAttribute('data-done', true); } this.status(ok ? this.answer(i) + (this.solved.size === 3 ? ` ${this.t.all}` : '') : this.t.no!, ok ? 'good' : 'bad'); }
    });
  }
  answer(i: number) { return (this.t.cause as unknown as [string, string][])[i]![1]; }
}
customElements.define('wrong-prints', WrongPrints);
