import { Toy, clamp, holdPage, still } from '../lib/toy';
import { lay } from '../lib/shots';
import { spot } from '../lib/spin';
import { fitCurve, onCurve } from '../lib/fit';
import { LIMIT, aim, bearing, wrap } from '../lib/turret';
import { fit } from './hardware';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const ray = (a: number, r: number) => `${(Math.cos((a * Math.PI) / 180) * r).toFixed(1)} ${(-Math.sin((a * Math.PI) / 180) * r).toFixed(1)}`;
/** The robot from above looking along 0°, and its turret shooting along 0°. In CAD the turret stands turned, so 213° sets it straight. */
const robot = (k: number) => `<g data-ref="bot"><g transform="rotate(90) scale(${k})">${lay('chassis-top')}${lay('intake-top')}</g></g><g data-ref="gun"><g transform="rotate(213) scale(${k})">${lay('turret-top')}</g><path d="M0 0H${190 * k}M${165 * k} ${-22 * k}L${195 * k} 0L${165 * k} ${22 * k}" class="hot" stroke-width="2" fill="none"/></g>`;
const goal = (t: Record<string, string>) => `<circle r="7" fill="none" class="hot" stroke-width="2"/><circle r="2.500" fill="#ffec17"/><text class="lbl start" x="11" y="3">${t.goal}</text>`;

