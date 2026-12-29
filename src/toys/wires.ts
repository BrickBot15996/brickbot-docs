import { Toy, clamp, holdPage, still } from '../lib/toy';
import { spot } from '../lib/spin';
import { rail } from './slides';
import { lay, put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
/** Tapped with a finger, or with Enter or space. */
const tap = (el: Element, fn: () => void) => { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.addEventListener('click', fn); el.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { e.preventDefault(); fn(); } }); };

/** name, path, colour, when the current gets there (s) */
const PATHS: [string, string, string, number][] = [['main', 'M-68 -38C-40 -44 -52 6 -76 14', '#e0364f', 0], ['feed', 'M-76 26C-46 26 -52 -16 -31 -16', '#e0364f', 0.5], ['motor', 'M-31 0C-46 60 20 58 38 46', '#e0364f', 1.1], ['servo', 'M26 -4C40 -4 44 2 56 2', '#ff9b2f', 1.3], ['sensor', 'M26 -12C44 -14 40 -40 58 -42', '#4aa3e0', 1.5]];
class TurnOn extends Toy {
  static lazy = true; on = false; t0 = 0; pick = '';
  setup() {
    this.$('scene').innerHTML = `${PATHS.map(([k, d, c]) => `<g data-ref="wire" data-k="${k}" style="cursor:pointer" aria-label="${this.t[`see_${k}`]}"><path d="${d}" fill="none" stroke="transparent" stroke-width="14"/><path d="${d}" fill="none" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><path data-ref="flow" d="${d}" fill="none" stroke="#fff" stroke-width="1.600" stroke-dasharray="3 9" stroke-linecap="round"/></g>`).join('')}${put('s-battery', -86, -36, 0.24)}<g data-ref="switch" style="cursor:pointer" aria-label="${this.t.go}">${put('s-switch', -84, 26, 0.6)}</g>${put('hub', -4, -4, 0.42)}<circle data-ref="led" cx="-4" cy="-6" r="3"/>${put('motor-side', 64, 42, 0.6)}<path data-ref="spin" d="M96 34a10 10 0 0 1 0 16" class="hot" stroke-width="2"/>${put('servo-side', 74, 2, 0.55)}${put('pinpoint', 76, -42, 0.55)}`;
    const flip = () => { this.on = !this.on; this.t0 = still.matches ? 9 : 0; this.pick = ''; this.draw(); this.wake(); }; this.$('go').addEventListener('click', flip); tap(this.$('switch'), flip); this.$$<SVGGElement>('wire').forEach((g) => tap(g, () => this.see(g.dataset.k!))); for (const [k] of PATHS) this.$(`see_${k}`).addEventListener('click', () => this.see(k)); this.draw();
  }
  see(k: string) { this.pick = k; this.draw(); }
  tick(dt: number) { if (!this.on) return false; this.t0 += dt; this.draw(); return !still.matches; }
  draw() {
    this.$$('wire').forEach((g, i) => { const [k, , , t] = PATHS[i]!; (g as SVGElement).style.opacity = this.pick && this.pick !== k ? '.3' : '1'; const f = this.$$('flow')[i]!; f.style.display = this.on && this.t0 > t ? '' : 'none'; f.setAttribute('stroke-dashoffset', String(-this.t0 * 30)); }); for (const [k] of PATHS) this.$(`see_${k}`).setAttribute('aria-pressed', String(this.pick === k)); const up = this.on && this.t0 > 1; this.$('led').style.fill = up ? '#4be08a' : '#333'; this.$('spin').style.display = this.on && this.t0 > 1.4 ? '' : 'none';
    this.status(this.t[this.pick ? `is_${this.pick}` : !this.on ? 'off' : this.t0 < 1.6 ? 'way' : 'lit']!, this.on && !this.pick && this.t0 > 1.6 ? 'good' : 'plain');
  }
}
customElements.define('turn-on', TurnOn);

