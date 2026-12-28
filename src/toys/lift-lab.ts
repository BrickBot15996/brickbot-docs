import { meshAngle } from '../lib/geom';
import { LIFT_CM, SPOOL_CM, lift } from '../lib/motor';
import { Stage, part } from '../lib/parts';
import { Toy, clamp, still, turn } from '../lib/toy';

// motor teeth, output teeth: goBILDA gears that exist
const PAIRS: [48 | 20, 48 | 20 | 90][] = [[48, 20], [48, 48], [48, 90], [20, 48], [20, 90]];
const S = 3, M = 0.8 * S, SPOOL_AT = [250, 292] as const, SPOOL_R = 10 * SPOOL_CM * S; // S: viewBox units per mm
const TILT = Math.cos((14 * Math.PI) / 180); // the bricks are seen from slightly above
const FLOOR = 408, RISE = 190, BRICK = { 3: 'brick3', 9: 'brick9', 15: 'brick15' } as const;

class LiftLab extends Toy {
  stage!: Stage; h = 0; state: 'idle' | 'up' | 'stall' | 'top' = 'idle'; clock = 0; tries: { kg: string; label: string; s: number }[] = [];

  setup() {
    this.stage = new Stage(this.$<HTMLCanvasElement>('parts'), () => this.draw());
    this.stage.view(0, 0, 540, 440);
    this.onChange(() => this.reset());
    this.$('go').addEventListener('click', () => { this.reset(); this.state = 'up'; this.clock = 0; this.begin(); });
    this.reset();
  }
  near() { this.stage.load(['gear20', 'gear48', 'gear90', 'spool', 'motor', 'bearing', 'brick3', 'brick9', 'brick15']); }
  get pair() { return PAIRS[Number(this.value('ratio'))]; }
  get now() { const [a, b] = this.pair; return lift(Number(this.value('kg')), b / a); }
  get ratioName() { const r = this.pair[1] / this.pair[0]; const n = (x: number) => this.num(x, x % 1 ? 1 : 0); return r < 1 ? `1:${n(1 / r)}` : `${n(r)}:1`; }
  get brick() { return part(BRICK[this.value('kg') as unknown as 3 | 9 | 15]); }

  reset() {
    const [a, b] = this.pair, { load, stalled } = this.now;
    this.state = 'idle'; this.h = 0;
    this.text('teeth', this.say('teeth', { a, b }));
    this.text('ratioOut', this.ratioName);
    this.$<HTMLInputElement>('ratioIn').setAttribute('aria-valuetext', this.ratioName);
    const tall = (this.brick.high - 12) * TILT * S; // without the studs and the margin
    this.$('face').setAttribute('transform', `translate(0 ${-tall + 24})`);
    this.$('kgText').setAttribute('y', '-11');
    this.text('kgText', `${this.value('kg')} kg`);
    // the dot on the motor's power curve: power = 4 × load × (1 − load)
    const x = clamp(load, 0, 1);
    this.$('dot').setAttribute('transform', `translate(${20 + x * 220} ${120 - 4 * x * (1 - x) * 92})`);
    this.$('dot').toggleAttribute('data-bad', stalled);
    this.status(this.say(stalled ? 'readyStall' : load > 0.7 ? 'readyHard' : load < 0.2 ? 'readyEasy' : 'readyGood'));
    this.listTries();
    this.draw();
  }
  begin() {
    const { stalled, seconds, amps } = this.now;
    this.state = stalled ? 'stall' : 'up';
    this.status(this.say(stalled ? 'straining' : 'going', { a: this.num(amps) }));
    if (still.matches) { this.clock = stalled ? 2 : seconds; this.h = stalled ? 0 : 1; this.finish(); this.draw(); } else this.wake();
  }
  finish() {
    const { stalled, seconds, amps } = this.now, label = this.ratioName, kg = this.value('kg');
    this.state = stalled ? 'idle' : 'top';
    this.tries = [...this.tries.filter((t) => t.kg !== kg || t.label !== label), { kg, label, s: seconds }];
    this.status(this.say(stalled ? 'stalled' : 'done', { s: this.num(seconds), a: this.num(amps) }), stalled ? 'bad' : 'good');
    this.listTries();
  }
  listTries() {
    const kg = this.value('kg'), list = this.$<HTMLElement>('tries'), mine = this.tries.filter((t) => t.kg === kg).sort((a, b) => a.s - b.s);
    this.$('noTries').toggleAttribute('hidden', mine.length > 0);
    list.replaceChildren(...mine.map((t, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = t.label; s.textContent = Number.isFinite(t.s) ? this.say('secs', { s: this.num(t.s) }) : this.say('never');
      li.toggleAttribute('data-best', i === 0 && Number.isFinite(t.s)); li.append(b, s);
      return li;
    }));
  }
  draw(shake = 0) {
    const y = FLOOR - this.h * RISE - Math.abs(shake) * 0.8, [a, b] = this.pair, [sx, sy] = SPOOL_AT, big = (this.h * RISE) / SPOOL_R + shake * 0.012;
    const mx = sx - ((a + b) * M) / 2, kg = this.value('kg') as unknown as 3 | 9 | 15, { high } = this.brick, g = this.stage.clear();
    const edge = sx + SPOOL_R, r = 7.5 * S, top = r + 14, bx = edge + r, hang = 460, mid = y - ((high - 12) / 2) * TILT * S;
    this.stage.put('bearing', bx, top, S); this.stage.put('bearing', hang - r, top, S);
    // the string: off the spool, over two bearings, down to the brick
    g.beginPath(); g.moveTo(edge, sy); g.lineTo(edge, top); g.arc(bx, top, r, Math.PI, Math.PI * 1.5); g.lineTo(hang - r, top - r); g.arc(hang - r, top, r, -Math.PI / 2, 0); g.lineTo(hang, mid - ((high - 12) / 2 + 2.5) * S);
    g.lineCap = 'round'; g.strokeStyle = '#e8e4d8'; g.lineWidth = 3.4; g.setLineDash([]); g.stroke();
    g.strokeStyle = 'rgb(0 0 0 / 0.32)'; g.lineWidth = 3.4; g.lineCap = 'butt'; g.setLineDash([1.2, 3]); g.lineDashOffset = this.h * RISE; g.stroke(); g.setLineDash([]);
    this.stage.put('motor', mx, sy, S); this.stage.put('spool', sx, sy, S);
    this.stage.turn(`gear${b}`, sx, sy, big, S);
    this.stage.turn(`gear${a}`, mx, sy, meshAngle(big, b, a, Math.PI), S);
    this.stage.put(BRICK[kg], hang, mid, S);
    turn(this.$('load'), hang, y, 0);
    for (const ref of ['heat', 'motorText']) this.$(ref).setAttribute(ref === 'heat' ? 'cx' : 'x', String(mx));
    this.dataset.state = this.state;
  }
  tick(dt: number, now: number) {
    if (this.state === 'up') {
      this.h = Math.min(1, this.h + (this.now.cmPerS / LIFT_CM) * dt);
      if (this.h === 1) this.finish();
      this.draw();
    } else if (this.state === 'stall') {
      this.clock += dt;
      this.draw(Math.sin(now * 60) * 2);
      if (this.clock > 1.8) { this.finish(); this.draw(); }
    } else return false;
    return true;
  }
}
customElements.define('lift-lab', LiftLab);
