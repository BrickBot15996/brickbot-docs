import { meshAngle } from '../lib/geom';
import { Stage, part, type PartName } from '../lib/parts';
import { Toy, dragTurn, still } from '../lib/toy';

const GEARS: PartName[] = ['gear90', 'gear40', 'gear48', 'gear20'], TEETH = GEARS.map((g) => part(g).teeth!), M = 0.8, TILT = [0.5, -0.5, 0.6]; // in mm
const arc = (r: number, from: number, to: number) => `M${r * Math.cos(from)} ${r * Math.sin(from)}A${r} ${r} 0 0 ${to > from ? 1 : 0} ${r * Math.cos(to)} ${r * Math.sin(to)}`;

class GearTrain extends Toy {
  a = 0; speed = 0; held = false; count = 2; stage!: Stage;
  spots: [number, number][] = [];

  setup() {
    this.stage = new Stage(this.$<HTMLCanvasElement>('parts'), () => this.draw());
    // zigzag, so the row stays compact
    let x = 0, y = 0;
    this.spots = TEETH.map((z, i) => {
      if (i) { const d = ((TEETH[i - 1] + z) * M) / 2; x += d * Math.cos(TILT[i - 1]); y += d * Math.sin(TILT[i - 1]); }
      return [x, y];
    });
    this.$$('gear').forEach((g, i) => {
      const [cx, cy] = this.spots[i], r = (TEETH[i] * M) / 2 + 4.5, sign = i % 2 ? -1 : 1, mid = i % 2 ? Math.PI / 2 : -Math.PI / 2, half = i === 3 ? 1.1 : 0.62;
      g.setAttribute('transform', `translate(${cx} ${cy})`);
      g.querySelector('.hit')!.setAttribute('r', String(r - 2));
      const end = mid + sign * half, tip = [r * Math.cos(end), r * Math.sin(end)], back = end - sign * (4 / r);
      const barb = (k: number) => `L${(r + k) * Math.cos(back)} ${(r + k) * Math.sin(back)}`;
      g.querySelector('.arrow')!.setAttribute('d', `${arc(r, mid - sign * half, end)}M${tip}${barb(3)}M${tip}${barb(-3)}`);
      dragTurn(g, () => this.spots[i], (d) => { this.held = true; this.speed = 0; this.a += (d * sign * TEETH[i]) / TEETH[0]; this.draw(); }, (v) => {
        this.held = false; this.speed = still.matches ? 0 : (v * sign * TEETH[i]) / TEETH[0]; this.wake();
      });
    });
    this.$<SVGSVGElement>('scene').addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      if (still.matches) { this.a += dir * 0.2; this.draw(); } else { this.speed = dir * 2; this.wake(); }
    });
    this.onChange(() => this.arrange());
    this.arrange();
    if (!still.matches) this.speed = 1.6; // one lazy turn as it comes into view, to show that it moves
  }
  near() { this.stage.load(GEARS); }
  arrange() {
    this.count = Number(this.value('count'));
    this.$$('gear').forEach((g, i) => g.toggleAttribute('hidden', i >= this.count));
    const box = this.spots.slice(0, this.count).map(([x, y], i) => [x, y, (TEETH[i] * M) / 2 + 8] as const);
    const x0 = Math.min(...box.map(([x, , r]) => x - r)), x1 = Math.max(...box.map(([x, , r]) => x + r));
    const y0 = Math.min(...box.map(([, y, r]) => y - r)), y1 = Math.max(...box.map(([, y, r]) => y + r));
    this.$('scene').setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    this.stage.view(x0, y0, x1 - x0, y1 - y0);
    this.status(this.say(this.count % 2 ? 'same' : 'opposite', { n: this.count }));
    this.draw();
  }
  draw() {
    this.stage.clear();
    let a = this.a;
    GEARS.slice(0, this.count).forEach((g, i) => {
      if (i) a = meshAngle(a, TEETH[i - 1], TEETH[i], TILT[i - 1]);
      this.dataset[`a${i}`] = String(a);
      this.stage.turn(g, ...this.spots[i], a);
    });
  }
  tick(dt: number) {
    if (this.held) return true;
    this.a += this.speed * dt;
    this.speed *= Math.exp(-dt * 0.9);
    this.draw();
    return Math.abs(this.speed) > 0.02;
  }
}
customElements.define('gear-train', GearTrain);