/** Things that move: x, y, radius. */
const TEETH = [[-14, -14, 21], [24, 18, 12]] as const, FROM = [-52, -26], TO = [56, 40];
class FindWay extends Toy {
  static lazy = true; p: number[][] = []; finger = -1; a = 0;
  setup() {
    this.$('scene').innerHTML = `<rect x="-104" y="-58" width="208" height="116" rx="4" fill="#1c1b18"/>${put('hub', -78, -28, 0.34)}${put('motor-side', 82, 40, 0.5)}<g data-ref="g0">${put('gear-big', 0, 0, 0.55)}</g><g data-ref="g1">${put('gear-face', 0, 0, 0.6)}</g><path d="M-14 -35L24 6M-14 7L24 30" stroke="#e8e4d8" stroke-width="1.500" stroke-dasharray="2 1.500"/><circle cx="${FROM[0]}" cy="${FROM[1]}" r="4" class="hot" stroke-width="1.500"/><circle cx="${TO[0]}" cy="${TO[1]}" r="4" class="hot" stroke-width="1.500"/><path data-ref="line" fill="none" stroke="#ff9b2f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path data-ref="cut" class="bad" stroke-width="2.500"/>`;
    const svg = this.querySelector('svg')!; holdPage(svg); svg.classList.add('grab'); svg.addEventListener('pointerdown', (e) => { const q = spot(e, svg); if (Math.hypot(q.x - FROM[0]!, q.y - FROM[1]!) > 16) return this.status(this.t.start!); this.finger = e.pointerId; svg.setPointerCapture(this.finger); this.p = [FROM as number[]]; this.draw(); this.status(this.t.on!); });
    svg.addEventListener('pointermove', (e) => { if (e.pointerId !== this.finger) return; const q = spot(e, svg), l = this.p.at(-1)!; if (Math.hypot(q.x - l[0]!, q.y - l[1]!) > 2) { this.p.push([q.x, q.y]); this.draw(); this.check(); } }); for (const k of ['pointerup', 'pointercancel'] as const) svg.addEventListener(k, () => { if (this.finger >= 0) { this.finger = -1; this.status(this.t.short!); } });
    this.$('again').addEventListener('click', () => { this.p = []; this.draw(); this.status(this.t.start!); }); this.$('show').addEventListener('click', () => { this.p = [FROM as number[], [-46, -48], [50, -48], [56, -42], TO as number[]]; this.draw(); this.status(this.t.good!, 'good'); }); this.draw(); this.status(this.t.start!);
  }
  /** Distance from the last piece of the wire to what moves; the belt runs between the two wheels. */
  check() { const [x, y] = this.p.at(-1)! as [number, number], [a, b] = TEETH, t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1), d = Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])) - (a[2] + t * (b[2] - a[2])); if (d < 1) { this.finger = -1; this.$('cut').setAttribute('d', `M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`); return this.status(this.t.cut!, 'bad'); } if (Math.hypot(x - TO[0]!, y - TO[1]!) < 7) { this.finger = -1; const near = Math.min(...this.p.map(([u, v]) => Math.min(...TEETH.map(([m, n, r]) => Math.hypot(u! - m, v! - n) - r)))); this.status(this.t[near < 7 ? 'close' : 'good']!, near < 7 ? 'plain' : 'good'); } }
  tick(dt: number) { this.a += dt * 70; at(this.$('g0'), TEETH[0][0], TEETH[0][1], this.a); at(this.$('g1'), TEETH[1][0], TEETH[1][1], this.a * 1.8); return !still.matches; }
  draw() { this.$('line').setAttribute('d', this.p.length ? `M${this.p.map((q) => q.map((c) => c.toFixed(1)).join(' ')).join('L')}` : ''); this.$('cut').setAttribute('d', ''); at(this.$('g0'), TEETH[0][0], TEETH[0][1], this.a); at(this.$('g1'), TEETH[1][0], TEETH[1][1], this.a * 1.8); }
}
customElements.define('find-way', FindWay);

class TugIt extends Toy {
  static lazy = true; out = false;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-62 0) scale(-1 1)">${put('hub', 0, 0, 0.6)}</g><path data-ref="wire" fill="none" stroke="#ff9b2f" stroke-width="4" stroke-linecap="round"/><g data-ref="plug"><rect x="-10" y="-5" width="14" height="10" rx="1.500" fill="#f4f1e8" stroke="#8e8b81"/></g><g data-ref="clamp"><rect x="20" y="-20" width="16" height="12" rx="2" class="lightpart"/><circle cx="28" cy="-14" r="2.500" fill="#26251f"/></g><path data-ref="pull" class="force" stroke-width="3"/>`; this.onChange(() => { if (Number(this.value('force')) < 5) this.out = false; this.draw(); }); this.draw(); }
  draw() {
    const f = Number(this.value('force')) / 100, clamped = this.value('clamp') === 'yes'; if (clamped) this.out = false; else if (f > 0.5) this.out = true; const px = this.out ? -6 + f * 46 : -22, py = this.out ? 8 + f * 18 : -6, sag = (1 - f) * 30, end = [92, -14 + (1 - f) * 8]; at(this.$('plug'), px, py, this.out ? 24 : 0); this.$('clamp').style.display = clamped ? '' : 'none';
    this.$('wire').setAttribute('d', clamped ? `M${px} ${py}Q4 26 28 -9Q60 ${-6 + sag} ${end[0]} ${end[1]}` : `M${px} ${py}Q${(px + 92) / 2} ${(py + end[1]!) / 2 + sag} ${end[0]} ${end[1]}`); this.$('pull').setAttribute('d', f < 0.05 ? '' : `M96 ${end[1]}h${(f * 10).toFixed(1)}m-4 -4l4 4l-4 4`); this.status(this.t[f < 0.05 ? 'ask' : this.out ? 'popped' : clamped ? (f > 0.5 ? 'held' : 'calm') : 'strain']!, this.out ? 'bad' : clamped && f > 0.5 ? 'good' : 'plain');
  }
}
customElements.define('tug-it', TugIt);

