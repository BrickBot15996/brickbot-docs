import { Toy, clamp, still } from '../lib/toy';
import { lay, put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const STEEL = 'fill="none" stroke="#c9c5b8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
const FINGER: Record<string, string> = { flat: `<path ${STEEL} d="M0 0V52"/>`, vee: `<path ${STEEL} d="M0 0V8L-13 28L0 48V52"/>`, soft: `<path ${STEEL} d="M0 0V10"/><path fill="none" stroke="#8b3fd0" stroke-width="7" stroke-linecap="round" d="M0 10Q-19 30 6 54"/>` };
class PickUp extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="claw"><rect x="-34" y="-50" width="68" height="13" rx="4" class="solidpart"/><g data-ref="l"></g><g data-ref="r"></g></g><g data-ref="ball">${put('ball-purple', 0, 0, 0.36)}</g>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 2.4; }
  draw() {
    const kind = this.value('shape'), t = this.t0, shake = t > 0 && t < 1.6 ? Math.sin(t * 24) * 16 : 0, lost = kind === 'flat' && t > 0.5, fall = lost ? clamp((t - 0.5) / 0.35, 0, 1) ** 2 : 0; at(this.$('claw'), shake, 0);
    const w = kind === 'flat' ? 27 : kind === 'vee' ? 33 : 29, g = lost ? 5 : 0; this.$('l').innerHTML = this.$('r').innerHTML = FINGER[kind]!; this.$('l').setAttribute('transform', `translate(${-w - g} -38)`); this.$('r').setAttribute('transform', `translate(${w + g} -38) scale(-1 1)`);
    at(this.$('ball'), lost ? shake * (1 - fall) + fall * 22 : shake, -8 + fall * 41, fall * 80); this.status(this.t[`${kind}${t > 0.5 ? '1' : '0'}`]!, t > 0.5 ? (kind === 'flat' ? 'bad' : 'good') : 'plain');
  }
}
customElements.define('pick-up', PickUp);

class TwoFingers extends Toy {
  static lazy = true;
  setup() { const d = 38.4; this.$('scene').innerHTML = `<g transform="translate(${-d / 2} 24)">${lay('servo-face', 1.15)}</g><g data-ref="ball">${put('ball-green', 0, -48, 0.27)}</g>${[-1, 1].map((k) => `<g transform="translate(${(k * d) / 2} 24)"><g data-ref="g"><path ${STEEL} d="M0 0L${k * 24} -38L${k * 4} -84"/>${put('gear-face')}<path d="M0 -10V-16" class="hot" stroke-width="2.500"/></g></g>`).join('')}`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const a = Number(this.value('open')); this.$$('g').forEach((g, i) => at(g, 0, 0, (i ? 1 : -1) * a + (i ? 3.75 : 0))); this.text('openOut', `${a}°`); this.status(this.t[a < 3 ? 'shut' : a > 30 ? 'wide' : 'mid']!, a < 3 ? 'good' : 'plain'); }
}
customElements.define('two-fingers', TwoFingers);

class TurnWrist extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><path d="M-104 -6H-74V0H-104Z" class="lightpart"/><g transform="translate(0 56) scale(.17)">${put('chassis-side', 0, -150)}</g><path d="M0 24V-6" stroke="#55524a" stroke-width="7"/><g data-ref="arm" transform="translate(0 -6)"><path d="M0 0H52" stroke="#c9c5b8" stroke-width="6" stroke-linecap="round"/><circle r="6" class="solidpart"/><g data-ref="hand"><path d="M0 -9V9M0 -9H13M0 9H13" ${STEEL.replace('7', '4')}/><g data-ref="box"><rect x="8" y="-7" width="26" height="14" rx="1.500" fill="#e8c400"/><path data-ref="up" d="M21 4V-4M17 -1L21 -5L25 -1" fill="none" stroke="#000" stroke-width="2"/></g></g></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const v = Number(this.value('swing')) / 100, j = this.value('joint'), a = -180 * v; this.$('arm').setAttribute('transform', `translate(0 -6) rotate(${a})`); const roll = j === 'roll' ? Math.cos(Math.PI * v) : 1, pitch = j === 'pitch' ? 180 * v : 0; this.$('hand').setAttribute('transform', `translate(52 0) rotate(${pitch}) scale(1 ${roll.toFixed(3)})`);
    this.status(this.t[v < 0.05 ? 'start' : v < 0.95 ? 'mid' : `end_${j}`]!, v < 0.95 ? 'plain' : j === 'roll' ? 'good' : 'bad');
  }
}
customElements.define('turn-wrist', TurnWrist);

/** When one side lets go and the other one takes hold, on one second of time. */
class HandOver extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="a"><path data-ref="a1" ${STEEL}/><path data-ref="a2" ${STEEL}/></g><g data-ref="b"><path data-ref="b1" ${STEEL} style="stroke:#8b3fd0"/><path data-ref="b2" ${STEEL} style="stroke:#8b3fd0"/></g><g data-ref="ball">${put('ball-purple', 0, 0, 0.3)}</g><path class="thin" stroke-width="1" d="M-70 48H70"/><path data-ref="now" class="hot" stroke-width="2"/><path data-ref="hold" stroke="#c9c5b8" stroke-width="4"/><path data-ref="take" stroke="#8b3fd0" stroke-width="4"/>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 3 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt * 0.7; this.draw(); return this.t0 < 1.6; }
  draw() {
    const open = Number(this.value('open')) / 100, close = Number(this.value('close')) / 100, gap = open - close, t = this.t0, drop = gap < 0 && t > open, torn = gap > 0.3 && t > close + 0.3, X = (v: number) => -70 + v * 140; this.text('openOut', this.say('s', { n: this.num(open, 2) })); this.text('closeOut', this.say('s', { n: this.num(close, 2) }));
    const held = t < close, gone = clamp((t - Math.max(open, close) - 0.05) / 0.4, 0, 1), fall = drop ? clamp((t - open) / 0.3, 0, 1) ** 2 : 0, ao = t > open ? 9 : 0, bo = held ? 9 : 0, ax = torn && !gone ? 0 : 0; at(this.$('a'), ax - gone * 24, 0); at(this.$('b'), drop ? 0 : gone * 26, 0);
    this.$('a1').setAttribute('d', `M-60 ${-26 - ao}H-6`); this.$('a2').setAttribute('d', `M-60 ${18 + ao}H-6`); this.$('b1').setAttribute('d', `M60 ${-26 - bo}H6`); this.$('b2').setAttribute('d', `M60 ${18 + bo}H6`); at(this.$('ball'), drop ? 0 : gone * 26 + (torn && t < open ? Math.sin(t * 90) * 2 : 0), -4 + fall * 41);
    this.$('hold').setAttribute('d', `M-70 43H${X(open)}`); this.$('take').setAttribute('d', `M${X(close)} 53H70`); this.$('now').setAttribute('d', t < 0 ? '' : `M${X(Math.min(1, t))} 38V58`); const end = t > 1.3; this.status(this.t[t < 0 ? 'ask' : drop ? 'drop' : torn ? 'tear' : end ? 'good' : 'run']!, drop || torn ? 'bad' : end ? 'good' : 'plain');
  }
}
customElements.define('hand-over', HandOver);
