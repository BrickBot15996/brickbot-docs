import { Toy, clamp, still } from '../lib/toy';
import { put } from '../lib/shots';
import { stick } from '../lib/stick';
import { fieldToRobot } from '../lib/mecanum';
import { BALL, FLOOR, bee, beeTop, way } from './bee';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);

/** ROBOT.md 3.2. After four balls the intake never starts again on its own. */
const NEXT: Record<string, Record<string, string>> = { OFF: { run: 'IN', back: 'OUT' }, IN: { run: 'OFF', back: 'OUT', fourth: 'FULL' }, FULL: { back: 'OUT', shot: 'OFF' }, OUT: { back: 'OFF', run: 'IN' } };
const PLACE: Record<string, [number, number]> = { OFF: [-74, 0], IN: [0, -36], FULL: [74, 0], OUT: [0, 36] };
class IntakeMachine extends Toy {
  now = 'OFF'; x = -74; y = 0;
  setup() {
    const arrows = Object.entries(NEXT).flatMap(([a, to]) => Object.values(to).map((b) => { const [x, y] = PLACE[a]!, [u, v] = PLACE[b]!, l = Math.hypot(u - x, v - y), i = (u - x) / l, j = (v - y) / l, two = Object.values(NEXT[b]!).includes(a) ? 3.5 : 0, s = 27, e = l - 28, P = (d: number, o: number) => `${(x + i * d - j * o).toFixed(1)} ${(y + j * d + i * o).toFixed(1)}`; return `<path data-ref="arrow" data-from="${a}" data-to="${b}" d="M${P(s, two)}L${P(e, two)}M${P(e - 5, two - 3)}L${P(e, two)}L${P(e - 5, two + 3)}" fill="none" stroke-width="1.800" stroke-linecap="round"/>`; }));
    this.$('scene').innerHTML = `${arrows.join('')}${Object.entries(PLACE).map(([k, [x, y]]) => `<circle data-ref="state" data-k="${k}" cx="${x}" cy="${y}" r="23" stroke-width="1.800"/><text class="lbl" x="${x}" y="${y + 3}" style="fill:var(--ink);font-weight:800">${this.t[k]}</text>`).join('')}<circle data-ref="dot" r="4.500" fill="#ffec17"/>`;
    for (const b of ['run', 'back', 'fourth', 'shot']) this.$(b).addEventListener('click', () => { const to = NEXT[this.now]![b]; if (to) this.now = to; this.draw(); this.status(to ? this.t[`is${to}`]! : this.t.none!); this.wake(); }); this.y = 15; this.draw(); this.status(this.t.ask!);
  }
  tick(dt: number) { const [x, y] = PLACE[this.now]!, k = still.matches ? 1 : Math.min(1, dt * 9); this.x += (x - this.x) * k; this.y += (y + 15 - this.y) * k; at(this.$('dot'), this.x, this.y); return Math.hypot(x - this.x, y + 15 - this.y) > 0.1; }
  draw() {
    at(this.$('dot'), this.x, this.y); this.$$('state').forEach((c) => { const on = c.dataset.k === this.now; c.style.fill = on ? '#3a3512' : '#1c1b18'; c.style.stroke = on ? '#ffec17' : '#55524a'; }); this.$$('arrow').forEach((a) => { a.style.stroke = a.dataset.from === this.now ? '#ffec17' : '#55524a'; });
    const p = { OFF: '0.0', IN: '1.0', FULL: '0.0', OUT: '-1.0' }[this.now]!; this.text('intake', p); this.text('transfer', p); this.text('dropdown', this.t[this.now === 'FULL' ? 'up' : 'down']!);
  }
}
customElements.define('intake-machine', IntakeMachine);

