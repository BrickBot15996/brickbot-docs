import { Toy, clamp, still } from '../lib/toy';
import { box, lay, put } from '../lib/shots';
import { WHEEL, shoot } from '../lib/flywheel';
import { fitCurve, onCurve } from '../lib/fit';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const M = 46, FROM = 0.5, RIM = 1; // drawn units per metre; heights in metres
class LaunchIt extends Toy {
  static lazy = true; far = 2.4; t0 = -1; v = 0; streak = 0; old = '';
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 60H104"/><g transform="translate(-78 60) scale(.06)">${lay('bot-side')}</g><path data-ref="old" fill="none" stroke="var(--ink-3)" stroke-width="1" stroke-dasharray="2 3"/><path data-ref="arc" class="hot" stroke-width="1.500"/><g data-ref="goal"><path d="M0 ${-RIM * M}V0M18 ${-RIM * M - 13}V0" stroke="#55524a" stroke-width="3"/><path d="M-1 ${-RIM * M}H19" stroke="var(--yellow)" stroke-width="2.500"/></g><path data-ref="aim" class="force" stroke-width="2.500"/><g data-ref="ball">${put('ball-purple', 0, 0, 0.055)}</g>`; this.$('go').addEventListener('click', () => { if (this.t0 >= 0 && this.t0 < 9) return; this.old = this.$('arc').getAttribute('d') ?? ''; this.v = Number(this.value('v')) / 10 * (1 + (Math.random() - 0.5) * 0.012); this.t0 = 0; this.wake(); if (still.matches) { this.t0 = 8; this.wake(); } }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  spot(t: number) { const a = (Number(this.value('a')) * Math.PI) / 180; return [this.v * Math.cos(a) * t, FROM + this.v * Math.sin(a) * t - 4.905 * t * t] as const; }
  tick(dt: number) {
    if (this.t0 < 0 || this.t0 > 9) return false; const before = this.t0; this.t0 += dt; let end = '';
    for (let t = before; t <= this.t0; t += 0.004) { const [x, y] = this.spot(t), [px, py] = this.spot(Math.max(0, t - 0.004)); if (py > RIM && y <= RIM && x > this.far && x < this.far + 18 / M) end = 'in'; else if (px < this.far + 18 / M && x >= this.far + 18 / M && y < RIM + 0.28 && y > 0) end = 'back'; else if (px < this.far && x >= this.far && y < RIM && y > 0) end = 'front'; else if (y <= 0) end = x < this.far ? 'short' : 'long'; else if (x > 4.6) end = 'long'; if (end) { this.t0 = t; break; } }
    this.draw(); if (!end) return true; const [x, y] = this.spot(this.t0); at(this.$('ball'), -78 + x * M, 60 - y * M); this.t0 = 99; if (end === 'in') this.streak++; else this.streak = 0; this.status(this.say(end === 'in' ? (this.streak >= 3 ? 'three' : 'in') : end, { n: this.streak }), end === 'in' ? 'good' : 'bad'); if (end === 'in') { this.far = [2.4, 1.7, 3.1][this.streak % 3]!; setTimeout(() => { this.t0 = -1; this.draw(true); }, 900); } return false;
  }
  draw(quiet = false) {
    const a = (Number(this.value('a')) * Math.PI) / 180, v = Number(this.value('v')) / 10; if (this.t0 < 0) this.v = v; this.text('vOut', `${this.num(v)} m/s`); this.text('aOut', `${this.value('a')}°`); at(this.$('goal'), -78 + this.far * M, 60); const x0 = -78, y0 = 60 - FROM * M; this.$('aim').setAttribute('d', `M${x0} ${y0}l${(Math.cos(a) * 14).toFixed(1)} ${(-Math.sin(a) * 14).toFixed(1)}`);
    let d = ''; if (this.t0 >= 0) for (let t = 0; t <= this.t0; t += 0.02) { const [x, y] = this.spot(t); d += `${d ? 'L' : 'M'}${(x0 + x * M).toFixed(1)} ${(60 - y * M).toFixed(1)}`; } this.$('arc').setAttribute('d', d); this.$('old').setAttribute('d', this.old); const [x, y] = this.spot(Math.max(0, this.t0)); at(this.$('ball'), x0 + x * M, 60 - y * M); if (this.t0 < 0 && !quiet) this.status(this.say('ask', { n: this.streak }));
  }
}
customElements.define('launch-it', LaunchIt);

