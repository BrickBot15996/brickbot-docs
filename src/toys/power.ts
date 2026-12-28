import { Toy, clamp, still } from '../lib/toy';
import { put, lay } from '../lib/shots';
import { MOTORS, pickMotor, pull, volts } from '../lib/motor';
import brick from '../assets/parts/brick9.webp?url';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
class HoldBack extends Toy {
  static lazy = true; a = 0; hot = 0;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-52 0)">${put('motor-side', 0, 0, 0.9)}</g><g transform="translate(48 0)"><circle r="42" class="heat" data-ref="heat"/><g data-ref="gear">${put('gear-big')}<path class="mark-line" d="M0 -14V-24" style="stroke:var(--yellow);stroke-width:4"/></g>${[-1, 1].map((k) => `<g data-ref="pad"><rect x="-15" y="${k < 0 ? -58 : 38}" width="30" height="20" rx="4" class="solidpart"/></g>`).join('')}</g>`; this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { const l = Number(this.value('grip')) / 100; this.a += (1 - l) * 312 * dt * (still.matches ? 0 : 1); at(this.$('gear'), 0, 0, this.a); this.hot = clamp(this.hot + (l > 0.97 ? dt / 3 : -dt), 0, 1); this.$('heat').style.opacity = String(this.hot * 0.6); if (this.hot === 1) this.status(this.t.burn!, 'bad'); return !still.matches && (l < 1 || this.hot < 1); }
  draw() { const l = Number(this.value('grip')) / 100; this.$$('pad').forEach((p, i) => at(p, 0, (i ? -1 : 1) * l * 1.6)); this.text('speed', `${Math.round(312 * (1 - l))}`); this.text('force', this.num(24.3 * l)); this.text('amps', this.num(0.25 + 8.95 * l)); this.$('amps').toggleAttribute('data-bad', l > 0.8); this.status(this.t[l > 0.97 ? 'stall' : l > 0.65 ? 'hard' : l > 0.35 ? 'half' : l > 0.05 ? 'some' : 'free']!, l > 0.65 ? 'bad' : l > 0.35 ? 'good' : 'plain'); }
}
customElements.define('hold-back', HoldBack);

class SweetSpot extends Toy {
  static lazy = true; h = 0;
  setup() {
    const g = (f: (l: number) => number) => Array.from({ length: 41 }, (_, i) => `${(-96 + i * 3).toFixed(1)} ${(40 - 74 * f(i / 40)).toFixed(1)}`).join('L');
    this.$('scene').innerHTML = `<path class="thin" stroke-width=".7" d="M-96 -42V40H24"/><path class="thin" stroke-width="1.500" stroke-dasharray="4 3" d="M${g((l) => 1 - l)}"/><path class="hot" stroke-width="2.200" d="M${g((l) => 4 * l * (1 - l))}"/><text class="lbl start" x="-93" y="-41">${this.t.speed}</text><text class="lbl" x="-36" y="-39" style="fill:var(--yellow)">${this.t.power}</text><text class="lbl start" x="-96" y="49">${this.t.free}</text><text class="lbl end" x="24" y="49">${this.t.stuck}</text><path data-ref="line" class="thin" stroke-width=".7"/><circle data-ref="a" r="2.600" fill="#f4f1e8"/><circle data-ref="b" r="4" class="fillhot"/><g transform="translate(74 0)"><path class="thin" d="M-22 -46H22" stroke-width="2"/>${put('pulley-face', 0, -38, 0.6)}<path data-ref="rope" stroke="#c9c5b8" stroke-width="1"/><g data-ref="load"><image href="${brick}" x="-17" y="0" width="34" height="40"/></g></g>`;
    this.onChange(() => { this.draw(); this.wake(); }); this.draw();
  }
  tick(dt: number) { const l = Number(this.value('load')) / 100; this.h += dt * 4 * l * (1 - l) * 46; if (this.h > 62) this.h = 0; this.lift(); return !still.matches && l > 0 && l < 1; }
  lift() { const y = 12 - this.h * 0.62; at(this.$('load'), 0, y); this.$('rope').setAttribute('d', `M8 -38V${y + 3}`); }
  draw() { const l = Number(this.value('load')) / 100, p = 4 * l * (1 - l), x = -96 + l * 120; at(this.$('a'), x, 40 - 74 * (1 - l)); at(this.$('b'), x, 40 - 74 * p); this.$('line').setAttribute('d', `M${x} 40V${40 - 74 * Math.max(p, 1 - l)}`); this.lift(); this.text('out', `${Math.round(p * 100)}%`); this.status(this.t[p > 0.96 ? 'best' : l < 0.5 ? 'light' : l > 0.97 ? 'none' : 'heavy']!, p > 0.96 ? 'good' : l > 0.8 ? 'bad' : 'plain'); }
}
customElements.define('sweet-spot', SweetSpot);

