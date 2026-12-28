import { Toy } from '../lib/toy';
import { draw, plate, ring, type Slab } from '../lib/turntable';
import { spin } from '../lib/spin';

const M4 = [-16, -8].map((x) => ring(2.1, x, 0)), SLOT = plate(18, 9, 1.5, 10, 0), RIM = plate(26, 17, 3, 10, 0); // holes 8 mm apart, and a window for the sensor
class BracketSteps extends Toy {
  view = { yaw: 28, pitch: 36 }; now = 0;
  setup() { spin(this.querySelector('svg')!, this.view, () => this.draw()); this.$('next').addEventListener('click', () => { this.now = Math.min(5, this.now + 1); this.draw(); }); this.$('back').addEventListener('click', () => { this.now = Math.max(0, this.now - 1); this.draw(); }); this.draw(); }
  draw() {
    const n = this.now, color = '#f4f1e8', holes = [...(n >= 2 ? M4 : []), ...(n >= 3 ? [SLOT] : [])], outline = plate(52, 24, n >= 5 ? 5 : 0);
    const slabs: Slab[] = [{ outline, holes, z0: 0, z1: n ? 4 : 0.02, color: n ? color : '#ffec17' }, ...(n >= 4 ? [{ outline: RIM, holes: [SLOT], z0: 4, z1: 7, color }] : [])];
    this.$('scene').innerHTML = draw(slabs, this.view.yaw, this.view.pitch); this.text('no', this.say('step', { n: n + 1, all: 6 })); this.status((this.t.steps as unknown as string[])[n]!); this.$<HTMLButtonElement>('back').disabled = n === 0; this.$<HTMLButtonElement>('next').disabled = n === 5;
  }
}
customElements.define('bracket-steps', BracketSteps);

const path = (q: readonly (readonly [number, number])[]) => `M${q.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L')}Z`;
class PrintLayers extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const n = Number(this.value('n')), full = n <= 4 || n > 16, at = n % 2 ? 45 : -45, gap = full ? 0.9 : 5, shape = [plate(52, 24, 5), ...M4, SLOT].map(path).join(''), wall = (inset: number) => [plate(52 - inset * 2, 24 - inset * 2, 5 - inset), ...[-16, -8].map((x) => ring(2.1 + inset, x, 0)), plate(18 + inset * 2, 9 + inset * 2, 1.5 + inset, 10, 0)].map(path).join('');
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