class FourShots extends Toy {
  static lazy = true; t0 = 99;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-74 -8)"><g data-ref="wheel">${put('flywheel-side', 0, 0, 0.72)}<path d="M0 -17V-25" class="hot" stroke-width="3"/></g></g><path class="thin" d="M-30 40H104M-30 -44V40"/><path d="M-30 -26.600H104" stroke="var(--ink-3)" stroke-dasharray="3 3"/><text class="lbl start" x="-29" y="-39">${this.t.want}</text><text class="lbl end" x="104" y="50">${this.t.time}</text><path data-ref="line" class="hot" stroke-width="2"/><g data-ref="dots"></g>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 99 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = 99; this.draw(); }); this.draw(); }
  run() { return shoot(WHEEL[this.value('mass') as keyof typeof WHEEL], this.value('drive') === 'full' ? 2.8 : 1.2, 5.2, 0.25, 4, 7.6); }
  tick(dt: number) { this.t0 += dt; this.draw(); return this.t0 < 2.6; }
  draw() {
    const { speed, before } = this.run(), from = 4.9, seen = speed.filter(([t]) => t >= from && t <= from + this.t0), X = (t: number) => -30 + ((t - from) / 2.6) * 134, Y = (v: number) => 40 - ((v - 0.2) / 0.8) * 73; this.$('line').setAttribute('d', `M${seen.map(([t, v]) => `${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join('L') || '-30 -33'}`); this.$('dots').innerHTML = before.map((v, i) => (5.2 + i * 0.25 <= from + this.t0 ? `<circle cx="${X(5.2 + i * 0.25)}" cy="${Y(v)}" r="3.400" ${v > 0.93 ? 'fill="var(--yellow)"' : 'fill="var(--alarm)"'}/>` : '')).join(''); at(this.$('wheel'), 0, 0, this.t0 * 700);
    const hits = before.filter((v) => v > 0.93).length; if (this.t0 > 1.2) this.status(this.say(hits === 4 ? 'all' : 'some', { n: hits, v: Math.round(before[3]! * 100) }), hits === 4 ? 'good' : 'bad'); else this.status('…');
  }
}
customElements.define('four-shots', FourShots);

const LAYERS = ['ring', 'base', 'motors', 'flywheel', 'hood'] as const, LIFT = [58, 18, -10, -42, -96];
class TurretOpen extends Toy {
  static lazy = true; on = '';
  setup() {
    const [x, y, w, h] = box('turret-corner'), k = 0.44; this.$('scene').innerHTML = `<g transform="translate(${(-(x + w / 2) * k).toFixed(1)} ${(-(y + h / 2) * k).toFixed(1)}) scale(${k})">${LAYERS.map((l) => `<g data-ref="part" data-part="${l}" class="layer">${lay(`turret-${l}`)}</g>`).join('')}</g>`;
    this.onChange(() => this.draw()); this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-part], [data-ref^="see_"]'); if (!b) return; const p = b.dataset.part ?? b.dataset.ref!.slice(4); this.on = this.on === p ? '' : p; this.draw(); }); this.draw();
  }
  draw() { const v = Number(this.value('open')) / 100; this.$$<SVGGElement>('part').forEach((g, i) => { g.setAttribute('transform', `translate(0 ${(LIFT[i]! * v * 1.3).toFixed(1)})`); g.style.opacity = this.on && g.dataset.part !== this.on ? '0.22' : '1'; }); for (const l of LAYERS) this.$(`see_${l}`).setAttribute('aria-pressed', String(l === this.on)); this.status(this.t[this.on ? `is_${this.on}` : 'ask']!); }
}
customElements.define('turret-open', TurretOpen);

const TRUE = [980, 268, -14] as const, X = (m: number) => -84 + ((m - 1) / 3) * 180, Y = (r: number) => 44 - ((r - 1100) / 900) * 88;
/** `data-bad` lets you add one shot that went wrong. */
class DrawCurve extends Toy {
  shots: [number, number, boolean][] = [];
  setup() { this.$('scene').innerHTML = `<path class="thin" d="M-84 -48V44H98"/><text class="lbl start" x="-81" y="-43">${this.t.rpm}</text><text class="lbl end" x="98" y="54">${this.t.dist}</text><path data-ref="band" fill="var(--yellow)" opacity=".1"/><path data-ref="curve" class="hot" stroke-width="2"/><g data-ref="dots"></g><path data-ref="here" stroke="var(--ink-3)" stroke-dasharray="3 3"/>`; this.onChange(() => this.draw()); this.$('go').addEventListener('click', () => this.add(false)); this.$('bad').addEventListener('click', () => this.add(true)); this.$('clear').addEventListener('click', () => { this.shots = []; this.draw(); }); this.draw(); }
  add(bad: boolean) { const m = Number(this.value('m')) / 10; this.shots = this.shots.filter(([x]) => x !== m); this.shots.push([m, onCurve(TRUE, m) + (bad ? -330 : ((m * 37) % 1 - 0.5) * 44), bad]); this.draw(); }
  draw() {
    const m = Number(this.value('m')) / 10, n = this.shots.length, wide = Math.max(...this.shots.map(([x]) => x)) - Math.min(...this.shots.map(([x]) => x)); this.text('mOut', `${this.num(m)} m`); this.$('here').setAttribute('d', `M${X(m)} -44V44`); this.$('dots').innerHTML = this.shots.map(([x, y, b]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="${b ? 'var(--alarm)' : '#f4f1e8'}"/>`).join('');
    const c = n >= 3 ? fitCurve(this.shots.map(([x, y]) => [x, y])) : null, pts = Array.from({ length: 31 }, (_, i) => 1 + i / 10); this.$('curve').setAttribute('d', c ? `M${pts.map((x) => `${X(x).toFixed(1)} ${clamp(Y(onCurve(c, x)), -60, 60).toFixed(1)}`).join('L')}` : ''); this.$('band').setAttribute('d', `M${pts.map((x) => `${X(x)} ${Y(onCurve(TRUE, x) + 50)}`).join('L')}L${pts.toReversed().map((x) => `${X(x)} ${Y(onCurve(TRUE, x) - 50)}`).join('L')}Z`);
    const worst = c ? Math.max(...pts.map((x) => Math.abs(onCurve(c, x) - onCurve(TRUE, x)))) : 0, bad = this.shots.some(([, , b]) => b); this.text('says', c ? `${Math.round(onCurve(c, m) / 10) * 10}` : '–'); this.status(!n ? this.t.ask! : !c ? this.say('more', { n: 3 - n }) : this.t[bad ? 'ruined' : worst > 50 ? (wide < 1.6 ? 'narrow' : 'off') : 'good']!, !c ? 'plain' : bad || worst > 50 ? 'bad' : 'good');
  }
}
customElements.define('draw-curve', DrawCurve);