const JOBS = [['drive', 4], ['intake', 1], ['lift', 2], ['fly', 1]] as const;
class BrownOut extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-62 4) scale(-1 1)">${put('s-battery', 0, 0, 0.36)}</g><g transform="translate(58 2)"><g data-ref="hub">${put('hub', 0, 0, 0.62)}</g><g data-ref="off"><path class="bad" stroke-width="4" d="M-20 -14L20 14M20 -14L-20 14" stroke-linecap="round"/></g></g><path data-ref="wire" class="force" stroke-width="2.500" d="M-23 -11C-8 -24 -4 -2 14 -15"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const low = JOBS.filter(([k]) => this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked).map(([k]) => k as string), amps = JOBS.reduce((n, [k, m]) => n + m * (low.includes(k) ? 5 : 9.2), 0), v = volts(amps), dead = v < 8; this.text('amps', String(Math.round(amps))); this.text('volts', this.num(v)); this.$('volts').toggleAttribute('data-bad', dead); this.$('off').style.display = dead ? '' : 'none'; this.$('hub').style.opacity = dead ? '0.35' : '1'; this.$('wire').style.strokeWidth = String(1 + amps / 20);
    const wrong = low.find((k) => k === 'lift' || k === 'fly'); this.status(wrong ? this.t[`no_${wrong}`]! : this.t[dead ? (low.length ? 'more' : 'dead') : 'fine']!, wrong || dead ? 'bad' : 'good');
  }
}
customElements.define('brown-out', BrownOut);

class RatioCalc extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const kg = Number(this.value('kg')), cm = Number(this.value('cm')), mm = Number(this.value('mm')), n = Number(this.value('n')), best = pickMotor(kg, mm, n, 0.25); this.text('kgOut', `${this.num(kg)} kg`); this.text('cmOut', `${cm} cm`); this.text('mmOut', `${mm} mm`);
    this.$('rows').innerHTML = MOTORS.map(([rpm, stall]) => { const r = pull(rpm, stall, kg, cm, mm, n, 0.25), on = best?.[0] === rpm; return `<tr${on ? ' data-on' : ''}><th scope="row">${rpm} RPM</th><td>${r.stuck ? this.t.stuck : this.say('s', { n: this.num(r.seconds, 2) })}</td><td>${Math.round(Math.min(1, r.load) * 100)}%</td><td>${this.num(r.amps)} A</td></tr>`; }).join('');
    this.status(best ? this.say('use', { rpm: best[0], s: this.num(pull(...best, kg, cm, mm, n, 0.25).seconds, 2) }) : this.t.none!, best ? 'good' : 'bad');
  }
}
customElements.define('ratio-calc', RatioCalc);

class FlyCalc extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() { const v = Number(this.value('v')), mm = Number(this.value('mm')), rpm = (v * 2 * 60) / (Math.PI * (mm / 1000)), ratio = 6000 / rpm; this.text('vOut', `${this.num(v)} m/s`); this.text('rpm', String(Math.round(rpm / 10) * 10)); this.text('ratio', ratio >= 1 ? `${this.num(ratio, 2)} : 1` : `1 : ${this.num(1 / ratio, 2)}`); this.status(this.t[rpm > 5400 ? 'fast' : rpm > 3000 ? 'direct' : 'slow']!, rpm > 5400 ? 'bad' : 'good'); }
}
customElements.define('fly-calc', FlyCalc);

