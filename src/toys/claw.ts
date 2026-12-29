import { Toy, clamp, still } from '../lib/toy';
import { clawSide, clawTop } from '../lib/claw';
import { lay, put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const STEEL = 'fill="none" stroke="#c9c5b8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
/** Finger shapes round a sample 44 wide with its middle 30 below the top of the finger. */
const FINGER: Record<string, string> = { flat: `<path ${STEEL} d="M0 0V52"/>`, lip: `<path ${STEEL} d="M0 0V56H9"/>`, soft: `<path ${STEEL} d="M0 0V10"/><path fill="none" stroke="#8b3fd0" stroke-width="7" stroke-linecap="round" d="M0 10V48Q0 57 13 56"/>` };
class PickUp extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="claw"><g data-ref="l"></g><g data-ref="r"></g><g transform="translate(0 -62) rotate(180)">${lay('claw-palm', 1.12)}</g></g><g data-ref="sample">${put('sample-end', 0, 0, 1.12)}</g>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 2.4; }
  draw() {
    const kind = this.value('shape'), t = this.t0, shake = t > 0 && t < 1.6 ? Math.sin(t * 24) * 16 : 0, lost = kind === 'flat' && t > 0.5, fall = lost ? clamp((t - 0.5) / 0.35, 0, 1) ** 2 : 0; at(this.$('claw'), shake, 0);
    this.$('l').innerHTML = this.$('r').innerHTML = FINGER[kind]!; this.$('l').setAttribute('transform', 'translate(-25.500 -38)'); this.$('r').setAttribute('transform', 'translate(25.500 -38) scale(-1 1)');
    at(this.$('sample'), lost ? shake * (1 - fall) : shake, -8 + fall * 41.5); this.status(this.t[`${kind}${t > 0.5 ? '1' : '0'}`]!, t > 0.5 ? (kind === 'flat' ? 'bad' : 'good') : 'plain');
  }
}
customElements.define('pick-up', PickUp);

class TwoFingers extends Toy {
  static lazy = true;
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() { const a = Number(this.value('open')); this.$('scene').innerHTML = `<g transform="translate(0 38)">${clawTop(1.35, a, true, true)}</g>`; this.text('openOut', `${a}°`); this.status(this.t[a < 3 ? 'shut' : a > 25 ? 'wide' : 'mid']!, a < 3 ? 'good' : 'plain'); }
}
customElements.define('two-fingers', TwoFingers);

class TurnWrist extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><path d="M-104 -6H-74V0H-104Z" class="lightpart"/><g transform="translate(0 56) scale(.17)">${put('chassis-side', 0, -150)}</g><path d="M0 24V-6" stroke="#55524a" stroke-width="7"/><g data-ref="arm" transform="translate(0 -6)"><path d="M0 0H52" stroke="#c9c5b8" stroke-width="6" stroke-linecap="round"/><circle r="6" class="solidpart"/><g data-ref="hand">${clawSide(0.35, '<path d="M0 5V-4M-4 0L0 -5L4 0" fill="none" stroke="#000" stroke-width="2"/>')}</g></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const v = Number(this.value('swing')) / 100, j = this.value('joint'), a = -180 * v; this.$('arm').setAttribute('transform', `translate(0 -6) rotate(${a})`); const roll = j === 'roll' ? Math.cos(Math.PI * v) : 1, pitch = j === 'pitch' ? 180 * v : 0; this.$('hand').setAttribute('transform', `translate(52 0) rotate(${pitch}) scale(1 ${roll.toFixed(3)})`);
    this.status(this.t[v < 0.05 ? 'start' : v < 0.95 ? 'mid' : `end_${j}`]!, v < 0.95 ? 'plain' : j === 'roll' ? 'good' : 'bad');
  }
}
customElements.define('turn-wrist', TurnWrist);

/** When one side lets go and the other one takes hold, on one second of time. */
class HandOver extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="sample">${put('sample-end', 0, 0, 0.78)}</g><g data-ref="a"></g><g data-ref="b"></g><path class="thin" stroke-width="1" d="M-70 48H70"/><path data-ref="now" class="hot" stroke-width="2"/><path data-ref="hold" stroke="#c9c5b8" stroke-width="4"/><path data-ref="take" stroke="#8b3fd0" stroke-width="4"/>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 3 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt * 0.7; this.draw(); return this.t0 < 1.6; }
  draw() {
    const open = Number(this.value('open')) / 100, close = Number(this.value('close')) / 100, gap = open - close, t = this.t0, drop = gap < 0 && t > open, torn = gap > 0.3 && t > close + 0.3, X = (v: number) => -70 + v * 140; this.text('openOut', this.say('s', { n: this.num(open, 2) })); this.text('closeOut', this.say('s', { n: this.num(close, 2) }));
    const held = t < close, gone = clamp((t - Math.max(open, close) - 0.05) / 0.4, 0, 1), fall = drop ? clamp((t - open) / 0.3, 0, 1) ** 2 : 0, ao = t > open ? 14 : 0, bo = held ? 14 : 0;
    this.$('a').innerHTML = `<g transform="translate(${-43 - gone * 24} -8) rotate(90)">${clawTop(0.78, ao, false)}<circle r="4" fill="#c9c5b8"/></g>`; this.$('b').innerHTML = `<g transform="translate(${43 + (drop ? 0 : gone * 26)} -8) rotate(-90)">${clawTop(0.78, bo, false)}<circle r="4" fill="#8b3fd0"/></g>`; at(this.$('sample'), drop ? 0 : gone * 26 + (torn && t < open ? Math.sin(t * 90) * 2 : 0), -8 + fall * 41);
    this.$('hold').setAttribute('d', `M-70 43H${X(open)}`); this.$('take').setAttribute('d', `M${X(close)} 53H70`); this.$('now').setAttribute('d', t < 0 ? '' : `M${X(Math.min(1, t))} 38V58`); const end = t > 1.3; this.status(this.t[t < 0 ? 'ask' : drop ? 'drop' : torn ? 'tear' : end ? 'good' : 'run']!, drop || torn ? 'bad' : end ? 'good' : 'plain');
  }
}
customElements.define('hand-over', HandOver);
