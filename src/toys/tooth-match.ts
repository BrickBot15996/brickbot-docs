import { gear, meshAngle } from '../lib/geom';
import { Toy, still, turn } from '../lib/toy';

const PX = 7.4, Z = [24, 36] as const; // px per mm

class ToothMatch extends Toy {
  a = 0; ok = true; x: [number, number] = [0, 0];

  setup() { this.onChange(() => this.arrange()); this.arrange(); }
  arrange() {
    const mod = [Number(this.value('a')), Number(this.value('b'))], d = mod.map((m, i) => m * Z[i]);
    const between = (d[0] + d[1]) / 2, mid = 330, left = mid - ((d[0] + d[1]) * PX) / 2;
    this.ok = Math.abs(mod[0] / mod[1] - 1) < 0.02;
    this.x = [left + (d[0] * PX) / 2, left + d[0] * PX + (d[1] * PX) / 2];
    this.$$('gear').forEach((g, i) => { g.querySelector('path')!.setAttribute('d', gear(Z[i], mod[i] * PX, 14)); });
    this.$$('pitch').forEach((c, i) => { c.setAttribute('r', String((d[i] * PX) / 2)); c.setAttribute('cx', String(this.x[i])); });
    this.$('clash').setAttribute('cx', String(left + d[0] * PX));
    const y = 196 + (Math.max(...d) * PX) / 2 + 26;
    this.$('dim').setAttribute('d', `M${this.x[0]} ${y}H${this.x[1]}M${this.x[0]} ${y - 8}v16M${this.x[1]} ${y - 8}v16`);
    this.$('dimText').setAttribute('y', String(y + 32));
    this.$('dimText').setAttribute('x', String((this.x[0] + this.x[1]) / 2));
    this.text('dimText', `${this.num(between)} mm`);
    this.text('sumA', `${Z[0]} × ${this.num(mod[0], 2)} = ${this.num(d[0])} mm`);
    this.text('sumB', `${Z[1]} × ${this.num(mod[1], 2)} = ${this.num(d[1])} mm`);
    this.text('sumC', `(${this.num(d[0])} + ${this.num(d[1])}) ÷ 2 = ${this.num(between)} mm`);
    this.toggleAttribute('data-clash', !this.ok);
    this.status(this.say(!this.ok ? 'clash' : mod[0] === mod[1] ? 'same' : 'close'), this.ok ? 'good' : 'bad');
    this.a = 0; this.draw(); this.wake();
  }
  draw(jam = 0) {
    turn(this.$$('gear')[0], this.x[0], 196, this.a + jam);
    turn(this.$$('gear')[1], this.x[1], 196, meshAngle(this.a, Z[0], Z[1], 0) - jam * 0.3);
  }
  tick(dt: number, now: number) {
    if (still.matches) return false;
    if (this.ok) { this.a += dt * 0.45; this.draw(); }
    else { const t = now % 1.4; this.draw(t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 0.05 : 0); } // tries, hits a tooth, falls back
    return true;
  }
}
customElements.define('tooth-match', ToothMatch);
