import { TAU, beltTeeth, chainLinks, gear, loop, pitchRadius, pulley, sprocket, wheelAngles, type Loop } from '../lib/geom';
import { Toy, holdPage, still, turn } from '../lib/toy';

const PX = 2, X = 78, Y = 104; // px per mm; the first shaft
const BELT = { z: 25, pitch: 5, step: 25 }, CHAIN = { z: 16, pitch: 8 };

class FarApart extends Toy {
  moved = 0; d = 40; l?: Loop; count = 0; reach = true;
  get kind() { return this.value('kind') as 'gears' | 'chain' | 'belt'; }

  setup() {
    this.onChange(() => this.arrange());
    const svg = this.$<SVGSVGElement>('scene'), grip = this.$('grip'), slider = this.$<HTMLInputElement>('distIn');
    let id = -1;
    holdPage(grip, true);
    grip.addEventListener('pointerdown', (e) => { id = e.pointerId; grip.setPointerCapture(id); e.preventDefault(); });
    grip.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
      slider.value = String(Math.round((p.x - X) / PX));
      this.arrange();
    });
    for (const end of ['pointerup', 'pointercancel'] as const) grip.addEventListener(end, () => { id = -1; });
    this.arrange();
  }
  arrange() {
    const want = Number(this.value('dist')), kind = this.kind, wheels = this.$$('wheel').map((g) => g.querySelector('path')!);
    this.dataset.kind = kind;
    if (kind === 'gears') {
      this.d = want; this.reach = want <= 41; this.l = undefined;
      wheels.forEach((w) => w.setAttribute('d', gear(20, 4, 9)));
      if (this.reach) this.d = 40;
      const gap = this.d - 40, extra = Math.max(1, Math.round(this.d / 40) - 1);
      const ghosts = this.reach ? 0 : extra;
      this.$('ghosts').setAttribute('d', Array.from({ length: ghosts }, (_, i) => { const r = (this.d * PX) / (ghosts + 1) / 2 - 3, x = X + ((i + 1) * this.d * PX) / (ghosts + 1); return `M${x - r} ${Y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }).join(''));
      this.status(this.reach ? this.say('gearsOk') : this.say(extra === 1 ? 'gearsGap1' : 'gearsGap', { mm: gap, n: extra }), this.reach ? 'good' : 'bad');
    } else {
      // Belts come in fixed lengths and chain in pairs of links, so the shaft can only sit at certain distances.
      const { z, pitch } = kind === 'belt' ? BELT : CHAIN, wrap = z * pitch, step = kind === 'belt' ? BELT.step : 2 * CHAIN.pitch;
      const total = Math.max(Math.ceil((wrap + 96) / step), Math.round((wrap + 2 * want) / step)) * step;
      this.d = (total - wrap) / 2; this.count = total / pitch; this.reach = true;
      const r = pitchRadius(z, pitch) * PX;
      this.l = loop(X, Y, r, X + this.d * PX, Y, r);
      wheels.forEach((w) => w.setAttribute('d', kind === 'belt' ? pulley(z, pitch * PX, 9) : sprocket(z, pitch * PX, 9)));
      this.$('band').setAttribute('d', this.l.d);
      this.$('ghosts').setAttribute('d', '');
      this.status(this.say(kind === 'belt' ? 'belt' : 'chain', { mm: total, n: this.count, d: this.num(this.d, kind === 'belt' ? 1 : 0) }), 'good');
    }
    this.text('distOut', `${this.num(this.d, this.d % 1 ? 1 : 0)} mm`);
    this.$('grip').setAttribute('transform', `translate(${X + this.d * PX} ${Y})`);
    this.draw(); this.wake();
  }
  draw() {
    const [one, two] = this.$$('wheel'), x2 = X + this.d * PX;
    if (this.l) {
      const z = this.kind === 'belt' ? BELT.z : CHAIN.z, [a, b] = wheelAngles(this.l, this.count, z, z, this.moved);
      turn(one, X, Y, a); turn(two, x2, Y, b);
      if (this.kind === 'belt') this.$('teeth').setAttribute('d', beltTeeth(this.l, this.count, this.moved, 4.4));
      else { const c = chainLinks(this.l, this.count, this.moved); for (const k of ['outer', 'inner', 'pins'] as const) this.$(k).setAttribute('d', c[k]); }
    } else {
      const a = (this.moved * TAU) / 20;
      turn(one, X, Y, a); turn(two, x2, Y, this.reach ? Math.PI - Math.PI / 20 - a : 0);
    }
  }
  tick(dt: number) { if (still.matches) return false; this.moved = (this.moved + dt * 4) % 7200; this.draw(); return true; }
}
customElements.define('far-apart', FarApart);
