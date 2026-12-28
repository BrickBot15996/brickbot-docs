import { Toy, still } from '../lib/toy';
import { put } from '../lib/shots';
import { MATCH, clean, cycles, practised, rebuilt, trip, weeks } from '../lib/better';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const PIECES = ['there', 'grab', 'back', 'shoot'], TONES = ['#8e8b81', '#ff9b2f', '#5d5b54', '#ffec17'];

class CycleTime extends Toy {
  setup() { this.$('scene').innerHTML = `<g data-ref="bar"></g><g data-ref="all"></g><text class="lbl start" x="-104" y="24" style="fill:var(--ink)">${this.t.match}</text>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const p = PIECES.map((k) => Number(this.value(k))), { one, n, more } = cycles(p), u = 208 / 24; let x = -104;
    this.$('bar').innerHTML = p.map((s, i) => { const w = s * u, o = `<rect x="${x + 0.5}" y="-34" width="${w - 1}" height="26" rx="2" fill="${TONES[i]}"/>${w > 24 ? `<text class="lbl" x="${x + w / 2}" y="-18" style="fill:${i % 2 ? '#111' : '#fff'};font-weight:800">${this.num(s)} s</text>` : ''}`; x += w; return o; }).join('');
    let out = ''; for (let c = 0; c <= n; c++) { let t = c * one; p.forEach((s, i) => { const a = Math.min(t, MATCH), b = Math.min(t + s, MATCH); if (b > a) out += `<rect x="${-104 + (a / MATCH) * 208}" y="30" width="${((b - a) / MATCH) * 208 - 0.3}" height="16" fill="${TONES[i]}" opacity="${c === n ? 0.25 : 1}"/>`; t += s; }); if (c < n) out += `<text class="lbl" x="${-104 + (((c + 0.5) * one) / MATCH) * 208}" y="56">${c + 1}</text>`; } this.$('all').innerHTML = out;
    for (const k of PIECES) this.text(`${k}Out`, `${this.num(Number(this.value(k)))} s`); this.text('one', `${this.num(one)} s`); this.text('n', String(n)); const long = PIECES[p.indexOf(Math.max(...p))]!; this.status(this.say(more <= 1.05 ? 'near' : 'far', { s: this.num(Math.ceil(more * 10) / 10), n: n + 1, k: this.t[`${long}_it`]! }), more <= 1.05 ? 'good' : 'plain');
  }
}
customElements.define('cycle-time', CycleTime);

/** What each change does to the score on its own. */
const DID: Record<string, number> = { rubber: 5, hood: -2, speed: 0 };
class WhatHelped extends Toy {
  static lazy = true; rows: string[][] = [];
  setup() { this.rows = [[], Object.keys(DID)]; this.$('go').addEventListener('click', () => { const on = Object.keys(DID).filter((k) => this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked), key = on.join(); if (!this.rows.some((r) => r.join() === key)) this.rows.push(on); this.draw(key); }); this.$('again').addEventListener('click', () => { this.rows.length = 2; this.draw(); }); this.draw(); }
  draw(key?: string) {
    const sum = (r: string[]) => r.reduce((n, k) => n + DID[k]!, 20); this.$('scene').innerHTML = this.rows.map((r, i) => `<g transform="translate(0 ${-50 + i * 15})" opacity="${key === undefined || r.join() === key ? 1 : 0.6}"><text class="lbl start" x="-104" y="8" style="fill:var(--ink)">${r.length === 0 ? this.t.old : r.length === 3 ? this.t.all : r.map((k) => this.t[k]).join(' + ')}</text><rect x="0" width="${sum(r) * 3.2}" height="10" rx="1.500" fill="${sum(r) > 20 ? '#ffec17' : '#8e8b81'}"/><text class="lbl start" x="${sum(r) * 3.2 + 4}" y="8" style="fill:var(--ink);font-weight:800">${sum(r)}</text></g>`).join('');
    const alone = Object.keys(DID).filter((k) => this.rows.some((r) => r.length === 1 && r[0] === k)), r = key?.split(',').filter(Boolean) ?? []; if (alone.length === 3) return this.status(this.t.done!, 'good'); this.status(key === undefined ? this.t.ask! : r.length === 1 ? this.t[`only_${r[0]}`]! : r.length === 2 ? this.t.two! : this.t.known!);
  }
}
customElements.define('what-helped', WhatHelped);

class ThreeWeeks extends Toy {
  static lazy = true;
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const d = Number(this.value('build')), w = weeks(d), bars: [string, number][] = [['robot', w.robot / 1.25], ['driver', w.driver], ['works', w.works]];
    this.$('scene').innerHTML = Array.from({ length: 21 }, (_, i) => `<rect x="${-104 + (i % 21) * 9.95}" y="-46" width="8.600" height="14" rx="1.500" fill="${i < d ? '#ff9b2f' : '#ffec17'}"/>`).join('') + `<text class="lbl start" x="-104" y="-22">${this.t.days}</text>` + bars.map(([k, v], i) => `<g transform="translate(0 ${-10 + i * 16})"><text class="lbl start" x="-104" y="8" style="fill:var(--ink)">${this.t[k]}</text><rect x="-30" width="134" height="10" rx="2" class="solidpart" opacity=".4"/><rect x="-30" width="${134 * v}" height="10" rx="2" fill="#c9c5b8"/></g>`).join('');
    this.text('buildOut', String(d)); this.text('score', String(Math.round(w.score * 100))); this.status(this.t[d === 0 ? 'none' : d < 9 ? 'few' : d < 19 ? 'much' : 'all']!, d === 0 ? 'plain' : d < 9 ? 'good' : 'bad');
  }
}
customElements.define('three-weeks', ThreeWeeks);

class NinetyFive extends Toy {
  setup() { this.$('scene').innerHTML = Array.from({ length: 100 }, (_, i) => `<rect data-ref="m" x="${-104 + (i % 20) * 10.5}" y="${-28 + Math.floor(i / 20) * 12}" width="8.500" height="9" rx="1.500"/>`).join(''); this.onChange(() => this.draw()); this.draw(); }
  draw() { const n = Number(this.value('n')), p = Number(this.value('p')), c = clean(n, p); this.$$('m').forEach((m, i) => { m.style.fill = i < c ? '#ffec17' : '#a02a3c'; }); this.text('nOut', String(n)); this.text('pOut', `${p}%`); this.text('clean', this.say('of', { n: c })); this.status(this.t[p === 100 ? 'perfect' : c >= 85 ? 'fine' : c >= 50 ? 'half' : 'low']!, c >= 85 ? 'good' : c < 50 ? 'bad' : 'plain'); }
}
customElements.define('ninety-five', NinetyFive);

const FAR = 3, LIGHT = 10;
class RaceSelf extends Toy {
  t0 = -1;
  setup() { this.$('scene').innerHTML = `${[-22, 24].map((y, i) => `<path class="thin" d="M-104 ${y + 21}H104"/><g data-ref="bot">${put('bot-top', 0, 0, 0.085)}</g><text class="lbl start" data-ref="kg" x="-104" y="${y + 3}" style="fill:var(--ink)"></text>`).join('')}<path class="hot" stroke-width="1.500" stroke-dasharray="3 3" d="M104 -44V45"/>`; this.onChange(() => { this.t0 = -1; this.draw(); }); this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 5; }
  draw() {
    const kg = Number(this.value('kg')), ms = [LIGHT, kg], end = ms.map((m) => trip(m, FAR).s), gap = end[1]! - end[0]!; ms.forEach((m, i) => { at(this.$$('bot')[i]!, -58 + (this.t0 < 0 ? 0 : trip(m, FAR, this.t0).x / FAR) * 143, i ? 24 : -22, 90); this.$$('kg')[i]!.textContent = `${m} kg`; });
    const over = this.t0 > Math.max(...end); this.text('kgOut', `${kg} kg`); this.text('gap', over ? `${this.num(Math.abs(gap) < 0.05 ? 0 : Math.abs(gap), 2)} s` : '–'); this.status(!over ? this.t[this.t0 < 0 ? 'ask' : 'run']! : Math.abs(gap) < 0.05 ? this.t.same! : this.say(gap > 0 ? 'heavy' : 'light', { s: this.num(Math.abs(gap) * 40, 0) }), over && gap > 0.05 ? 'bad' : 'plain');
  }
}
customElements.define('race-self', RaceSelf);

/** Grams saved, where on the side view, and whether something breaks. */
const CUTS: Record<string, [number, number, number, boolean?]> = { pockets: [120, 0, -60], screws: [60, -146, -140], brackets: [50, 110, -170], cables: [30, 70, -110], gearbox: [90, 146, -210, true], axles: [70, -74, -20, true] };
class LoseGrams extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `${put('chassis-side', 0, -144, 1)}${Object.values(CUTS).map(([, x, y], i) => `<g data-ref="dot" transform="translate(${x} ${y})"><circle r="17" stroke="#000" stroke-width="3"/><text class="lbl" y="7" style="font-size:20px;font-weight:800;fill:#111">${i + 1}</text></g>`).join('')}`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const on = Object.keys(CUTS).filter((k) => this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked), g = on.reduce((n, k) => n + CUTS[k]![0], 0), bad = on.filter((k) => CUTS[k]![3]); this.$$('dot').forEach((d, i) => { const k = Object.keys(CUTS)[i]!; (d.firstElementChild as SVGElement).style.fill = !on.includes(k) ? '#c9c5b8' : CUTS[k]![3] ? '#ff6b7d' : '#ffec17'; }); this.text('sum', `${g} g`); this.status(bad.length ? this.t[`no_${bad[0]}`]! : this.t[g >= 200 ? 'good' : g ? 'more' : 'ask']!, bad.length ? 'bad' : g >= 200 ? 'good' : 'plain'); }
}
customElements.define('lose-grams', LoseGrams);

class PracticeCurve extends Toy {
  X = (h: number) => -92 + h * 4.8; Y = (s: number) => 44 - (s - 3) * 7;
  setup() { const line = (f: (h: number) => number, c: string, dash = '') => `<path d="M${Array.from({ length: 81 }, (_, i) => `${this.X(i / 2).toFixed(1)} ${this.Y(f(i / 2)).toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-width="2.500" ${dash}/>`; this.$('scene').innerHTML = `<path class="thin" d="M-92 -46V44H104"/>${[5, 10, 15].map((s) => `<text class="lbl end" x="-98" y="${this.Y(s) + 2.5}">${s}</text>`).join('')}<text class="lbl start" x="-88" y="-45">${this.t.axis}</text>${line(rebuilt, '#ff9b2f', 'stroke-dasharray="5 3"')}${line(practised, '#ffec17')}<path data-ref="now" class="thin"/><circle data-ref="b" r="4" fill="#ff9b2f"/><circle data-ref="a" r="4" fill="#ffec17"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const h = Number(this.value('h')), a = practised(h), b = rebuilt(h); this.$('now').setAttribute('d', `M${this.X(h)} -40V44`); at(this.$('a'), this.X(h), this.Y(a)); at(this.$('b'), this.X(h), this.Y(b)); this.text('hOut', String(h)); this.text('drive', `${this.num(a)} s`); this.text('make', `${this.num(b)} s`); this.status(this.t[h === 0 ? 'ask' : h < 20 ? 'first' : a < b ? 'catch' : 'late']!, h > 0 && a < b ? 'good' : 'plain'); }
}
customElements.define('practice-curve', PracticeCurve);

const DRILLS: Record<string, [path: string, marks: [number, number][], secs: number]> = {
  stop: ['M-44 0H36', [[36, 0]], 2.2], eight: ['M0 0C22 -40 50 -30 50 0S22 40 0 0S-50 -30 -50 0S-22 40 0 0', [[-28, 0], [28, 0]], 6], fetch: ['M-42 38C-42 0 0 -8 38 -38', [[-42, 38], [38, -38]], 2.6], call: ['M0 40L-38 -34L0 40L0 -38L0 40L38 -34L0 40', [[-38, -34], [0, -38], [38, -34]], 8] };
class FieldDrill extends Toy {
  static lazy = true; t0 = 0;
  setup() { this.$('scene').innerHTML = `<rect x="-60" y="-60" width="120" height="120" fill="#26251f" stroke="#55524a"/><path class="thin" opacity=".5" d="${[-40, -20, 0, 20, 40].map((v) => `M${v} -60V60M-60 ${v}H60`).join('')}"/><g data-ref="marks"></g><path data-ref="path" fill="none" stroke="#ffec17" stroke-width="1.200" stroke-dasharray="3 3"/><g data-ref="bot">${put('bot-top', 0, 0, 0.05)}</g>`; this.onChange(() => { this.t0 = 0; this.set(); }); this.set(); }
  set() { const k = this.value('drill'), [d, m] = DRILLS[k]!; this.$('path').setAttribute('d', d); this.$('marks').innerHTML = m.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#ff9b2f" stroke-width="2"/>`).join(''); this.status(this.t[`is_${k}`]!); this.draw(); }
  tick(dt: number) { this.t0 += dt; this.draw(); return !still.matches; }
  draw() {
    const k = this.value('drill'), secs = DRILLS[k]![2], p = this.$('path') as unknown as SVGPathElement, len = p.getTotalLength(), loop = k === 'eight' || k === 'call', c = this.t0 / secs, back = !loop && Math.floor(c) % 2 === 1, f = c % 1, e = k === 'eight' ? f : k === 'call' ? (Math.floor(f * 6) + ease((f * 6) % 1)) / 6 : ease(f), s = len * (back ? 1 - e : e), q = p.getPointAtLength(s);
    let a = 0; if (k === 'eight') { const n = p.getPointAtLength(Math.min(len, s + 1)), o = p.getPointAtLength(Math.max(0, s - 1)); a = (Math.atan2(n.y - o.y, n.x - o.x) * 180) / Math.PI + 90; } else if (k === 'stop') a = 90; else if (k === 'fetch') a = 45; at(this.$('bot'), q.x, q.y, a);
  }
}
const ease = (f: number) => f * f * (3 - 2 * f);
customElements.define('field-drill', FieldDrill);
