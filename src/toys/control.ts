import { Toy, clamp, holdPage, still } from '../lib/toy';
import { put } from '../lib/shots';
import { spot } from '../lib/spin';
import { OK, Slide, TOP, WANT, WEIGHT, FRICTION, fly, plan, respond, type Gains } from '../lib/control';
import { ALU, rail } from './slides';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const line = (p: [number, number][]) => (p.length ? `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}` : '');
const Y = (cm: number) => 48 - cm * 0.94, SPAN = 4; // the drawn height of a slide position, and the seconds on the graph

/** A slide that really runs our controller, next to a graph of the last four seconds. */
abstract class Tune extends Toy {
  static lazy = true; abstract heavy: boolean; target = 25; slide!: Slide; past: [number, number, number][] = []; now = 0;
  abstract gains(): Gains; abstract say_(): void;
  setup() {
    this.slide = new Slide(25, this.heavy);
    this.$('scene').innerHTML = `${ALU}<path class="ground" d="M-104 58H-44"/>${rail(-88, -56, 10, 114)}<g data-ref="car"><rect x="-13" y="-4" width="26" height="8" rx="2" class="lightpart"/><g transform="translate(0 -15)">${put('ball-purple', 0, 0, 0.17)}</g></g><g data-ref="aim" class="grab" tabindex="0" role="slider" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="${this.t.target}"><rect x="-22" y="-12" width="44" height="24" fill="transparent"/><path d="M-16 0L-3 -7V7Z" fill="#ffec17"/><path d="M-3 0H12" class="hot" stroke-width="2"/></g><path class="thin" d="M-28 58H104M-28 -56V58"/><text class="lbl end" x="104" y="55">${this.t.time}</text><path data-ref="want" fill="none" stroke="#ffec17" stroke-width="1.300" stroke-dasharray="3 3"/><path data-ref="is" fill="none" stroke="#f4f1e8" stroke-width="2.200" stroke-linejoin="round"/>`;
    const a = this.$('aim'), set = (cm: number) => { this.target = clamp(cm, 5, 95); this.wake(); }; let id = -1; holdPage(a);
    a.addEventListener('pointerdown', (e) => { id = e.pointerId; a.setPointerCapture(id); e.preventDefault(); }); a.addEventListener('pointermove', (e) => { if (e.pointerId === id) set((48 - spot(e, a).y) / 0.94); }); for (const k of ['pointerup', 'pointercancel'] as const) a.addEventListener(k, () => { id = -1; });
    a.addEventListener('keydown', (e) => { const d = { ArrowUp: 5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); set(this.target + d); } });
    this.$('jump')?.addEventListener('click', () => { this.target = this.target > 50 ? 25 : 70; this.wake(); }); this.onChange(() => { this.say_(); this.wake(); }); this.say_(); this.draw();
  }
  tick(dt: number) { this.now += dt; this.slide.step(dt, this.target, this.gains()); this.past.push([this.now, this.slide.x, this.target]); while (this.past[0]![0] < this.now - SPAN) this.past.shift(); this.draw(); return true; }
  draw() {
    const X = (t: number) => 104 - (this.now - t) * (132 / SPAN); at(this.$('car'), -83, Y(this.slide.x)); at(this.$('aim'), -50, Y(this.target)); this.$('aim').setAttribute('aria-valuenow', String(Math.round(this.target)));
    this.$('is').setAttribute('d', line(this.past.map(([t, x]) => [X(t), Y(x)]))); this.$('want').setAttribute('d', line(this.past.map(([t, , w]) => [X(t), Y(w)]))); if (this.$('error')) { this.text('error', `${this.num(this.target - this.slide.x + 0)} cm`); this.text('power', this.num(this.slide.u + 0, 2)); }
  }
}
class OnlyP extends Tune {
  heavy = false; gains() { return { p: Number(this.value('p')) / 1000, d: 0, f: 0, s: 0 }; }
  say_() { const g = this.gains(); this.text('pOut', this.num(g.p, 3)); const k = g.p ? respond(g).kind : 'slow'; this.status(this.t[k]!, k === 'good' ? 'good' : k === 'shake' ? 'bad' : 'plain'); }
}
customElements.define('only-p', OnlyP);
class AddD extends Tune {
  heavy = false; gains() { return { p: 0.06, d: Number(this.value('d')) / 1000, f: 0, s: 0 }; }
  say_() { const g = this.gains(); this.text('dOut', this.num(g.d, 3)); const k = respond(g).kind; this.status(this.t[k]!, k === 'good' ? 'good' : k === 'shake' ? 'bad' : 'plain'); }
}
customElements.define('add-d', AddD);
class LetGo extends Tune {
  heavy = true; target = 60; on(k: string) { return this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked; }
  gains() { return { p: 0.015, d: 0.004, f: this.on('f') ? WEIGHT : 0, s: this.on('s') ? FRICTION : 0 }; }
  setup() { super.setup(); this.slide.x = 60; }
  say_() { const f = this.on('f'), s = this.on('s'); this.status(this.t[!f ? 'noF' : s ? 'both' : 'noS']!, !f ? 'bad' : s ? 'good' : 'plain'); }
}
customElements.define('let-go', LetGo);

