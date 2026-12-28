import { Toy, clamp, holdPage, still } from '../lib/toy';
import { cubic, type Pt } from '../lib/bezier';
import { spot } from '../lib/spin';
import { fit } from './hardware';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const RAD = Math.PI / 180, ease = (t: number) => t * t * (3 - 2 * t);
/** The robot from above, looking along +x at 0°. */
const bot = (size: number) => `<g transform="rotate(90)">${fit('bot-top', size)}<path d="M0 ${-size * 0.6}V${-size * 0.86}M${-size * 0.12} ${-size * 0.74}L0 ${-size * 0.88}L${size * 0.12} ${-size * 0.74}" class="hot" stroke-width="1.500" fill="none"/></g>`;
/** The field: 144 inches, our garden corner at the bottom left. */
const X = (x: number) => x - 72, Y = (y: number) => 72 - y;
const floor = (marks = true) => `<rect x="-72" y="-72" width="144" height="144" rx="2" fill="#26251f"/><path class="thin" opacity=".6" d="${[24, 48, 72, 96, 120].map((v) => `M${X(v)} -72V72M-72 ${Y(v)}H72`).join('')}"/><rect x="${X(47.3)}" y="${Y(91.5)}" width="49.400" height="39" rx="2" fill="#3a3933"/>${marks ? [0, 24, 48, 72, 96, 120, 144].map((v) => `<text class="lbl" style="font-size:5px" x="${X(v)}" y="78">${v}</text><text class="lbl end" style="font-size:5px" x="-74" y="${Y(v) + 1.8}">${v}</text>`).join('') : ''}`;