class CableSlide extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<g transform="translate(-60 50) scale(.2)">${put('chassis-side', 0, -150)}</g><path class="ground" d="M-104 50H104"/><g transform="translate(-53 -14.500) rotate(90)">${rail(-3, -43, 6, 86)}</g><g data-ref="car"><g transform="translate(-53 -8.500) rotate(90)">${rail(-2, -43, 4, 86)}</g>${put('servo-side', -4, -8, 0.3)}</g><path data-ref="wire" fill="none" stroke="#ff9b2f" stroke-width="2.200" stroke-linejoin="round"/><g data-ref="more"></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const e = Number(this.value('out')) / 100, how = this.value('how'), x = -8 + e * 84; at(this.$('car'), e * 84, 0); const w = this.$('wire'), more = this.$('more'); more.innerHTML = ''; w.setAttribute('stroke-width', '2.2');
    if (how === 'loose') { const sag = 84 - e * 72; w.setAttribute('d', `M-90 -20C-70 ${-20 + sag * 0.4} ${x - 40} ${10 + sag * 0.9} ${x} -4`); if (e > 0.3 && e < 0.75) more.innerHTML = `<path class="bad" stroke-width="2" d="M${x - 34} ${24 - e * 14}l8 8m0 -8l-8 8"/>`; }
    else if (how === 'chain') { const bend = -58 + (x + 58) / 2 + 12, d = `M-60 -24H${bend}A7 7 0 0 0 ${bend} -38H${x - 4}V-14`; w.setAttribute('d', d.replaceAll('-24', '-22').replace('A7 7 0 0 0', 'A8 8 0 0 0')); more.innerHTML = `<path d="${w.getAttribute('d')}" fill="none" stroke="#3b3a35" stroke-width="7"/><path d="${w.getAttribute('d')}" fill="none" stroke="#77746a" stroke-width="7" stroke-dasharray="5 1.500" stroke-opacity=".65"/><path d="${w.getAttribute('d')}" fill="none" stroke="#ff9b2f" stroke-width="1.800"/>`; }
    else if (how === 'coil') { const n = 14, x0 = -40, l = (x - x0) / n; let d = `M${x0 - 20} -20L${x0} -24`; for (let i = 0; i < n; i++) d += `c${(l * 0.1).toFixed(2)} -9 ${(l * 0.9).toFixed(2)} -9 ${l.toFixed(2)} 0c${(-l * 0.1).toFixed(2)} 5 ${(-l * 0.5).toFixed(2)} 5 ${(-l * 0.3).toFixed(2)} 0l${(l * 0.3).toFixed(2)} 0`; w.setAttribute('d', `${d}L${x} -10`); }
    else { w.setAttribute('d', `M-72 -32H${x - 2}V-14`); more.innerHTML = `<circle cx="-78" cy="-28" r="${11}" fill="#26251f" stroke="#8e8b81" stroke-width="2"/><circle cx="-78" cy="-28" r="${(9 - e * 5).toFixed(1)}" fill="none" stroke="#ff9b2f" stroke-width="2"/><circle cx="-78" cy="-28" r="1.500" fill="#fff"/>`; }
    this.status(this.t[how === 'loose' && e > 0.3 && e < 0.75 ? 'snag' : how === 'loose' && e > 0.95 ? 'taut' : `is_${how}`]!, how === 'loose' && (e > 0.95 || (e > 0.3 && e < 0.75)) ? 'bad' : how === 'loose' ? 'plain' : 'good');
  }
}
customElements.define('cable-slide', CableSlide);

