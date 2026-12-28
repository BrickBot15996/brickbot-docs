import { TAU, beltTeeth, loop, pitchRadius, pulley, wheelAngles } from '../lib/geom';
import { Toy, clamp, still, turn } from '../lib/toy';

const Z = 18, PITCH = 20, R = pitchRadius(Z, PITCH), X1 = 92, Y = 120, COUNT = 52, X2 = X1 + ((COUNT - Z) * PITCH) / 2;

class BeltTension extends Toy {
  moved = 0; skipped = 0; shown = 0; jolt = 9;
  get tension() { return Number(this.value('tension')); }
  get zone() { return this.tension < 36 ? 'loose' : this.tension > 64 ? 'tight' : 'right'; }

  setup() {
    this.$$('wheel').forEach((g) => g.querySelector('path')!.setAttribute('d', pulley(Z, PITCH, 11)));
    this.onChange(() => this.describe());
    this.$('hit').addEventListener('click', () => {
      if (this.zone === 'loose') this.skipped += this.tension < 18 ? 3 : 1;
      if (still.matches) this.shown = this.skipped; else this.jolt = 0;
      this.describe(true); this.wake();
    });
    this.$('fix').addEventListener('click', () => { this.skipped = 0; if (still.matches) this.shown = 0; this.describe(); this.wake(); });
    this.describe();
  }
  describe(hit = false) {
    const z = this.zone, t = this.tension;
    this.dataset.zone = z;
    this.$('fix').toggleAttribute('hidden', !this.skipped);
    if (this.skipped) this.status(this.say(this.skipped === 1 ? 'skipped1' : 'skipped', { n: this.skipped, deg: Math.round((this.skipped * 360) / Z) % 360 }), 'bad');
    else if (hit) this.status(this.say(z === 'tight' ? 'heldTight' : 'held'), z === 'right' ? 'good' : 'plain');
    else this.status(this.say(z), z === 'right' ? 'good' : 'bad');
    const waste = t > 64 ? 8 + ((t - 64) / 36) * 47 : 4 + t * 0.06;
    this.$<HTMLElement>('waste').style.setProperty('--v', `${waste}%`);
    this.text('wasteOut', this.say(waste > 30 ? 'lots' : waste > 9 ? 'some' : 'little'));
    this.draw();
  }
  draw() {
    const t = this.tension, slack = Math.max(0, 36 - t) / 36, buzz = this.jolt < 0.6 ? Math.sin(this.jolt * 55) * (1 - this.jolt / 0.6) : 0;
    const l = loop(X1, Y, R, X2, Y, R, slack * 24 + buzz * (2 + slack * 12)), level = loop(X1, Y, R, X2, Y, R);
    const [a, b] = wheelAngles(level, COUNT, Z, Z, this.moved), [one, two] = this.$$('wheel');
    turn(one, X1, Y, a); turn(two, X2, Y, b - (this.shown * TAU) / Z + buzz * 0.05);
    this.$('band').setAttribute('d', l.d);
    this.$('teeth').setAttribute('d', beltTeeth(l, COUNT, this.moved, 8.5));
    // the painted lines start out parallel, whatever tooth the belt happens to start on
    turn(this.$$('line')[1], 0, 0, level.start1 - level.start2 + ((level.s2 * COUNT) / level.length) * (TAU / Z));
  }
  tick(dt: number) {
    const t = this.tension, drag = clamp((t - 64) / 36, 0, 1);
    if (!still.matches) this.moved += dt * 5 * (1 - drag * 0.75);
    this.shown += clamp(this.skipped - this.shown, -dt * 14, dt * 14);
    this.jolt += dt;
    this.draw();
    return !still.matches || Math.abs(this.skipped - this.shown) > 0.001;
  }
}
customElements.define('belt-tension', BeltTension);