class FullIntake extends Toy {
  n = 0; fifth = false; a = 0; lift = 0; way = Array(5).fill(-9 * BALL) as number[];
  setup() {
    this.$('scene').innerHTML = `<path class="ground" d="M-118 62H78"/><g transform="translate(-110 ${62 - FLOOR * 0.34}) scale(.34)">${bee(5)}<circle data-ref="hot" cx="176.9" cy="-144.3" r="40" fill="#ff5a3c" style="filter:blur(9px)"/></g>`; this.$('aside').style.display = 'none';
    this.$('add').addEventListener('click', () => { if (this.n < 4) this.n++; else this.fifth = true; this.draw(); }); this.$('empty').addEventListener('click', () => { this.n = 0; this.fifth = false; this.draw(); this.status(this.t.ask!); }); this.onChange(() => { this.n = 0; this.fifth = false; this.draw(); this.status(this.t.ask!); }); this.draw(); this.status(this.t.ask!);
  }
  has(k: string) { return this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked; }
  /** The same rules as the code next to it. */
  get now() { const full = this.n === 4, stopped = full && this.has('full'); return { intake: stopped ? 0 : 1, transfer: stopped || (this.n > 0 && this.has('hold')) ? 0 : 1, up: full && this.has('raise') }; }
  /** Where each ball belongs; the fifth is dragged under the front roller unless that is off and up. */
  goal(i: number) { const s = this.now; return i < this.n ? -i * BALL : i === 4 && this.fifth ? (s.intake || !s.up ? -4 : -5.2) * BALL : -9 * BALL; }
  tick(dt: number) {
    const s = this.now, to = s.up ? 1 : 0, stalled = this.n > 0 && s.transfer > 0; let moving = false; this.lift += (to - this.lift) * (still.matches ? 1 : Math.min(1, dt * 8)); if (!still.matches) this.a += dt * 260;
    this.way = this.way.map((w, i) => { const g = this.goal(i); if (g < -8 * BALL || still.matches) return g; const next = Math.min(g, w + dt * 900); moving ||= next !== g; return w > g ? g : next; }); this.place();
    if (s.intake) at(this.$('roller'), 0, 0, this.a); if (s.transfer) this.$$('belt').forEach((b) => at(b, 0, 0, (stalled ? Math.sin(this.a / 9) * 4 : this.a) * (b.hasAttribute('data-back') ? -1 : 1)));
    return moving || Math.abs(to - this.lift) > 0.01 || (!still.matches && !!(s.intake || s.transfer));
  }
  place() { at(this.$('row'), 373.3, -83.6 - this.lift * 14); this.$$('ball').forEach((b, i) => { const w = this.way[i]!; b.style.display = w < -8 * BALL ? 'none' : ''; at(b, ...way(w), w * 0.7); }); }
  draw() {
    const s = this.now, stalled = this.n > 0 && s.transfer > 0; this.way = this.way.map((w, i) => this.goal(i) < -8 * BALL ? this.goal(i) : Math.max(w, -6 * BALL)); this.$('hot').style.opacity = stalled ? '.6' : '0'; this.place();
    const off = [...(this.has('hold') ? [] : [5, 6]), ...(this.has('full') ? [] : [9, 10]), ...(this.has('raise') ? [] : [11])]; this.querySelectorAll('.java .line').forEach((l, i) => l.toggleAttribute('data-off', off.includes(i + 1))); this.lines(...[2, 3, ...(this.n ? [5, 6] : []), ...(this.n === 4 ? [8, 9, 10, 11] : [])].filter((l) => !off.includes(l)));
    const say = this.n === 4 && s.intake ? 'fifth' : this.n === 4 && !s.up ? 'touch' : stalled ? 'stall' : this.fifth ? 'outside' : this.n === 4 ? 'done' : this.n === 1 ? 'top' : 'going'; if (this.n) this.status(this.t[say]!, ['fifth', 'touch', 'stall'].includes(say) ? 'bad' : ['done', 'outside'].includes(say) ? 'good' : 'plain'); this.wake();
  }
}
customElements.define('full-intake', FullIntake);

class TwoDrivers extends Toy {
  static lazy = true; p = [[-62, 6], [30, 6]]; r = 0; f = 0; auto = 0;
  setup() {
    this.$('scene').innerHTML = `${[-106, -14].map((x) => `<rect x="${x}" y="-46" width="88" height="104" rx="3" fill="#26251f"/><path class="thin" opacity=".5" d="M${x + 29.3} -46V58M${x + 58.6} -46V58M${x} -11.300H${x + 88}M${x} 23.300H${x + 88}"/>`).join('')}<text class="lbl" x="-62" y="-51">${this.t.robot}</text><text class="lbl" x="30" y="-51">${this.t.fieldc}</text>${[0, 1].map(() => `<g data-ref="bot">${beeTop(23)}<path d="M0 -17V-25M-3.500 -21.500L0 -25L3.500 -21.500" class="hot" stroke-width="2" fill="none"/></g>`).join('')}<g data-ref="stick" transform="translate(92 34)" aria-label="${this.t.stick}"></g>`;
    stick(this.$<SVGGElement>('stick'), (r, u) => { this.r = r; this.f = u; this.go(); }, 11); this.onChange(() => { this.home(); this.draw(); this.status(this.t.ask!); }); this.$('away').addEventListener('click', () => { this.home(); this.auto = 0.9; this.go(); }); this.$('reset').addEventListener('click', () => { this.home(); this.draw(); }); this.draw(); this.status(this.t.ask!);
  }
  home() { this.p = [[-62, 6], [30, 6]]; }
  go() { if (this.r || this.f || this.auto) this.status(this.t[this.value('heading') === '0' ? 'same' : 'other']!); this.wake(); }
  tick(dt: number) {
    const f = this.auto > 0 ? 1 : this.f, r = this.auto > 0 ? 0 : this.r, h = (Number(this.value('heading')) * Math.PI) / 180; this.auto = Math.max(0, this.auto - dt);
    // robot-centric: the push is given in robot directions, so turn it into field directions
    [fieldToRobot(f, r, -h), [f, r] as const].forEach(([up, right], i) => { const x = i ? 30 : -62; this.p[i] = [clamp(this.p[i]![0]! + right * 42 * dt, x - 27, x + 27), clamp(this.p[i]![1]! - up * 42 * dt, -28, 40)]; }); this.draw(); return !!(f || r || this.auto);
  }
  draw() { const h = Number(this.value('heading')); this.text('headingOut', `${h}°`); this.$$('bot').forEach((b, i) => at(b, this.p[i]![0]!, this.p[i]![1]!, -h)); }
}
customElements.define('two-drivers', TwoDrivers);
