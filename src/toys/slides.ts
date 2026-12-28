import { Toy, clamp, still } from '../lib/toy';
import { put } from '../lib/shots';
import { MOTORS, pull } from '../lib/motor';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
export const rail = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="url(#alu)"/><path d="M${x + w / 2} ${y + 3}V${y + h - 3}" stroke="#000" stroke-opacity=".25" stroke-width="1.400" stroke-dasharray="1.200 5"/>`;
export const ALU = '<defs><linearGradient id="alu"><stop offset="0" stop-color="#8f8d86"/><stop offset=".3" stop-color="#e4e2da"/><stop offset=".7" stop-color="#b4b1a8"/><stop offset="1" stop-color="#6f6c64"/></linearGradient></defs>';
const wheel = (x: number, y: number, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#26251f" stroke="#8e8b81" stroke-width="1.200"/><circle cx="${x}" cy="${y}" r=".9" fill="#8e8b81"/>`;
const LEN = 62, STEP = 40; // drawn length of a rail, and how far each one can go
/** Three rails, the second and third move. `u` from 0 to 1 over both. One string: from the spool over the top of each rail to the foot of the next. */
class PullString extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `${ALU}<path class="ground" d="M-70 58H70"/>${rail(-19, 58 - LEN, 9, LEN)}<g data-ref="s1">${rail(-5, 58 - LEN, 9, LEN)}</g><g data-ref="s2">${rail(9, 58 - LEN, 9, LEN)}<rect x="8" y="${58 - LEN - 7}" width="34" height="6" rx="1.500" class="lightpart"/><g transform="translate(34 ${58 - LEN - 17})">${put('ball-purple', 0, 0, 0.15)}</g></g><path data-ref="string" fill="none" stroke="var(--yellow)" stroke-width="1.200" stroke-linejoin="round"/><g data-ref="wheels"></g><g transform="translate(-42 46)"><g data-ref="spool">${put('gear-face', 0, 0, 0.42)}<path d="M0 -3V-7" class="hot" stroke-width="1.500"/></g></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const v = Number(this.value('pull')) / 100, a = clamp(v * 2, 0, 1) * STEP, b = clamp(v * 2 - 1, 0, 1) * STEP, top0 = 58 - LEN + 5, foot = 54, foot1 = foot - a, top1 = top0 - a, foot2 = foot - a - b; at(this.$('s1'), 0, -a); at(this.$('s2'), 0, -a - b); at(this.$('spool').parentElement!, -42, 46); at(this.$('spool'), 0, 0, v * 720);
    // spool → top of the fixed rail → foot of the second → top of the second → foot of the third, where it is tied
    this.$('string').setAttribute('d', `M-42 37.500L-14.500 ${top0}L-7.500 ${foot1}L-0.500 ${top1}L6.500 ${foot1 - 2}L6.500 ${foot2}L10 ${foot2}`); this.$('wheels').innerHTML = wheel(-14.5, top0) + wheel(-7, foot1) + wheel(-0.5, top1) + `<circle cx="10.500" cy="${foot2}" r="1.800" fill="var(--yellow)"/>`;
    this.text('out', `${Math.round(v * 80)} cm`); this.status(this.t[v < 0.02 ? 'down' : v < 0.5 ? 'first' : v < 0.98 ? 'second' : 'up']!, v >= 0.98 ? 'good' : 'plain');
  }
}
customElements.define('pull-string', PullString);

/** The pulleys in the order the string visits them: [x, y, name]. */
const ROUTE: [number, number, string][] = [[-62, 46, 'spool'], [-38, -34, 'top0'], [-22, 46, 'foot1'], [0, -34, 'top1'], [16, 46, 'foot2'], [38, -34, 'top2'], [54, 46, 'end']];
class NextPulley extends Toy {
  static lazy = true; n = 1;
  setup() {
    this.$('scene').innerHTML = `${ALU}${[-34, 4, 42].map((x, i) => `${rail(x, -46, 9, 104)}<text class="lbl" x="${x + 4.5}" y="-51">${this.t[`rail${i}`]}</text>`).join('')}<path data-ref="string" fill="none" stroke="var(--yellow)" stroke-width="2"/><path data-ref="wrong" class="bad" stroke-width="2" stroke-dasharray="4 3"/>${ROUTE.map(([x, y, k], i) => `<g data-ref="p" data-i="${i}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${this.t[k]}" style="cursor:pointer"><circle r="11" class="hit"/>${k === 'end' ? '<circle r="4" class="fillhot"/>' : wheel(0, 0, k === 'spool' ? 9 : 6)}</g>`).join('')}`;
    this.$$('p').forEach((g) => { const go = () => this.tap(Number((g as unknown as HTMLElement).dataset.i)); g.addEventListener('click', go); g.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { e.preventDefault(); go(); } }); }); this.$('again').addEventListener('click', () => { this.n = 1; this.draw(); this.status(this.t.ask!); }); this.draw(); this.status(this.t.ask!);
  }
  tap(i: number) {
    if (i < this.n) return; const [x0, y0] = ROUTE[this.n - 1]!, [x, y] = ROUTE[i]!; if (i !== this.n) { this.$('wrong').setAttribute('d', `M${x0} ${y0}L${x} ${y}`); return this.status(this.t[Math.abs(y - y0) < 5 ? 'flat' : 'skip']!, 'bad'); }
    this.n++; this.draw(); this.status(this.t[this.n === ROUTE.length ? 'done' : y < 0 ? 'over' : 'under']!, this.n === ROUTE.length ? 'good' : 'plain');
  }
  draw() { this.$('wrong').setAttribute('d', ''); this.$('string').setAttribute('d', `M${ROUTE.slice(0, this.n).map(([x, y]) => `${x} ${y}`).join('L')}`); }
}
customElements.define('next-pulley', NextPulley);

class UpDown extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `${ALU}<path class="ground" d="M-90 58H90"/>${rail(-5, -50, 10, 108)}${wheel(0, -46, 5)}${wheel(24, 52, 4)}<path data-ref="up" class="hot" stroke-width="1.500"/><path data-ref="down" fill="none" stroke="#b98cff" stroke-width="1.500"/><g data-ref="car"><rect x="-13" y="-8" width="26" height="16" rx="3" class="lightpart"/></g><g transform="translate(-62 34)"><g data-ref="spin"><circle data-ref="s2" fill="none" stroke="#b98cff" stroke-width="3"/><circle data-ref="s1" fill="#3a3933" stroke="var(--yellow)" stroke-width="3"/><path d="M0 0V-9" stroke="#f4f1e8" stroke-width="2"/></g></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const h = Number(this.value('h')) / 100, d2 = Number(this.value('d')), r1 = 10, r2 = d2 / 4, wound = h * 78, given = (wound * r2) / r1, slack = given - wound, y = 36 - wound; at(this.$('car'), 0, y); at(this.$('spin'), 0, 0, (wound / r1) * 57.3); this.$('s1').setAttribute('r', String(r1)); this.$('s2').setAttribute('r', String(r2 + 3)); this.text('dOut', `${d2} mm`);
    this.$('up').setAttribute('d', `M-62 ${34 - r1}L-5 -46A5 5 0 0 1 0 -51V${y - 8}`); const sag = clamp(slack, 0, 40); this.$('down').setAttribute('d', `M-62 ${37 + r2}Q-20 ${60 + sag * 0.9} 24 56A4 4 0 0 0 28 52Q${30 + sag * 0.9} ${(52 + y) / 2} 13 ${y + 4}`); this.$('down').style.stroke = slack < -3 ? 'var(--alarm)' : '#b98cff';
    this.status(this.t[Math.abs(slack) < 3 ? (h > 0.05 ? 'good' : 'start') : slack > 0 ? 'slack' : 'tight']!, Math.abs(slack) < 3 ? 'good' : 'bad');
  }
}
customElements.define('up-down', UpDown);

