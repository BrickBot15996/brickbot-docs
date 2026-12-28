import { cubic, type Pt } from '../lib/bezier';
import { Toy, clamp, holdPage, still } from '../lib/toy';

/** The team's robot from above, following a curve like the ones Pedro Pathing drives. Field units: inches, y up. */
const SIZE = 144, ROBOT = 9;
class PathDrive extends Toy {
  pts: [Pt, Pt, Pt, Pt] = [{ x: 20, y: 24 }, { x: 88, y: 10 }, { x: 34, y: 128 }, { x: 116, y: 114 }];
  s = 0;
  setup() {
    const svg = this.$<SVGSVGElement>('field');
    this.$$('point').forEach((g, i) => {
      let id = -1;
      const put = (x: number, y: number) => { this.pts[i] = { x: clamp(x, ROBOT, SIZE - ROBOT), y: clamp(y, ROBOT, SIZE - ROBOT) }; this.draw(); };
      holdPage(g);
      g.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; g.setPointerCapture(id); g.focus({ preventScroll: true }); e.preventDefault(); });
      g.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()); put(p.x, SIZE - p.y); });
      for (const end of ['pointerup', 'pointercancel'] as const) g.addEventListener(end, (e) => { if (e.pointerId === id) { id = -1; this.start(); } });
      g.addEventListener('keydown', (e) => { const [dx, dy] = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key] ?? [0, 0]; if (!dx && !dy) return; e.preventDefault(); put(this.pts[i]!.x + dx!, this.pts[i]!.y + dy!); });
    });
    this.$<HTMLButtonElement>('go').addEventListener('click', () => this.start());
    if (still.matches) this.s = 0.62;
    this.draw();
  }
  start() { this.s = still.matches ? 1 : 0; this.draw(); this.wake(); }
  draw() {
    const [a, b, c, d] = this.pts, p = cubic(this.pts, this.s), y = (v: number) => (SIZE - v).toFixed(2), at = (q: Pt) => `${q.x.toFixed(2)} ${y(q.y)}`, deg = (p.angle * 180) / Math.PI;
    const line = `M${at(a)}C${at(b)} ${at(c)} ${at(d)}`; for (const el of this.$$('path')) el.setAttribute('d', line);
    this.$('trail').setAttribute('stroke-dasharray', `${this.s} 2`);
    this.$('robot').setAttribute('transform', `translate(${at(p)}) rotate(${(-deg - 90).toFixed(2)})`);
    this.$('arms').setAttribute('d', `M${at(a)}L${at(b)}M${at(c)}L${at(d)}`); this.$$('point').forEach((g, i) => g.setAttribute('transform', `translate(${at(this.pts[i]!)})`));
    this.pts.forEach((q, i) => this.text(`p${i}`, `${Math.round(q.x)}, ${Math.round(q.y)}`));
    this.text('x', p.x.toFixed(1)); this.text('y', p.y.toFixed(1)); this.text('h', `${Math.round((deg + 360) % 360)}°`);
  }
  tick(dt: number) {
    if (still.matches) return false;
    // slower at both ends, like a real robot
    this.s = clamp(this.s + dt * (0.08 + 0.95 * Math.sqrt(Math.max(0, this.s * (1 - this.s)))), 0, 1);
    this.draw();
    return this.s < 1;
  }
}
customElements.define('path-drive', PathDrive);