class KeepLooking extends Toy {
  static lazy = true; x = -40; y = -22;
  setup() {
    this.$('scene').innerHTML = `<rect x="-106" y="-64" width="212" height="128" rx="3" fill="#26251f"/><path class="thin" opacity=".5" d="M-71 -64V64M-36 -64V64M0 -64V64M36 -64V64M71 -64V64M-106 -32H106M-106 0H106M-106 32H106"/><path data-ref="look" stroke="#ffec17" stroke-width="1" stroke-dasharray="3 3"/><g transform="translate(20 -40)">${goal(this.t)}</g><g data-ref="grab" class="grab" tabindex="0" role="application" aria-label="${this.t.bot}">${robot(0.115)}</g>`;
    const g = this.$('grab'); let id = -1; holdPage(g); const set = (x: number, y: number, say = true) => { this.x = clamp(x, -82, 82); this.y = clamp(y, -42, 42); this.draw(); if (say) this.status(this.t.moved!); };
    g.addEventListener('pointerdown', (e) => { id = e.pointerId; g.setPointerCapture(id); e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (e.pointerId === id) { const p = spot(e, g); set(p.x, -p.y); } }); for (const k of ['pointerup', 'pointercancel'] as const) g.addEventListener(k, () => { id = -1; });
    g.addEventListener('keydown', (e) => { const d = { ArrowRight: [5, 0], ArrowLeft: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (d) { e.preventDefault(); set(this.x + d[0]!, this.y + d[1]!); } }); this.onChange(() => { this.draw(); this.status(this.t.turned!); }); this.draw(); this.status(this.t.ask!);
  }
  draw() { const h = Number(this.value('heading')), a = bearing(this.x, this.y, 20, 40); at(this.$('grab'), this.x, -this.y); at(this.$('bot'), 0, 0, -h); at(this.$('gun'), 0, 0, -a); this.$('look').setAttribute('d', `M${this.x} ${-this.y}L20 -40`); this.text('headingOut', `${h}°`); this.text('target', `${Math.round(a)}°`); this.text('robot', `${h}°`); this.text('turret', `${Math.round(wrap(a - h))}°`); }
}
customElements.define('keep-looking', KeepLooking);

class SaveWires extends Toy {
  static lazy = true; now = 0; spin = 0; swing = 0;
  setup() {
    const arc = (a: number, b: number, r: number) => `M${ray(a, r)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} 0 ${ray(b, r)}`;
    this.$('scene').innerHTML = `<g transform="translate(0 -62)">${goal(this.t)}</g><g transform="translate(0 14)"><g data-ref="ring"><path d="${arc(45, 315, 46)}" fill="none" stroke="#8e8b81" stroke-width="2.500"/><path d="${arc(-45, 45, 46)}" fill="none" stroke="#ff5a3c" stroke-width="3.500"/></g>${robot(0.15)}</g>`;
    this.$('spin').addEventListener('click', () => { if (still.matches) return; this.spin = 360; this.wake(); }); this.onChange(() => { this.spin = 0; this.draw(); this.wake(); }); this.now = this.plan.angle; this.draw();
  }
  get h() { return Number(this.value('heading')); }
  get plan() { return aim(90, this.h); }
  tick(dt: number) {
    if (this.spin > 0) { const d = Math.min(this.spin, dt * 55); this.spin -= d; const r = this.querySelector<HTMLInputElement>('input[type="range"]')!; this.turned = (this.turned + d) % 360; r.value = String(Math.round(this.turned / 5) * 5); } else this.turned = this.h;
    const go = this.goal_ - this.now; if (Math.abs(go) > 60) this.swing = 1; this.now += clamp(go, -dt * 320, dt * 320); this.swing = Math.abs(go) < 2 ? 0 : this.swing; this.draw(); return this.spin > 0 || Math.abs(go) > 0.1;
  }
  turned = 270;
  get goal_() { return aim(90, this.spin > 0 ? this.turned : this.h).angle; }
  draw() {
    const h = this.spin > 0 ? this.turned : this.h, p = aim(90, h); at(this.$('bot'), 0, 0, -h); at(this.$('ring'), 0, 0, -h); at(this.$('gun'), 0, 0, -(h + 180 + this.now)); this.text('headingOut', `${Math.round(h)}°`); this.text('want', `${Math.round(p.want)}°`); this.text('turret', `${Math.round(this.now)}°`);
    this.lines(...(p.free ? [3, 4] : [5, 6])); this.status(this.t[this.swing ? 'swing' : p.free ? 'free' : 'wait']!, this.swing || p.free ? 'plain' : 'bad');
  }
}
customElements.define('save-wires', SaveWires);

const SHOTS: [number, number][] = [[30, 1210], [50, 1325], [70, 1450], [90, 1560], [110, 1690]], GX = (x: number) => -84 + ((x - 20) / 100) * 184, GY = (v: number) => 42 - ((v - 1000) / 900) * 92, TRUE = fitCurve(SHOTS);
class TestShots extends Toy {
  static lazy = true; p = SHOTS.map((s) => [...s] as [number, number]);
  setup() {
    const line = (c: readonly number[]) => `M${Array.from({ length: 41 }, (_, i) => 20 + i * 2.5).map((x) => `${GX(x).toFixed(1)} ${GY(onCurve(c, x)).toFixed(1)}`).join('L')}`; this.$('scene').innerHTML = `<path class="thin" d="M-84 -52V44H102"/>${[1000, 1300, 1600, 1900].map((v) => `<text class="lbl end" x="-88" y="${GY(v) + 2.500}">${v}</text>`).join('')}${[30, 50, 70, 90, 110].map((v) => `<text class="lbl" x="${GX(v)}" y="53">${v}</text>`).join('')}<text class="lbl start" x="-80" y="-48">${this.t.speed}</text><text class="lbl end" x="102" y="38">${this.t.dist}</text><path d="${line(TRUE)}" fill="none" stroke="#8e8b81" stroke-width="1.300" stroke-dasharray="3 3"/><path data-ref="curve" class="hot" stroke-width="2.200" fill="none"/>${SHOTS.map(([x], i) => `<g data-ref="dot" class="grab" tabindex="0" role="slider" aria-orientation="vertical" aria-valuemin="1000" aria-valuemax="1900" aria-label="${this.say('shot', { x })}"><circle r="11" fill="transparent"/><g transform="scale(.9)">${fit('ball-purple', 12)}</g><circle data-ref="mark" r="7.500" fill="none" stroke="#ff5a3c" stroke-width="1.800"/></g>`).join('')}`;
    this.line = line; this.$$('dot').forEach((g, i) => { let id = -1; holdPage(g); const set = (v: number) => { this.p[i]![1] = clamp(Math.round(v / 10) * 10, 1000, 1900); this.draw(); }; g.addEventListener('pointerdown', (e) => { id = e.pointerId; g.setPointerCapture(id); e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(1000 + ((42 - spot(e, g).y) / 92) * 900); }); for (const k of ['pointerup', 'pointercancel'] as const) g.addEventListener(k, () => { id = -1; }); g.addEventListener('keydown', (e) => { const d = { ArrowUp: 20, ArrowDown: -20 }[e.key]; if (d) { e.preventDefault(); set(this.p[i]![1] + d); } }); });
    this.$('bad').addEventListener('click', () => { this.p = SHOTS.map((s) => [...s] as [number, number]); this.p[3]![1] = 1180; this.draw(); }); this.$('reset').addEventListener('click', () => { this.p = SHOTS.map((s) => [...s] as [number, number]); this.draw(); }); this.draw();
  }
  line!: (c: readonly number[]) => string;
  draw() { const c = fitCurve(this.p), off = [30, 50, 70, 90, 110].some((x) => Math.abs(onCurve(c, x) - onCurve(TRUE, x)) > 40); this.$('curve').setAttribute('d', this.line(c)); this.p.forEach(([x, v], i) => { const g = this.$$('dot')[i]!; at(g, GX(x), GY(v)); g.setAttribute('aria-valuenow', String(v)); this.$$('mark')[i]!.style.display = Math.abs(v - SHOTS[i]![1]) > 80 ? '' : 'none'; }); this.status(this.t[off ? 'off' : 'good']!, off ? 'bad' : 'good'); }
}
customElements.define('test-shots', TestShots);

const GUILTY = ['wiring', 'code', 'mech'];
class ThreeSuspects extends Toy {
  n = 0; asked = new Set<number>();
  setup() {
    this.$('scene').innerHTML = `<g transform="translate(-66 -4)">${fit('hub', 56)}</g><g transform="translate(4 -4)">${fit('motor-side', 50)}</g><g transform="translate(74 -4)">${fit('gecko-face', 50)}</g><path d="M-37 -4H-22M30 -4H48" stroke="#ffec17" stroke-width="2" stroke-dasharray="3 3"/><text class="lbl start" data-ref="name" x="-104" y="-33"></text>`;
    [0, 1, 2, 3].forEach((q) => this.$(`q${q}`).addEventListener('click', () => { this.asked.add(q); this.$(`q${q}`).setAttribute('aria-pressed', 'true'); this.status([...this.asked].map((k) => this.t[`a${this.n}${k}`]).join(' ')); }));
    for (const k of ['code', 'wiring', 'mech']) this.$(k).addEventListener('click', () => { if (this.asked.size < 2) return this.status(this.t.few!); const ok = GUILTY[this.n] === k; this.status(ok ? this.t[`right${this.n}`]! : this.t.no!, ok ? 'good' : 'bad'); }); this.$('again').addEventListener('click', () => { this.n = (this.n + 1) % 3; this.reset(); }); this.reset();
  }
  reset() { this.asked.clear(); [0, 1, 2, 3].forEach((q) => this.$(`q${q}`).setAttribute('aria-pressed', 'false')); this.text('name', this.say('case', { n: `${this.n + 1} / 3` })); this.status(this.t.ask!); }
}
customElements.define('three-suspects', ThreeSuspects);