class BeatClock extends Toy {
  static lazy = true; t0 = 9; best = Infinity;
  setup() { this.$('scene').innerHTML = `${ALU}<path class="ground" d="M-90 58H90"/>${rail(-19, 58 - LEN, 9, LEN)}<g data-ref="s1">${rail(-5, 58 - LEN, 9, LEN)}</g><g data-ref="s2">${rail(9, 58 - LEN, 9, LEN)}<rect x="8" y="${58 - LEN - 7}" width="34" height="6" rx="1.500" class="lightpart"/></g><g transform="translate(-60 40)">${put('motor-side', 0, 0, 0.42)}</g><text class="lbl big" x="70" y="4" data-ref="clock"></text>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.show(); this.wake(); }); this.onChange(() => this.plan()); this.plan(); }
  run() { const m = MOTORS.find(([r]) => r === Number(this.value('rpm')))!; return pull(...m, 5, 80, Number(this.value('mm')), Number(this.value('n')), 0.3); }
  plan() { this.t0 = -1; this.text('mmOut', `${this.value('mm')} mm`); this.show(); this.status(this.t.ask!); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.show(); return this.t0 < Math.min(this.run().seconds, 2.5); }
  show() {
    const r = this.run(), s = r.seconds, v = this.t0 < 0 ? 0 : r.stuck ? 0.02 : clamp(this.t0 / s, 0, 1); at(this.$('s1'), 0, -clamp(v * 2, 0, 1) * STEP); at(this.$('s2'), 0, -v * 2 * STEP); this.text('clock', this.t0 < 0 ? '0.00' : this.num(Math.min(this.t0, s, 9), 2)); if (this.t0 < 0) return;
    if (r.stuck && this.t0 > 0.6) this.status(this.t.stall!, 'bad'); else if (v === 1) this.status(this.say(s < 1 && r.load < 0.6 ? 'win' : s < 1 ? 'edge' : 'late', { s: this.num(s, 2), l: Math.round(r.load * 100) }), s < 1 && r.load < 0.6 ? 'good' : 'bad'); else this.status('…');
  }
}
customElements.define('beat-clock', BeatClock);

/** A slide reaching out sideways: it sags more the further it goes, and less with more overlap. */
class ReachOut extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<defs><linearGradient id="alv" x2="0" y2="1"><stop offset="0" stop-color="#8f8d86"/><stop offset=".3" stop-color="#e4e2da"/><stop offset="1" stop-color="#6f6c64"/></linearGradient></defs><path class="ground" d="M-104 50H104"/><g transform="translate(-72 50) scale(.17)">${put('chassis-side', 0, -150)}</g><path class="thin" stroke-dasharray="3 3" d="M-50 -2H100"/>${[0, 1, 2].map((i) => `<g data-ref="s"><rect x="0" y="${i * 4 - 6}" width="62" height="5" rx="1" fill="url(#alv)"/></g>`).join('')}<g data-ref="tip">${put('s-roller', 0, 4, 0.3)}</g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const e = Number(this.value('out')) / 100, over = Number(this.value('over')), free = 62 - over * 0.62, reach = free * 2 * e, play = 0.9 / Math.max(6, 62 - free * e), a1 = play * e * 260, a2 = a1 + play * e * 420; let x = -96, y = 0; const g = this.$$('s');
    at(g[0]!, x, y); const r1 = (a1 * Math.PI) / 180, r2 = (a2 * Math.PI) / 180; const x1 = x + free * e, y1 = y; at(g[1]!, x1, y1, a1); const x2 = x1 + free * e * Math.cos(r1), y2 = y1 + free * e * Math.sin(r1); at(g[2]!, x2, y2, a2); at(this.$('tip'), x2 + 62 * Math.cos(r2), y2 + 62 * Math.sin(r2)); const sag = y2 + 62 * Math.sin(r2);
    this.text('overOut', `${over}%`); this.text('reach', `${Math.round(reach * 0.8)} cm`); this.text('sag', `${Math.round(sag * 1.2)} mm`); this.$('sag').toggleAttribute('data-bad', sag > 14); this.status(this.t[e < 0.5 ? 'more' : sag > 34 ? 'floor' : sag > 14 ? 'sags' : over > 55 ? 'short' : 'good']!, e < 0.5 ? 'plain' : sag > 14 ? 'bad' : over > 55 ? 'plain' : 'good');
  }
}
customElements.define('reach-out', ReachOut);

class InOut extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<defs><linearGradient id="alv" x2="0" y2="1"><stop offset="0" stop-color="#8f8d86"/><stop offset=".3" stop-color="#e4e2da"/><stop offset="1" stop-color="#6f6c64"/></linearGradient></defs><rect x="-70" y="-14" width="86" height="7" rx="1" fill="url(#alv)"/><g data-ref="car"><rect x="-70" y="6" width="86" height="7" rx="1" fill="url(#alv)"/></g><path data-ref="out" class="hot" stroke-width="1.600"/><path data-ref="back" fill="none" stroke="#b98cff" stroke-width="1.600"/>${wheel(12, -10.5, 4)}${wheel(-66, -10.5, 4)}<g transform="translate(-92 26)"><g data-ref="spool">${put('gear-face', 0, 0, 0.55)}<path d="M0 -4V-9" class="hot" stroke-width="2"/></g></g><circle data-ref="k1" r="2.600" class="fillhot"/><circle data-ref="k2" r="2.600" fill="#b98cff"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const e = Number(this.value('out')) / 100, x = e * 62; at(this.$('car'), x, 0); at(this.$('spool'), 0, 0, e * 520); const a = -66 + x, b = 12 + x; at(this.$('k1'), a, 9.5); at(this.$('k2'), b, 9.5); this.$('out').setAttribute('d', `M-92 15L-60 -18H12A7 7 0 0 1 12 -4L${a} 9.500`); this.$('back').setAttribute('d', `M-84 34L-70 -6A5 5 0 0 1 -62 -7L${b} 9.500`); this.status(this.t[e < 0.03 ? 'in' : e > 0.97 ? 'full' : 'mid']!); }
}
customElements.define('in-out', InOut);