class PaperReal extends Toy {
  static lazy = true; t0 = 9;
  setup() { this.$('scene').innerHTML = [-46, 46].map((x, i) => `<g transform="translate(${x} 0)"><path class="thin" stroke-width="3" d="M0 -54V50"/><g data-ref="load"><image href="${brick}" x="-13" y="-31" width="26" height="31"/></g><text class="lbl" y="60">${this.t[i ? 'real' : 'paper']}</text><text class="lbl big ${i ? 'start' : 'end'}" x="${i ? 20 : -20}" y="0" font-size="13" data-ref="time"></text></g>`).join(''); this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = 9; this.draw(); }); this.draw(); }
  times() { const l = Number(this.value('loss')) / 100; return [pull(312, 24.3, 4, 60, 40).seconds, pull(312 * 0.92, 24.3 * 0.92, 4, 60, 40, 1, l).seconds + 0.12] as const; }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < Math.min(4, this.times()[1]) + 0.1; }
  draw() { const ts = this.times(); this.$$('load').forEach((g, i) => at(g, 0, 50 - 73 * clamp(this.t0 / ts[i]!, 0, 1))); this.$$('time').forEach((x, i) => { x.textContent = this.say('s', { n: this.num(Math.min(this.t0, ts[i]!), 2) }); }); this.text('lossOut', `${this.value('loss')}%`); this.status(this.say('slower', { n: Math.round((ts[1] / ts[0] - 1) * 100) })); }
}
customElements.define('paper-real', PaperReal);

class TwoServos extends Toy {
  static lazy = true; pos = 0; a = 0;
  setup() { this.$('scene').innerHTML = [-50, 50].map((x, i) => `<g transform="translate(${x} -10) scale(1.350)">${lay('servo-face')}<g data-ref="horn">${put('horn')}<path class="hot" stroke-width="2.500" stroke-linecap="round" d="M0 -8V-15"/></g></g><text class="lbl" x="${x}" y="52">${this.t[i ? 'spins' : 'goes']}</text>`).join(''); this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { const v = Number(this.value('v')), to = v * 135; this.pos += clamp(to - this.pos, -500 * dt, 500 * dt); this.a += v * 360 * dt; this.turn(); return Math.abs(to - this.pos) > 0.1 || (!still.matches && v !== 0); }
  turn() { this.$$('horn').forEach((h, i) => at(h, 0, 0, i ? this.a : this.pos)); }
  draw() { const v = Number(this.value('v')); if (still.matches) this.pos = v * 135; this.turn(); this.text('vOut', this.num(v, 2)); this.status(v === 0 ? this.t.zero! : this.say('at', { deg: Math.round(v * 135), way: this.t[v > 0 ? 'right' : 'left']!, pc: Math.round(Math.abs(v) * 100) })); }
}
customElements.define('two-servos', TwoServos);

class SaveClaw extends Toy {
  static lazy = true; t0 = 9;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 50H104"/><rect x="82" y="-52" width="14" height="102" rx="2" class="solidpart"/><g data-ref="bot">${put('chassis-side', -30, 24, 0.19)}<g transform="translate(-30 -8) rotate(90) scale(.9)">${lay('servo-face')}</g><g data-ref="arm" transform="translate(-30 -8)"><path d="M0 0H64" stroke="#c9c5b8" stroke-width="7" stroke-linecap="round"/><path d="M64 -14V14M64 -14H76M64 14H76" stroke="#c9c5b8" stroke-width="5" stroke-linecap="round" fill="none"/><path data-ref="spring" class="hot" stroke-width="2"/>${put('horn', 0, 0, 0.72)}</g></g><path data-ref="crack" class="bad" stroke-width="3" d="M-7 -30l5 7-7 4 6 8" />`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.t0 = -1; this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 1.2; }
  draw() {
    const how = this.value('how'), t = this.t0, run = t < 0 ? 0 : clamp(t / 0.35, 0, 1), x = -36 + run * 72, hit = t > 0.25, push = hit ? clamp((t - 0.25) / 0.12, 0, 1) : 0, give = how === 'none' ? 6 : how === 'soft' ? 32 : how === 'fold' ? 0 : 26, up = how === 'fold' ? clamp(t / 0.2, 0, 1) * 82 * (t < 0 ? 0 : 1) : give * push;
    at(this.$('bot'), x, 0); at(this.$('arm'), -30, -8, -up); this.$('spring').setAttribute('d', how === 'soft' ? 'M10 -7l4 5 4 -10 4 10 4 -10 4 10 4 -5' : ''); at(this.$('crack'), x - 18, 0); this.$('crack').style.display = how === 'none' && push === 1 ? '' : 'none';
    this.status(t < 0 ? this.t[`about_${how}`]! : push === 1 ? this.t[`hit_${how}`]! : '…', push === 1 ? (how === 'none' ? 'bad' : 'good') : 'plain');
  }
}
customElements.define('save-claw', SaveClaw);
