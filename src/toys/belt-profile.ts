import { poly } from '../lib/geom';
import { Toy, still } from '../lib/toy';

const PX = 25, W = 640, TOP = 92; // px per mm; TOP is where the belt's teeth start
/** pitch, tooth height, half width of a tooth at its base (mm), and how square its sides are (2 = a half circle). Simplified for drawing. */
const PROFILES = { gt2: [2, 0.75, 0.62, 2.7], gt3: [3, 1.14, 0.95, 2.7], htd3: [3, 1.22, 0.9, 2], htd5: [5, 2.06, 1.5, 2] } as Record<string, [number, number, number, number]>;

/** The wavy edge of one belt or pulley, left to right. `gap` makes the pulley's grooves slightly bigger than the teeth. */
function edge([pitch, height, half, square]: [number, number, number, number], gap: number) {
  const pts: [number, number][] = [], w = half + gap, h = height + gap;
  for (let i = -8; i <= 8; i++) for (let k = -12; k <= 12; k++) {
    const x = Math.sin((k / 24) * Math.PI) * w; // closer together at the steep sides
    pts.push([W / 2 + (i * pitch + x) * PX, TOP + h * (1 - Math.abs(x / w) ** square) ** (1 / square) * PX]);
  }
  return pts;
}
class BeltProfile extends Toy {
  drop = 0; rest = 0;

  setup() { this.onChange(() => this.arrange()); this.arrange(); }
  arrange() {
    const belt = PROFILES[this.value('belt')], wheel = PROFILES[this.value('pulley')], [pitch, height] = belt;
    this.$('belt').setAttribute('d', poly([[-400, TOP - 34], ...edge(belt, 0), [W + 400, TOP - 34]]));
    this.$('cords').setAttribute('d', `M-400 ${TOP - 12}H${W + 400}`);
    this.$('pulley').setAttribute('d', poly([[-400, 300], ...edge(wheel, 0.09), [W + 400, 300]]));
    const x = W / 2, x2 = x + pitch * PX;
    this.$('dim').setAttribute('d', `M${x} ${TOP - 52}H${x2}M${x} ${TOP - 60}v16M${x2} ${TOP - 60}v16`);
    this.$('dimText').setAttribute('x', String((x + x2) / 2));
    this.text('dimText', `${pitch} mm`);
    const same = belt === wheel, samePitch = belt[0] === wheel[0];
    this.rest = same ? 0 : samePitch ? -7 : -height * PX * 0.8;
    this.toggleAttribute('data-clash', !same);
    this.status(this.say(same ? 'fits' : samePitch ? 'shape' : 'pitch', { a: belt[0], b: wheel[0] }), same ? 'good' : 'bad');
    this.drop = still.matches ? this.rest : Math.min(this.drop, -70); this.draw(); this.wake();
  }
  draw() { this.$('beltGroup').setAttribute('transform', `translate(0 ${this.drop.toFixed(1)})`); }
  tick(dt: number) {
    this.drop += (this.rest - this.drop) * (1 - Math.exp(-dt * 11));
    if (Math.abs(this.rest - this.drop) < 0.2) this.drop = this.rest;
    this.draw();
    return this.drop !== this.rest;
  }
}
customElements.define('belt-profile', BeltProfile);

class BeltName extends Toy {
  setup() { this.onChange(() => this.show()); this.show(); }
  show() { const part = this.value('part'); this.dataset.part = part; this.status(this.say(part)); }
}
customElements.define('belt-name', BeltName);
