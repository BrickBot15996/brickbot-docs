import { Toy, clamp, holdPage } from '../lib/toy';
import { lying, plate, ring, type Slab } from '../lib/turntable';
import { spot } from '../lib/spin';
import { row, type Row } from '../lib/cad';

const FLAT = lying(45, 35), UP = -FLAT.at(0, 0, 1)[1]; // how far one millimetre of height goes up the drawing
class PullSketch extends Toy {
  get op() { return this.value('op') as 'add' | 'cut'; }
  setup() {
    const scene = this.$('scene'); scene.innerHTML = '<g data-ref="part"></g><g class="grab" data-ref="arrow"><circle r="13" class="hit"/><path class="pull"/></g>';
    const g = this.$('arrow'); let on = false, from = 0, was = 0; holdPage(g); const input = () => this.querySelector<HTMLInputElement>(`[data-name="${this.op}"]`)!;
    g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); from = spot(e as PointerEvent, g).y; was = Number(input().value); e.preventDefault(); });
    g.addEventListener('pointermove', (e) => { if (!on) return; const d = (from - spot(e as PointerEvent, g).y) / UP; input().value = String(clamp(was + (this.op === 'add' ? d : -d), 0, 24)); this.draw(); });
    for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; }); this.onChange(() => this.draw()); this.draw();
  }
  draw() {
    const add = Number(this.value('add')), cut = Math.min(add, Number(this.value('cut'))), color = '#93b4cc', outline = plate(92, 58, 8), holes = [[-36, -19], [36, -19], [36, 19], [-36, 19]].map(([x, y]) => ring(4, x, y)), pocket = plate(44, 28, 6), op = this.op;
    const slabs: Slab[] = add === 0 ? [{ outline, holes, z0: 0, z1: 0.01, color: '#6d6d6d' }] : cut === 0 ? [{ outline, holes, z0: 0, z1: add, color }] : [...(cut < add ? [{ outline, holes, z0: 0, z1: add - cut, color }] : []), { outline, holes: [...holes, pocket], z0: add - cut, z1: add, color }];
    const area = (q: ReturnType<typeof plate>, z: number) => `<path class="cad__pick" d="M${q.map(([x, y]) => FLAT.at(x, y, z).map((n) => n.toFixed(2)).join(' ')).join('L')}Z"/>`;
    this.$('part').innerHTML = FLAT.draw(slabs) + (op === 'cut' ? area(pocket, add) : add === 0 ? area(outline, 0) : ''); this.toggleAttribute('data-flat', add === 0);
    const y = -UP * (op === 'add' ? add : add - cut), way = op === 'add' ? -1 : 1, tip = y + way * 24; this.$('arrow').querySelector('.pull')!.setAttribute('d', `M0 ${y + way * 4}V${tip}M-5 ${tip - way * 7}L0 ${tip}L5 ${tip - way * 7}`); this.$('arrow').querySelector('circle')!.setAttribute('transform', `translate(0 ${tip})`);
    this.querySelectorAll<HTMLElement>('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== op; }); this.text('title', op === 'add' ? 'Extrude 1' : 'Extrude 2');
    this.$('rows').innerHTML = ([{ icon: 'origin', name: 'Default geometry' }, { icon: 'sketch', name: 'Sketch 1', state: 'off' }, { icon: 'extrude', name: 'Extrude 1', state: op === 'add' ? 'on' : undefined }, ...(op === 'cut' || cut ? [{ icon: 'sketch', name: 'Sketch 2', state: 'off' }, { icon: 'extrude', name: 'Extrude 2', state: op === 'cut' ? 'on' : undefined }] : [])] as Row[]).map(row).join(''); this.text('count', `(${op === 'cut' || cut ? 8 : 6})`);
    this.text('add', this.say('mm', { n: add })); this.text('cut', this.say('mm', { n: cut })); this.status(this.t[add === 0 ? (op === 'cut' ? 'nothing' : 'start') : cut === 0 ? (op === 'cut' ? 'ready' : 'solid') : cut < add ? 'pocket' : 'hole']!, add === 0 && op === 'cut' ? 'bad' : 'plain');
  }
}
customElements.define('pull-sketch', PullSketch);

class SharpRound extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    // the notch factor falls roughly with the square root of the radius; only used for the colour
    const r = Number(this.value('r')), k = 1 / (1 + Math.sqrt(r / 1.5)), size = 12 + 34 * k, level = k > 0.55 ? 'crack' : k > 0.28 ? 'better' : 'good';
    this.text('r', this.say('mm', { n: r })); this.toggleAttribute('data-bad', level === 'crack');
    this.$('scene').innerHTML = `<g transform="matrix(1 0 0 -1 0 110)"><path class="sk-wall" d="M-14 -6V116M-14 6l-6 6M-14 26l-6 6M-14 46l-6 6M-14 66l-6 6M-14 86l-6 6M-14 106l-6 6"/><clipPath id="brk"><path d="M-14 0H160V24H${10 + r}Q10 24 10 ${24 + r}V110H-14Z"/></clipPath><path class="sk-plate" d="M-14 0H160V24H${10 + r}Q10 24 10 ${24 + r}V110H-14Z"/><g clip-path="url(#brk)"><circle cx="${10 + r * 0.29}" cy="${24 + r * 0.29}" r="${size.toFixed(1)}" fill="url(#stress)" opacity="${(0.35 + 0.65 * Math.min(1, k * 1.4)).toFixed(2)}"/></g>${level === 'crack' ? '<path class="crack" d="M10 24l-5 -5l-1 -5l-6 -4"/>' : ''}</g><path class="pull" d="M146 64V80M140 74l6 6l6 -6"/><text class="sk-text" x="134" y="76" style="text-anchor:end">${this.t.load}</text>`;
    this.status(this.t[level]!, level === 'crack' ? 'bad' : level === 'good' ? 'good' : 'plain');
  }
}
customElements.define('sharp-round', SharpRound);

class HolePattern extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const n = Number(this.value('n')), d = Number(this.value('d')), all = Array.from({ length: n }, (_, i) => 8 + i * d), on = all.filter((x) => x <= 164), fits = on.filter((x) => (x - 8) % 8 === 0).length;
    this.text('n', String(n)); this.text('d', this.say('mm', { n: d }));
    this.$('scene').innerHTML = `<rect class="sk-plate" x="0" y="-26" width="168" height="16" rx="2"/>${Array.from({ length: 20 }, (_, i) => `<circle class="sk-hole" cx="${8 + i * 8}" cy="-18" r="2"/>`).join('')}<rect class="sk-plate is-ours" x="0" y="0" width="168" height="16" rx="2"/>${on.map((x) => { const ok = (x - 8) % 8 === 0; return `${ok ? `<path class="sk-link" d="M${x} -18V8"/>` : ''}<circle class="sk-hole ${ok ? 'is-ok' : 'is-bad'}" cx="${x}" cy="8" r="2"/>`; }).join('')}<text class="sk-text" x="0" y="26" style="text-anchor:start">${this.t.ours}</text>`;
    this.status(n === 1 ? this.t.one! : all.length > on.length ? this.t.off! : fits === on.length ? this.say('all', { n: on.length }) : this.say('some', { n: fits, all: on.length }), n > 1 && fits === on.length && all.length === on.length ? 'good' : 'plain');
  }
}
customElements.define('hole-pattern', HolePattern);
