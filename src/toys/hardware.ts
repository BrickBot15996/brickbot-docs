import { Toy, dragTurn, still } from '../lib/toy';
import { box, put, type ShotName } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
export const fit = (n: ShotName, size: number) => put(n, 0, 0, size / Math.max(box(n)[2], box(n)[3]));

class BrakeCoast extends Toy {
  x = -76; v = 0; t0 = -1; cut = 0;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 40H104"/><path class="hot" stroke-width="1.500" stroke-dasharray="3 3" d="M-18 -26V40"/><text class="lbl" x="-18" y="-31">${this.t.off}</text><g data-ref="bot"><g transform="translate(0 40) scale(.13)">${put('chassis-side', 0, -150)}</g></g><path data-ref="gap" stroke="#ff9b2f" stroke-width="2.500" fill="none"/>`; this.onChange(() => this.reset()); this.$('go').addEventListener('click', () => { this.reset(); this.t0 = 0; this.wake(); }); this.reset(); }
  reset() { this.x = -76; this.v = 0; this.t0 = -1; this.cut = 0; this.lines(this.value('mode') === 'brake' ? 1 : 2); this.draw(); this.status(this.t.ask!); }
  tick(dt: number) { if (this.t0 < 0) return false; const brake = this.value('mode') === 'brake', front = this.x + 23; if (!this.cut && front >= -18) this.cut = 1; this.v = this.cut ? Math.max(0, this.v - (brake ? 190 : 42) * dt) : Math.min(90, this.v + 160 * dt); this.x += this.v * dt; this.draw(); if (this.cut && !this.v) { this.t0 = -1; this.status(this.t[brake ? 'braked' : 'coasted']!, brake ? 'good' : 'plain'); return false; } this.lines(this.cut ? 4 : 3, brake ? 1 : 2); return true; }
  draw() { at(this.$('bot'), this.x, 0); const f = this.x + 23; this.$('gap').setAttribute('d', this.cut ? `M-18 46H${f.toFixed(1)}` : ''); this.text('roll', this.cut ? `${Math.round((f + 18) * 1.6)} cm` : '–'); }
}
customElements.define('brake-coast', BrakeCoast);

const TICKS = 537.7; // one turn of the 312 RPM goBILDA motor
class TickCount extends Toy {
  a = 0;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 46H104"/><g data-ref="wheel" class="grab" tabindex="0" role="slider" aria-label="${this.t.turn}" aria-valuenow="0">${fit('mecanum', 90)}<path d="M0 -44V-30" stroke="#fff" stroke-width="4"/></g>`; const w = this.$('wheel') as unknown as SVGElement; dragTurn(w, () => [0, 0], (d) => { this.a += d; this.draw(); }); w.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }[e.key]; if (d) { e.preventDefault(); this.a += d; this.draw(); } }); this.$('zero').addEventListener('click', () => { this.a = 0; this.draw(); }); this.draw(); }
  draw() { const n = this.a / (2 * Math.PI); at(this.$('wheel'), 0, 0, n * 360); this.$('wheel').setAttribute('aria-valuenow', String(Math.round(n * TICKS))); this.text('ticks', String(Math.round(n * TICKS))); this.text('turns', this.num(n, 2)); this.text('cm', `${this.num(n * Math.PI * 10.4)} cm`); this.status(this.t[n === 0 ? 'ask' : n < 0 ? 'minus' : n < 1 ? 'part' : 'more']!); }
}
customElements.define('tick-count', TickCount);

class IgnoresMe extends Toy {
  static lazy = true; sent = 0; writes = 0; a = 0; skipped = false;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-58 0)"><g data-ref="wheel">${fit('gecko-face', 62)}</g></g><text class="lbl start" x="-8" y="-19">${this.t.asked}</text><rect x="-8" y="-14" width="108" height="10" rx="2" class="solidpart" opacity=".4"/><rect data-ref="want" x="-8" y="-14" height="10" rx="2" fill="#c9c5b8"/><text class="lbl start" x="-8" y="13">${this.t.got}</text><rect x="-8" y="18" width="108" height="10" rx="2" class="solidpart" opacity=".4"/><rect data-ref="have" x="-8" y="18" height="10" rx="2" fill="#ffec17"/>`; this.onChange(() => this.write()); this.write(); }
  /** The same rule as BrickMotor.setPower. */
  write() { const p = Number(this.value('power')), d = Number(this.value('delta')); this.skipped = !(Math.abs(p - this.sent) > d + 1e-9 || (p === 0 && this.sent !== 0)) && p !== this.sent; if (!this.skipped && p !== this.sent) { this.sent = p; this.writes++; } this.$('want').setAttribute('width', String(108 * p)); this.$('have').setAttribute('width', String(108 * this.sent)); this.text('powerOut', this.num(p, 2)); this.text('sent', this.num(this.sent, 2)); this.text('writes', String(this.writes)); this.status(this.t[!this.writes && !this.skipped ? 'ask' : this.skipped ? 'skip' : p === 0 ? 'zero' : d < 0.01 ? 'fine' : 'pass']!); this.wake(); }
  tick(dt: number) { this.a += this.sent * dt * 500; at(this.$('wheel'), 0, 0, this.a); return this.sent > 0 && !still.matches; }
}
customElements.define('ignores-me', IgnoresMe);

