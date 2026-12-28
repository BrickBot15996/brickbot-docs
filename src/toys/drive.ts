import { meshAngle } from '../lib/geom';
import { Stage, part, type PartName } from '../lib/parts';
import { Toy, dragTurn, still } from '../lib/toy';

/** The gears in the header. They turn as you scroll, or when dragged. Still otherwise. */
const GEARS: PartName[] = ['gear48', 'gear90', 'gear40', 'gear20'], TEETH = GEARS.map((g) => part(g).teeth!), DIR = [-0.62, 0.5, -0.75];
class HeroDrive extends Toy {
  a = 0; want = 0; stage!: Stage; spots: [number, number][] = [[24, 82]];

  setup() {
    DIR.forEach((dir, i) => { const d = (TEETH[i] + TEETH[i + 1]) * 0.4, [x, y] = this.spots[i]; this.spots.push([x + d * Math.cos(dir), y + d * Math.sin(dir)]); });
    this.stage = new Stage(this.$<HTMLCanvasElement>('parts'), () => this.draw());
    this.stage.view(0, 0, 150, 106);
    this.$$('gear').forEach((g, i) => {
      const [x, y] = this.spots[i], k = ((i % 2 ? -1 : 1) * TEETH[0]) / TEETH[i];
      g.setAttribute('cx', String(x)); g.setAttribute('cy', String(y)); g.setAttribute('r', String(TEETH[i] * 0.4 + 1));
      dragTurn(g, () => this.spots[i], (d) => { this.want = this.a += d / k; this.draw(); }, (v) => { if (!still.matches) { this.want = this.a + (v / k) * 0.5; this.wake(); } });
    });
    if (!still.matches) {
      let y = scrollY;
      addEventListener('scroll', () => { this.want += (scrollY - y) * 0.006; y = scrollY; this.wake(); }, { passive: true });
      this.want = 1.2;
    }
  }
  near() { this.stage.load(GEARS); }
  draw() {
    this.stage.clear();
    let a = this.a;
    GEARS.forEach((g, i) => { if (i) a = meshAngle(a, TEETH[i - 1], TEETH[i], DIR[i - 1]); this.stage.turn(g, ...this.spots[i], a); });
  }
  tick(dt: number) {
    const gap = this.want - this.a;
    if (Math.abs(gap) < 0.002) return false;
    this.a += gap * (1 - Math.exp(-dt * 6)); this.draw();
    return true;
  }
}
customElements.define('hero-drive', HeroDrive);