const FAR = 100, SPILL = 0.36, X0 = -92; // cm, radians the water may lean, left end of the rails
class JumpGlide extends Toy {
  static lazy = true; t0 = -1; jump = new Slide(0, false, 120); lean = [0, 0]; rate = [0, 0]; full = [1, 1]; trace: [number, number][][] = [[], []]; old = 0;
  setup() {
    this.$('scene').innerHTML = `${ALU}${[-30, 16].map((y, i) => `<g transform="translate(-4 ${y + 5}) rotate(90)">${rail(-4, -100, 8, 200)}</g><text class="lbl start" x="-104" y="${y - 26}">${this.t[i ? 'glideName' : 'jumpName']}</text><g data-ref="cup"><rect x="-12" y="-1" width="24" height="5" rx="1.500" class="lightpart"/><path data-ref="water" fill="#4aa3e0"/><path d="M-8.500 -21L-6.500 -1H6.500L8.500 -21" fill="none" stroke="#f4f1e8" stroke-width="1.500"/><g data-ref="drops" fill="#4aa3e0"></g></g>`).join('')}<path class="thin" d="M-100 58H104M-100 32V58"/><text class="lbl start" x="-97" y="38">${this.t.speed}</text><path data-ref="g0" fill="none" stroke="#8e8b81" stroke-width="1.800"/><path data-ref="g1" class="hot" stroke-width="1.800"/>`;
    this.$('go').addEventListener('click', () => { this.reset(); this.t0 = 0; this.status(this.t.moving!); this.wake(); if (still.matches) { while (this.go(0.016)); this.draw(); } }); this.onChange(() => { this.reset(); this.draw(); this.status(this.t.ask!); }); this.draw(); this.status(this.t.ask!);
  }
  get way() { return plan(FAR, Number(this.value('top')), Number(this.value('push'))); }
  reset() { this.t0 = -1; this.jump = new Slide(0, false, 120); this.lean = [0, 0]; this.rate = [0, 0]; this.full = [1, 1]; this.trace = [[], []]; this.old = 0; }
  go(dt: number) {
    this.t0 += dt; this.jump.step(dt, FAR, { p: 0.06, d: 0.01, f: 0, s: 0 }); const m = this.way.at(this.t0), push = [(this.jump.v - this.old) / dt, m[2]]; this.old = this.jump.v;
    // the water swings after the push like a pendulum
    push.forEach((a, i) => { for (let k = 0; k < 4; k++) { this.rate[i]! += (120 * (Math.atan(a / 981) - this.lean[i]!) - 7 * this.rate[i]!) * (dt / 4); this.lean[i]! += this.rate[i]! * (dt / 4); } if (Math.abs(this.lean[i]!) > SPILL) this.full[i] = Math.max(0.35, this.full[i]! - dt * 3); });
    this.trace[0]!.push([this.t0, this.jump.v]); this.trace[1]!.push([this.t0, m[1]]); return this.t0 < Math.max(this.way.end, 1.4) + 0.7;
  }
  tick(dt: number) { if (this.t0 < 0) return false; const on = this.go(Math.max(dt, 0.004)); this.draw(); if (!on) { this.t0 = -1; this.status(this.t[this.full[1]! < 1 ? 'both' : 'good']!, this.full[1]! < 1 ? 'bad' : 'good'); } return on; }
  draw() {
    const x = [this.jump.x, this.t0 < 0 && !this.trace[1]!.length ? 0 : this.t0 < 0 ? FAR : this.way.at(this.t0)[0]]; this.text('topOut', this.value('top')); this.text('pushOut', this.value('push')); this.text('time', `${this.num(this.way.end)} s`);
    this.$$('cup').forEach((c, i) => { at(c, X0 + x[i]! * 1.76, [-34, 12][i]!); const h = 17 * this.full[i]!, d = Math.tan(clamp(this.lean[i]!, -0.6, 0.6)) * 8; this.$$('water')[i]!.setAttribute('d', `M-6.500 -1.500H6.500L${(6.5 + h * 0.09).toFixed(1)} ${(-1.5 - h + d).toFixed(1)}L${(-6.5 - h * 0.09).toFixed(1)} ${(-1.5 - h - d).toFixed(1)}Z`); const spill = this.full[i]! < 1 && Math.abs(this.lean[i]!) > SPILL * 0.6; this.$$('drops')[i]!.innerHTML = spill ? [0, 1, 2].map((k) => `<circle cx="${-Math.sign(this.lean[i]!) * (11 + k * 3)}" cy="${-22 + k * 6}" r="${1.8 - k * 0.3}"/>`).join('') : ''; });
    const end = Math.max(this.way.end, 1.4) + 0.7; this.trace.forEach((s, i) => this.$(`g${i}`).setAttribute('d', line(s.map(([t, v]) => [-100 + (t / end) * 200, 58 - Math.max(0, v) * 0.17]))));
  }
}
customElements.define('jump-glide', JumpGlide);