class TurnSnap extends Toy {
  static lazy = true; gone = false;
  setup() { this.$('scene').innerHTML = `<g transform="scale(.34)"><g data-ref="head">${lay('turret-top')}</g></g><circle r="5" fill="#000" stroke="#8e8b81"/><path data-ref="wire" fill="none" stroke="#ff9b2f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><rect x="-96" y="-6" width="14" height="12" rx="2" class="lightpart"/>`; this.onChange(() => this.draw()); this.$('again').addEventListener('click', () => { this.gone = false; const i = this.querySelector<HTMLInputElement>('input[type="range"]')!; i.value = '0'; this.draw(); }); this.draw(); }
  draw() {
    const a = Number(this.value('a')), left = 26 - Math.abs(a) * 0.1; if (left < 0) this.gone = true; at(this.$('head'), 0, 0, a); let d = `M-84 0C-70 ${left * 1.3} -58 ${left * 1.3} -46 0`; const turns = a / 360, n = Math.max(3, Math.round(Math.abs(a) / 12)); for (let i = 0; i <= n; i++) { const q = Math.PI + (i / n) * turns * 2 * Math.PI, r = 46 - (i / n) * 38 * Math.min(1, 0.5 + Math.abs(turns)); d += `L${(r * Math.cos(q)).toFixed(1)} ${(r * Math.sin(q)).toFixed(1)}`; } const e = Math.PI + turns * 2 * Math.PI;
    this.$('wire').setAttribute('d', this.gone ? `M-84 0Q-74 20 -66 26M${(40 * Math.cos(e)).toFixed(1)} ${(40 * Math.sin(e)).toFixed(1)}L${(8 * Math.cos(e)).toFixed(1)} ${(8 * Math.sin(e)).toFixed(1)}` : d); this.text('aOut', `${a}°`); this.text('left', this.gone ? '–' : `${this.num(Math.max(0, left))} cm`); this.status(this.t[this.gone ? 'snap' : left < 5 ? 'edge' : Math.abs(a) > 60 ? 'less' : 'ask']!, this.gone || left < 5 ? 'bad' : 'plain');
  }
}
customElements.define('turn-snap', TurnSnap);

const POINTS = [-62, -22, 2, 44, 64], PARTS = 5;
class ProbeIt extends Toy {
  static lazy = true; bad = 3; known = new Map<number, boolean>();
  setup() {
    this.$('scene').innerHTML = `<path d="M-74 0H92" stroke="#e0364f" stroke-width="4"/>${put('s-battery', -90, -8, 0.2)}${put('s-switch', -42, 0, 0.46)}<g>${put('s-pdb', -10, 0, 0.42)}</g>${put('hub', 24, 0, 0.2)}<rect x="50" y="-6" width="9" height="12" rx="1.500" fill="#f4f1e8" stroke="#8e8b81"/>${put('motor-side', 88, 0, 0.4)}${POINTS.map((x, i) => `<g data-ref="pt" transform="translate(${x} 26)" style="cursor:pointer" aria-label="${this.t.point} ${i + 1}"><path d="M0 -24V-7" stroke="var(--ink-3)" stroke-width="1"/><circle r="12" class="hit"/><circle r="7" fill="#111210" stroke="var(--yellow)" stroke-width="1.500"/><text class="lbl" y="2.600" style="fill:var(--ink);font-weight:800">${i + 1}</text></g>`).join('')}<rect x="-34" y="-56" width="68" height="26" rx="4" class="lightpart"/><rect x="-29" y="-52" width="58" height="18" rx="2" fill="#b9c9a6"/><text class="lbl big" data-ref="volt" y="-38" style="fill:#14180d;font-variant-numeric:tabular-nums"></text>`;
    this.$$('pt').forEach((g, i) => tap(g, () => this.probe(i))); this.$('again').addEventListener('click', () => { this.bad = (this.bad * 3 + 1) % PARTS || 2; this.known.clear(); this.draw(); this.text('volt', '–'); this.status(this.t.ask!); }); this.text('volt', '–'); this.status(this.t.ask!); this.draw();
  }
  probe(i: number) { const ok = i < this.bad; this.known.set(i, ok); this.text('volt', ok ? '12.6 V' : '0.0 V'); this.draw(); const last = Math.max(-1, ...[...this.known].filter(([, v]) => v).map(([k]) => k)), first = Math.min(PARTS, ...[...this.known].filter(([, v]) => !v).map(([k]) => k)), all = this.known.size; if (first - last === 1) return this.status(this.say(all <= 3 ? 'found' : 'slow', { p: this.t[`p${first}`]!, n: all }), 'good'); this.status(this.t[ok ? 'live' : 'dead']!); }
  draw() { this.$$('pt').forEach((g, i) => { const c = g.children[2] as SVGElement, v = this.known.get(i); c.style.fill = v === undefined ? '' : v ? '#2f8f57' : '#a02a3c'; }); }
}
customElements.define('probe-it', ProbeIt);