class DeadWheels extends Toy {
  static lazy = true; x = 0; y = 0; fwd = 0; side = 0;
  setup() {
    this.$('scene').innerHTML = `<rect x="-106" y="-60" width="140" height="120" rx="3" fill="#26251f"/><path class="thin" opacity=".5" d="M-82 -60V60M-58 -60V60M-34 -60V60M-10 -60V60M14 -60V60M-106 -36H34M-106 -12H34M-106 12H34M-106 36H34"/><g data-ref="bot" class="grab" tabindex="0" role="application" aria-label="${this.t.robot}">${bot(26)}</g>${[-32, 26].map((y, i) => `<g transform="translate(58 ${y})">${fit('pod', 30)}</g><g transform="translate(88 ${y})"><g data-ref="wheel"><circle r="13" fill="#1c1b18" stroke="#8e8b81" stroke-width="2"/><path d="M0 -12V0" class="hot" stroke-width="2.500"/></g></g><text class="lbl" x="74" y="${y + 24}">${this.t[i ? 'side' : 'fwd']}</text>`).join('')}`;
    const g = this.$('bot'); let id = -1, px = 0, py = 0; holdPage(g); g.addEventListener('pointerdown', (e) => { id = e.pointerId; g.setPointerCapture(id); const p = spot(e, g); px = p.x; py = p.y; e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const p = spot(e, g); this.push(p.x - px, py - p.y); px = p.x; py = p.y; }); for (const k of ['pointerup', 'pointercancel'] as const) g.addEventListener(k, () => { id = -1; });
    g.addEventListener('keydown', (e) => { const d = { ArrowRight: [4, 0], ArrowLeft: [-4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (d) { e.preventDefault(); this.push(d[0]!, d[1]!); } });
    this.$('zero').addEventListener('click', () => { this.x = this.y = this.fwd = this.side = 0; this.draw(); this.status(this.t.ask!); }); this.onChange(() => { this.draw(); this.status(this.t.turned!); }); this.draw(); this.status(this.t.ask!);
  }
  push(dx: number, dy: number) {
    const nx = clamp(this.x + dx, -52, 52), ny = clamp(this.y + dy, -42, 42), h = Number(this.value('turn')) * RAD; dx = nx - this.x; dy = ny - this.y; this.x = nx; this.y = ny; const f = dx * Math.cos(h) + dy * Math.sin(h), s = dy * Math.cos(h) - dx * Math.sin(h); this.fwd += f; this.side += s; this.draw();
    if (Math.hypot(dx, dy) > 0.5) this.status(this.t[Math.abs(s) < Math.abs(f) * 0.3 ? 'isFwd' : Math.abs(f) < Math.abs(s) * 0.3 ? 'isSide' : 'isBoth']!);
  }
  draw() { const a = Number(this.value('turn')); at(this.$('bot'), -36 + this.x, -this.y, -a); [this.fwd, this.side].forEach((v, i) => at(this.$$('wheel')[i]!, 0, 0, v * 12)); this.text('turnOut', `${a}°`); for (const k of ['fwd', 'side', 'x', 'y'] as const) this.$$(k).pop()!.textContent = `${this.num(this[k] + 0)} in`; this.text('h', `${a % 360}°`); }
}
customElements.define('dead-wheels', DeadWheels);

type Pose = [x: number, y: number, h: number];
const POSES: Pose[] = [[36, 24, 90], [24, 108, 0], [108, 36, 180], [120, 108, 270], [24, 60, 45], [84, 24, 135]];
class FindPose extends Toy {
  static lazy = true; pose: Pose = [72, 24, 0]; n = 0; reading = false; answer = 0;
  setup() {
    this.$('scene').innerHTML = `${floor()}<g data-ref="bot" class="grab" tabindex="0" role="application" aria-label="${this.t.robot}">${bot(16)}</g>`; const g = this.$('bot'); let id = -1; holdPage(g);
    const set = (x: number, y: number) => { if (this.reading) return; this.pose = [clamp(Math.round(x), 8, 136), clamp(Math.round(y), 8, 136), this.pose[2]]; this.draw(); }; g.addEventListener('pointerdown', (e) => { id = e.pointerId; g.setPointerCapture(id); e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (e.pointerId === id) { const p = spot(e, g); set(p.x + 72, 72 - p.y); } }); for (const k of ['pointerup', 'pointercancel'] as const) g.addEventListener(k, () => { id = -1; });
    g.addEventListener('keydown', (e) => { const d = { ArrowRight: [4, 0], ArrowLeft: [-4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (d) { e.preventDefault(); set(this.pose[0] + d[0]!, this.pose[1] + d[1]!); } });
    this.onChange(() => { if (!this.reading) this.pose[2] = Number(this.value('turn')); this.draw(); }); this.$('check').addEventListener('click', () => this.check()); [0, 1, 2].forEach((i) => this.$(`c${i}`).addEventListener('click', () => this.pick(i))); this.mode(false); this.ask('place');
  }
  get goal() { return POSES[this.n % POSES.length]!; }
  ask(key: string) { const [x, y, h] = this.goal; this.status(this.say(key, { x, y, h }), key === 'right' ? 'good' : 'plain'); }
  mode(reading: boolean) {
    this.reading = reading; const input = this.querySelector<HTMLInputElement>('input[type="range"]')!; input.disabled = reading; this.$('check').parentElement!.hidden = reading; this.$('c0').parentElement!.hidden = !reading;
    if (reading) { const [x, y, h] = (this.pose = [...this.goal]); this.answer = this.n % 3; const wrong = [`${y}, ${x}, ${h}°`, `${x}, ${y}, ${(h + 180) % 360}°`]; [0, 1, 2].forEach((i) => this.text(`c${i}`, i === this.answer ? `${x}, ${y}, ${h}°` : wrong.pop()!)); }
    this.draw();
  }
  check() { const [x, y, h] = this.pose, [tx, ty, th] = this.goal; if (Math.hypot(x - tx, y - ty) <= 4 && h === th) { this.n++; this.mode(true); this.status(this.t.placed!, 'good'); } else this.status(this.say('near', { x, y, a: h, tx, ty, h: th })); }
  pick(i: number) { if (i !== this.answer) return this.status(this.t.wrong!, 'bad'); this.n++; this.pose = [72, 24, Number(this.value('turn'))]; this.mode(false); this.ask('right'); }
  draw() { const [x, y, h] = this.pose; at(this.$('bot'), X(x), Y(y), -h); this.text('turnOut', this.reading ? '?' : `${h}°`); }
}
customElements.define('find-pose', FindPose);

const RESET: Pose = [9.55, 6.69, 180], SPOT: Pose = [30, 40, 60];
class DriftReset extends Toy {
  static lazy = true; n = 0; off: Pt = { x: 0, y: 0 }; at_: Pt = { x: SPOT[0], y: SPOT[1] }; h = SPOT[2]; path: Pose[] = []; t0 = 0; next = '';
  setup() {
    this.$('scene').innerHTML = `${floor(false)}<g data-ref="ghost"><rect x="-8.500" y="-8.500" width="17" height="17" rx="2" fill="none" stroke="#4aa3e0" stroke-width="1.500" stroke-dasharray="3 2"/><path d="M0 0H12" stroke="#4aa3e0" stroke-width="1.500"/></g><g data-ref="bot">${bot(16)}</g><text class="lbl" data-ref="name" style="fill:#4aa3e0;font-size:6px"></text>`;
    this.$('cycle').addEventListener('click', () => this.go([[120, 24, 0], [110, 110, 90], SPOT], 'cycle')); this.$('corner').addEventListener('click', () => this.go([RESET], 'corner')); this.$('anywhere').addEventListener('click', () => { if (this.path.length) return; this.off = { x: RESET[0] - this.at_.x, y: RESET[1] - this.at_.y }; this.draw(); this.tell(); }); this.draw(); this.status(this.t.ask!);
  }
  get error() { return Math.hypot(this.off.x, this.off.y); }
  go(path: Pose[], after: string) { if (this.path.length) return; if (still.matches) { const [x, y, h] = path[path.length - 1]!; this.at_ = { x, y }; this.h = h; this.end(after); return; } this.path = path; this.next = after; this.t0 = 0; this.wake(); }
  end(after: string) { if (after === 'cycle') { this.n++; this.off = { x: this.off.x + 0.42, y: this.off.y + 0.27 }; } else { this.off = { x: 0, y: 0 }; this.n = 0; } this.draw(); if (after === 'corner') this.status(this.t.good!, 'good'); else this.tell(); }
  tell() { const e = this.error; this.status(this.t[e > 15 ? 'bad' : e > 3.4 ? 'miss' : e > 1.6 ? 'grows' : 'fine']!, e > 3.4 ? 'bad' : 'plain'); }
  from: Pose = SPOT;
  tick(dt: number) {
    const to = this.path[0]; if (!to) return false; if (!this.t0) this.from = [this.at_.x, this.at_.y, this.h]; this.t0 += dt * 1.8; const u = ease(clamp(this.t0, 0, 1)), [x, y, h] = this.from, turn = ((to[2] - h + 540) % 360) - 180; this.at_ = { x: x + (to[0] - x) * u, y: y + (to[1] - y) * u }; this.h = h + turn * u;
    if (this.t0 >= 1) { this.t0 = 0; this.path = this.path.slice(1); if (!this.path.length) this.end(this.next); } this.draw(); return this.path.length > 0;
  }
  draw() { at(this.$('bot'), X(this.at_.x), Y(this.at_.y), -this.h); const gx = X(this.at_.x + this.off.x), gy = Y(this.at_.y + this.off.y); at(this.$('ghost'), gx, gy, -this.h); const n = this.$('name'); n.textContent = this.error > 1.6 ? this.t.thinks! : ''; n.setAttribute('x', String(clamp(gx, -48, 48))); n.setAttribute('y', String(gy - 14)); this.text('cycles', String(this.n)); this.text('error', `${this.num(this.error)} in`); }
}
customElements.define('drift-reset', DriftReset);

const BEND: [Pt, Pt, Pt, Pt] = [{ x: -22, y: -28 }, { x: 34, y: -30 }, { x: -34, y: 14 }, { x: 20, y: 28 }];
class ThreeTurns extends Toy {
  static lazy = true; u = 0; on = false;
  setup() { const p = BEND.map((q) => `${q.x} ${-q.y}`); this.$('scene').innerHTML = ['constant', 'linear', 'tangent'].map((k, i) => `<g transform="translate(${-73 + i * 73} 4)"><rect x="-34" y="-42" width="68" height="86" rx="3" fill="#26251f"/><path d="M${p[0]}C${p[1]} ${p[2]} ${p[3]}" fill="none" stroke="#8e8b81" stroke-width="1.300" stroke-dasharray="3 3"/><g data-ref="bot">${bot(17)}</g><text class="lbl" y="-46" style="fill:var(--ink)">${this.t[k]}</text></g>`).join(''); this.$('go').addEventListener('click', () => { this.u = still.matches ? 1 : 0; this.on = !still.matches; this.draw(); if (!this.on) this.status(this.t.done!); this.wake(); }); this.draw(); this.status(this.t.ask!); }
  tick(dt: number) { if (!this.on) return false; this.u = Math.min(1, this.u + dt / 3.2); this.draw(); if (this.u >= 1) { this.on = false; this.status(this.t.done!); } return this.on; }
  draw() { const s = ease(this.u), p = cubic(BEND, s), t = p.angle / RAD; [90, 180 * s, t].forEach((h, i) => at(this.$$('bot')[i]!, p.x, -p.y, -h)); }
}
customElements.define('three-turns', ThreeTurns);

/** Places from GAME.md: the start, the garden in our corner, and the parking spot. */
const START: Pose = [40, 6.69, 0], CORNER: Pose = [9.55, 6.69, 180], BACK: Pose = [30, 24, 60], PARK: Pose = [14, 104, 90], GARDEN = [9.8, 7, 4.2, 1.4], TIP = 9.55;
interface Part { key: string; time: number; to?: Pose; via?: Pt; shoots?: boolean }
class BuildAuto extends Toy {
  static lazy = true; t0 = -1; got = [false, false, false, false]; pose: Pose = START;
  setup() {
    this.$('scene').innerHTML = `${floor(false)}<circle cx="${X(59.25)}" cy="${Y(58.6)}" r="5" fill="none" class="hot" stroke-width="1.500"/><rect x="-72" y="${Y(120)}" width="11" height="24" fill="#4aa3e0" opacity=".35"/>${GARDEN.map((x) => `<g data-ref="ball" transform="translate(${X(x)} ${Y(6.69)})">${fit('ball-purple', 3.4)}</g>`).join('')}<g data-ref="bot">${bot(16)}</g><g data-ref="shots"></g><g data-ref="bar"></g>`;
    this.$('go').addEventListener('click', () => { if (!this.parts.length) return this.status(this.t.none!); this.t0 = 0; this.got = [false, false, false, false]; this.pose = START; if (still.matches) { while (this.t0 < this.total) this.step(0.02); this.done(); } else { this.status(this.t.playing!); this.wake(); } }); this.onChange(() => { this.t0 = -1; this.got = [false, false, false, false]; this.pose = START; this.draw(); this.status(this.t.ask!); }); this.draw(); this.status(this.t.ask!);
  }
  on(k: string) { return this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked; }
  get parts(): Part[] { return [...(this.on('shoot') ? [{ key: 'tShoot', time: 3.5, shoots: true }] : []), ...(this.on('fetch') ? [{ key: 'tFetch', time: 2.6, to: CORNER }, { key: 'tBack', time: 1.8, to: BACK }, { key: 'tShoot', time: 2, shoots: true }] : []), ...(this.on('park') ? [{ key: 'tPark', time: 3.2, to: PARK, via: { x: 18, y: 50 } }] : [])]; }
  get total() { return this.parts.reduce((s, p) => s + p.time, 0); }
  /** Follow the parts up to now; the intake only collects after its start point on the way to the garden. */
  step(dt: number) {
    this.t0 = Math.min(this.total, this.t0 + dt); let t = this.t0, from: Pose = START; this.pose = START;
    for (const p of this.parts) {
      const raw = clamp(t / p.time, 0, 1), u = ease(raw); if (p.to) { const [x, y, h] = from, [a, b, c] = p.to, v = p.via, turn = ((c - h + 540) % 360) - 180, k = p.key === 'tFetch' ? Math.min(1, u * 1.9) : u, w = 1 - u; this.pose = [v ? w * w * x + 2 * w * u * v.x + u * u * a : x + (a - x) * u, v ? w * w * y + 2 * w * u * v.y + u * u * b : y + (b - y) * u, h + turn * k]; if (p.key === 'tFetch' && t < p.time + dt) GARDEN.forEach((g, i) => { if (u * 100 >= Number(this.value('start')) && Number(this.value('start')) < 100 && Math.abs(this.pose[0] - TIP - g) < 1.8 && k >= 1) this.got[i] = true; }); from = p.to; } t -= p.time; if (t <= 0) break;
    }
    this.draw();
  }
  get balls() { return (this.on('shoot') ? 4 : 0) + this.got.filter(Boolean).length; }
  done() { const n = 4 - this.got.filter(Boolean).length, s = Number(this.value('start')); if (!this.on('fetch')) this.status(this.t.simple!); else if (n) this.status(this.say('late', { n }), 'bad'); else this.status(this.t[s < 40 ? 'early' : 'good']!, s < 40 ? 'plain' : 'good'); }
  tick(dt: number) { if (this.t0 < 0 || this.t0 >= this.total) return false; this.step(dt * 1.2); if (this.t0 >= this.total) { this.done(); return false; } return true; }
  draw() {
    const [x, y, h] = this.pose, now = Math.max(0, this.t0); at(this.$('bot'), X(x), Y(y), -h); this.got.forEach((g, i) => { this.$$('ball')[i]!.style.display = g ? 'none' : ''; }); this.text('startOut', `${this.value('start')}%`); this.text('time', `${this.num(this.total)} / 30 s`); this.text('balls', this.t0 >= this.total && this.t0 > 0 ? String(this.balls) : '–');
    let s = 0, shots = ''; const W = 144 / 30; this.$('bar').innerHTML = `<rect x="-72" y="78" width="144" height="9" rx="2" fill="#26251f"/>${this.parts.map((p) => { const a = s, on = this.t0 >= 0 && now >= a && now < a + p.time; if (on && p.shoots) for (let i = 0; i < (a < 1 ? 4 : this.got.filter(Boolean).length); i++) { const u = (now - a - p.time * 0.35 - i * 0.3) / 0.5; if (u > 0 && u < 1) shots += `<g transform="translate(${X(x + (59.25 - x) * u)} ${Y(y + (58.6 - y) * u)}) scale(${1 + Math.sin(u * Math.PI) * 0.7})">${fit('ball-purple', 3.4)}</g>`; } s += p.time; return `<rect x="${-72 + a * W}" y="78" width="${p.time * W - 0.8}" height="9" rx="1.500" fill="${on ? '#ffec17' : '#55524a'}"/>${p.time > 2.2 ? `<text class="lbl" style="font-size:4.500px;fill:${on ? '#111' : '#fff'}" x="${-72 + (a + p.time / 2) * W}" y="84">${this.t[p.key]}</text>` : ''}`; }).join('')}${this.t0 >= 0 ? `<path d="M${-72 + now * W} 76V89" stroke="#fff" stroke-width="1"/>` : ''}`; this.$('shots').innerHTML = shots;
  }
}
customElements.define('build-auto', BuildAuto);
