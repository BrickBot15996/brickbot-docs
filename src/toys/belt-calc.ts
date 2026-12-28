import { beltLength, inMesh, pitchDiameter, shaftDistance } from '../lib/belt';
import { Toy } from '../lib/toy';

class BeltCalc extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const [pitch, a, b, want] = ['pitch', 'a', 'b', 'want'].map((n) => Number(this.value(n))) as [number, number, number, number], mm = (n: number, d = 0) => this.say('mm', { n: this.num(n, d) });
    this.text('aOut', String(a)); this.text('bOut', String(b)); this.text('wantOut', mm(want));
    const rows = this.$<HTMLElement>('rows'); if (want <= (pitchDiameter(a, pitch) + pitchDiameter(b, pitch)) / 2 + 1) { rows.replaceChildren(); return this.status(this.t.bad!, 'bad'); }
    const exact = beltLength(a, b, pitch, want) / pitch, options = [-1, 0, 1, 2].map((k) => Math.floor(exact) + k).map((n) => ({ n, dist: shaftDistance(a, b, pitch, n) })).filter((o): o is { n: number; dist: number } => o.dist !== undefined && o.dist > (pitchDiameter(a, pitch) + pitchDiameter(b, pitch)) / 2 + 1);
    const best = options.reduce((x, y) => (Math.abs(y.dist - want) < Math.abs(x.dist - want) ? y : x));
    rows.replaceChildren(...options.map((o) => { const tr = document.createElement('tr'), d = o.dist - want; tr.toggleAttribute('data-best', o === best); for (const text of [this.say('t', { n: o.n }), mm(o.n * pitch), mm(o.dist, 2), `${d >= 0 ? '+' : '−'}${mm(Math.abs(d), 2)}`]) tr.insertCell().textContent = text; return tr; }));
    const grip = inMesh(a, b, pitch, best.dist); this.status(this.say('grip', { n: grip }) + (grip < 6 ? ` ${this.t.few}` : ''), grip < 6 ? 'bad' : 'plain');
  }
}
customElements.define('belt-calc', BeltCalc);