class RipCable extends Toy {
  static lazy = true; turret = 0; to = 0;
  setup() { this.$('scene').innerHTML = `<circle r="52" class="thin" stroke-dasharray="3 5"/><g>${put('ball-green', 0, 0, 0.1)}<circle r="10" class="hot" stroke-width="1.500"/></g><g data-ref="bot"><g transform="scale(.092)">${lay('chassis-top')}</g><g data-ref="head"><g transform="rotate(-57.200) scale(.092)">${lay('turret-top')}</g></g><path data-ref="cable" fill="none" stroke="#ff9b2f" stroke-width="1.800"/></g><path data-ref="line" class="hot" stroke-width="1" stroke-dasharray="2 3"/>`; this.onChange(() => { this.draw(); this.wake(); }); this.draw(true); }
  tick(dt: number) { const d = this.to - this.turret; this.turret += clamp(d, -420 * dt, 420 * dt); if (still.matches) this.turret = this.to; this.draw(); return Math.abs(this.to - this.turret) > 0.5; }
  draw(now = false) {
    const v = Number(this.value('round')), a = (v * Math.PI) / 180, x = 52 * Math.sin(a), y = 52 * Math.cos(a), want = -v, max = Number(this.value('limit')); // the robot keeps facing up, so the turret has to follow the target all the way round
    let t = want; while (t > max) t -= 360; while (t < -max) t += 360; if (Math.abs(t - this.to) > 200 && Math.abs(this.to + (((want - this.to) % 360) + 540) % 360 - 180) <= max) t = this.to + ((((want - this.to) % 360) + 540) % 360) - 180; const jump = Math.abs(t - this.turret) > 90; this.to = t; if (now) this.turret = t;
    at(this.$('bot'), x, y); at(this.$('head'), 0, 0, this.turret); const turns = this.turret / 360; let d = 'M0 14'; for (let i = 0; i <= 24; i++) { const q = (i / 24) * turns * 2 * Math.PI + Math.PI, r = 14 - (i / 24) * 7; d += `L${(Math.sin(q) * -r).toFixed(1)} ${(-Math.cos(q) * r).toFixed(1)}`; } this.$('cable').setAttribute('d', d); const h = ((this.turret) * Math.PI) / 180; this.$('line').setAttribute('d', `M${x} ${y}l${Math.sin(h) * 40} ${-Math.cos(h) * 40}`);
    this.text('angle', `${Math.round(this.turret)}°`); this.text('limitOut', `±${max}°`); this.status(this.t[jump ? 'swing' : Math.abs(this.turret) > max - 25 ? 'close' : 'fine']!, jump ? 'bad' : 'plain');
  }
}
customElements.define('rip-cable', RipCable);