class ServoStep extends Toy {
  heat = 0;
  setup() { const jaw = (s: number) => `<g data-ref="jaw"><path d="M${s * 6} 34L${s * 40} 14V-28L${s * 30} -36L${s * 27} -30V8L${s * 4} 22Z" class="lightpart" stroke="#000"/></g>`; this.$('scene').innerHTML = `<g transform="translate(0 -14)">${fit('ball-purple', 34)}</g>${jaw(-1)}${jaw(1)}<g transform="translate(0 34)">${fit('servo-face', 34)}</g><circle data-ref="glow" cy="34" r="20" fill="#ff5a3c" style="filter:blur(5px)"/>`; this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { const over = Number(this.value('pos')) > 0.6; this.heat = Math.max(0, Math.min(1, this.heat + (over ? 0.35 : -0.6) * dt)); this.$('glow').setAttribute('opacity', (this.heat * 0.55).toFixed(2)); if (over && this.heat > 0.7) this.status(this.t.burn!, 'bad'); return over ? this.heat < 1 : this.heat > 0; }
  draw() { const p = Number(this.value('pos')), m = Math.min(p, 0.62), [l, r] = this.$$('jaw'); l!.setAttribute('transform', `rotate(${(-34 + (m / 0.6) * 41).toFixed(1)} -4 30)`); r!.setAttribute('transform', `rotate(${(34 - (m / 0.6) * 41).toFixed(1)} 4 30)`); this.text('posOut', this.num(p, 2)); this.text('amps', p > 0.6 ? this.t.lots! : this.t.little!); this.$('glow').setAttribute('opacity', (this.heat * 0.55).toFixed(2)); this.status(this.t[p < 0.05 ? 'end' : p < 0.45 ? 'open' : p < 0.56 ? 'near' : p <= 0.6 ? 'touch' : 'push']!, p > 0.6 ? 'bad' : p >= 0.56 ? 'good' : 'plain'); }
}
customElements.define('servo-step', ServoStep);

class ServoFight extends Toy {
  static lazy = true; t0 = 0;
  setup() { this.$('scene').innerHTML = `<g data-ref="gear">${fit('gear-big', 84)}</g>${[-1, 1].map((s) => `<g transform="translate(${s * 64} 0)"><g data-ref="s">${fit('gear-face', 46)}</g><g transform="translate(${s * 26} 0) scale(${-s} 1)">${fit('servo-side', 34)}</g></g><path data-ref="push" class="force" stroke-width="3"/>`).join('')}`; this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  get off() { return Number(this.value('offset')) - 2; }
  tick(dt: number) { this.t0 += dt; const o = this.off, buzz = still.matches ? 0 : Math.sin(this.t0 * 90) * Math.min(1, Math.abs(o) * 0.25); at(this.$('gear'), 0, 0, buzz); this.$$('s').forEach((s) => at(s, 0, 0, -buzz * 1.6 + 8)); return Math.abs(o) > 0.3 && !still.matches; }
  draw() { const o = this.off, big = Math.abs(o) * 4; this.$$('push').forEach((p, i) => { const x = i ? 64 : -64, d = (i ? 1 : -1) * Math.sign(o); p.setAttribute('d', Math.abs(o) < 0.3 ? '' : `M${x - d * 17} -31A32 32 0 0 ${d > 0 ? 1 : 0} ${x + d * 17} -31m${-d * 1} -7l${d} 7l${-d * 7} -1`); p.setAttribute('stroke-width', String(1.5 + Math.min(2.5, big / 6))); }); this.text('offsetOut', `${this.num(Number(this.value('offset')))}°`); this.text('amps', `${this.num(0.2 + Math.abs(o) * 0.45)} A`); this.status(this.t[Math.abs(o) < 0.3 ? 'rest' : Math.abs(o) < 1.3 ? 'hum' : 'fight']!, Math.abs(o) < 0.3 ? 'good' : Math.abs(o) < 1.3 ? 'plain' : 'bad'); }
}
customElements.define('servo-fight', ServoFight);

/** The four places a ball can sit, each with its break beam. Balls travel to the top, so the highest place fills first. */
export const lane = () => `<path d="M-100 34L60 -34" stroke="#55524a" stroke-width="3" transform="translate(0 22)"/>${[0, 1, 2, 3].map((i) => `<g transform="translate(${-72 + i * 40} ${26 - i * 17})"><g data-ref="ball">${fit('ball-purple', 32)}</g><path data-ref="beam" d="M0 -25V24" stroke-width="2"/><circle data-ref="lamp" cy="-29" r="4.500"/><text class="lbl" y="-37">sensor${i + 1}</text></g>`).join('')}`;
export const fill = (toy: Toy, n: number) => [0, 1, 2, 3].forEach((i) => { const on = i >= 4 - n; toy.$$('ball')[i]!.style.display = on ? '' : 'none'; toy.$$('beam')[i]!.style.stroke = on ? 'none' : '#ff5a3c'; toy.$$('lamp')[i]!.style.fill = on ? '#ffec17' : '#3a3933'; });
class BallCount extends Toy {
  n = 0; drop = 1;
  setup() { this.$('scene').innerHTML = lane(); this.$('add').addEventListener('click', () => { this.n = Math.min(4, this.n + 1); this.draw(); }); this.$('take').addEventListener('click', () => { this.n = Math.max(0, this.n - 1); this.draw(); }); this.draw(); }
  draw() { fill(this, this.n); this.text('count', String(this.n)); this.text('intake', this.n === 4 ? '0.0' : '1.0'); this.text('transfer', this.n ? '0.0' : '1.0'); this.lines(...(this.n === 4 ? [1, 2, 3, 6, 7] : this.n ? [1, 2, 3, 9, 10] : [1, 2, 3])); this.status(this.t[`n${this.n === 0 ? 0 : this.n === 4 ? 4 : this.n === 1 ? 1 : 2}`]!, this.n === 4 ? 'good' : 'plain'); }
}
customElements.define('ball-count', BallCount);