const GX = (t: number) => -46 + (t / 2.2) * 150, GY = (v: number) => 48 - (clamp(v, 1100, 1800) - 1100) * 0.136;
/** A flywheel and the graph of its speed through four shots. */
abstract class Spin extends Toy {
  static lazy = true; t0 = 99; abstract curves(): { d: ReturnType<typeof fly>; color: string; name?: string }[]; abstract say_(): void;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-78 8)"><g data-ref="wheel">${put('flywheel-side', 0, 0, 0.7)}<path d="M0 -17V-24" class="hot" stroke-width="3"/></g></g><g data-ref="ball">${put('ball-purple', 0, 0, 0.13)}</g><rect x="-46" y="${GY(WANT + OK)}" width="150" height="${GY(WANT - OK) - GY(WANT + OK)}" fill="#ffec17" opacity=".16"/><path class="thin" d="M-46 50H104M-46 -52V50"/><text class="lbl start" x="-43" y="${GY(WANT + OK) - 4}">${this.t.want}</text><text class="lbl end" x="104" y="59">${this.t.time}</text><g data-ref="lines"></g>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 99 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = 99; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 > 3) return false; this.t0 += dt; this.draw(); return this.t0 < 2.3; }
  draw() {
    const cs = this.curves(), until = this.t0; this.$('lines').innerHTML = cs.map(({ d, color, name }) => { const p = d.speed.filter(([t]) => t <= until), end = p[p.length - 1]; return `<path d="${line(p.map(([t, v]) => [GX(t), GY(v)]))}" fill="none" stroke="${color}" stroke-width="2"/>${d.before.map((v, i) => { const t = 0.5 + i * 0.3; return t <= until ? `<circle cx="${GX(t)}" cy="${GY(v)}" r="3" fill="${Math.abs(v - WANT) <= OK ? color : '#ff5a3c'}"/>` : ''; }).join('')}${name && end ? `<text class="lbl end" x="104" y="${GY(end[1]) + (color === '#ffec17' ? -5 : 11)}" style="fill:${color}">${name}</text>` : ''}`; }).join('');
    const t = Math.min(until, 2.2), k = Math.floor((t - 0.5) / 0.3), u = (t - 0.5 - k * 0.3) / 0.22, fired = until < 3 && k >= 0 && k < 4 && u <= 1; this.$('ball').style.display = fired ? '' : 'none'; if (fired) at(this.$('ball'), -100 + u * 50, -20 - u * 34, u * 200); at(this.$('wheel'), 0, 0, until < 3 ? until * 900 * (cs[0]!.d.before[0]! / WANT) : 0); this.say_();
  }
}
class HoldSpeed extends Spin {
  get f() { return Number(this.value('f')) / 1e4; } get p() { return Number(this.value('p')) / 1e4; }
  curves() { return [{ d: fly(this.f, this.p), color: '#ffec17' }]; }
  say_() { const d = fly(this.f, this.p), b = d.before[0]!; this.text('fOut', this.num(this.f * 1e4)); this.text('pOut', this.num(this.p * 1e4, 0)); this.text('hits', this.t0 < 1.5 ? '…' : `${d.good} / 4`); if (this.t0 < 1.5) return; const k = !this.f && !this.p ? 'none' : b < WANT - OK ? 'low' : b > WANT + OK ? 'high' : this.p > 0.0168 ? 'wild' : d.good === 4 ? 'good' : this.p === 0 ? 'only' : 'some'; this.status(this.say(k, { n: d.good }), k === 'good' ? 'good' : 'plain'); }
}
customElements.define('hold-speed', HoldSpeed);
class FullPower extends Spin {
  curves() { return [{ d: fly(1 / TOP, 0.0006), color: '#8e8b81', name: this.t.nameWithout }, { d: fly(1 / TOP, 0.0006, Number(this.value('under'))), color: '#ffec17', name: this.t.nameWith }]; }
  say_() { const [a, b] = this.curves(); this.text('underOut', this.value('under')); const on = this.t0 >= 1.5; this.text('without', on ? `${a!.d.good} / 4` : '…'); this.text('with_', on ? `${b!.d.good} / 4` : '…'); if (on) this.status(this.t[b!.d.good === 4 ? 'good' : 'late']!, b!.d.good === 4 ? 'good' : 'plain'); }
}
customElements.define('full-power', FullPower);
