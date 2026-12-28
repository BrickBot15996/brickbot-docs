import { Toy, clamp, holdPage } from '../lib/toy';
import { spot } from '../lib/spin';

type Rule = 'corner' | 'level' | 'upright' | 'width' | 'height';
const TAKES: Record<Rule, number> = { corner: 2, level: 2, upright: 2, width: 1, height: 1 }, W = 180, H = 100;
/** Four corners and up to five rules. Eight ways to move at first; each rule takes some away. */
class TameSketch extends Toy {
  p = [[-14, 12], [196, -10], [172, -118], [14, -96]] as [number, number][]; on = new Set<Rule>(); held = -1;
  setup() {
    const scene = this.$('scene'); scene.innerHTML = '<path class="line" data-ref="lines"/><g data-ref="marks"></g>' + [0, 1, 2, 3].map(() => '<g class="grab" data-ref="corner"><circle r="16" class="hit"/><circle r="5" class="corner"/></g>').join('');
    this.$$('corner').forEach((g, i) => {
      holdPage(g); g.addEventListener('pointerdown', (e) => { this.held = i; g.setPointerCapture((e as PointerEvent).pointerId); e.preventDefault(); });
      g.addEventListener('pointermove', (e) => { if (this.held !== i) return; const q = spot(e as PointerEvent, g); this.p[i] = [clamp(q.x, -50, 230), clamp(q.y, -140, 40)]; this.solve(i); this.draw(); });
      for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { this.held = -1; this.solve(); this.draw(); });
    });
    this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-rule]'); if (!b) return; const k = b.dataset.rule as Rule; if (this.on.has(k)) this.on.delete(k); else this.on.add(k); b.setAttribute('aria-pressed', String(this.on.has(k))); this.solve(); this.draw(); });
    this.draw();
  }
  /** Moves the corners a little at a time until every rule holds. The dragged corner gives way last. */
  solve(held = -1) {
    const p = this.p, [a, b, c, d] = p as [[number, number], [number, number], [number, number], [number, number]], same = (i: number, j: number, k: 0 | 1) => { const wi = i === held ? 0.08 : 1, wj = j === held ? 0.08 : 1, diff = p[j]![k] - p[i]![k]; p[i]![k] += (diff * wi) / (wi + wj); p[j]![k] -= (diff * wj) / (wi + wj); };
    const apart = (i: number, j: number, want: number) => { const x = p[j]![0] - p[i]![0], y = p[j]![1] - p[i]![1], l = Math.hypot(x, y) || 1, wi = i === held ? 0.08 : 1, wj = j === held ? 0.08 : 1, k = (l - want) / l / (wi + wj); p[i]![0] += x * k * wi; p[i]![1] += y * k * wi; p[j]![0] -= x * k * wj; p[j]![1] -= y * k * wj; };
    for (let n = 0; n < 400; n++) { if (this.on.has('level')) { same(0, 1, 1); same(3, 2, 1); } if (this.on.has('upright')) { same(0, 3, 0); same(1, 2, 0); } if (this.on.has('width')) apart(0, 1, W); if (this.on.has('height')) apart(0, 3, H); if (this.on.has('corner')) { a[0] = 0; a[1] = 0; } }
    void b; void c; void d;
  }
  draw() {
    const left = 8 - [...this.on].reduce((n, k) => n + TAKES[k], 0), [a, b, c, d] = this.p as [number, number][] as [[number, number], [number, number], [number, number], [number, number]], mid = (u: number[], v: number[], dx: number, dy: number) => `x="${((u[0]! + v[0]!) / 2 + dx).toFixed(1)}" y="${((u[1]! + v[1]!) / 2 + dy).toFixed(1)}"`;
    this.$('lines').setAttribute('d', `M${this.p.map((q) => q.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`); this.toggleAttribute('data-tame', left === 0); this.querySelector<HTMLElement>('[data-ref="rows"] li:last-child')!.dataset.state = left === 0 ? 'on' : 'loose';
    this.$$('corner').forEach((g, i) => g.setAttribute('transform', `translate(${this.p[i]![0].toFixed(2)} ${this.p[i]![1].toFixed(2)})`));
    this.$('marks').innerHTML = (this.on.has('width') ? `<text class="sk-text" ${mid(a, b, 0, 20)}>180</text>` : '') + (this.on.has('height') ? `<text class="sk-text" ${mid(a, d, -22, 4)}>100</text>` : '') + (this.on.has('level') ? `<path class="sk-mark" d="M${(a[0] + b[0]) / 2 - 6} ${(a[1] + b[1]) / 2 - 8}h12M${(c[0] + d[0]) / 2 - 6} ${(c[1] + d[1]) / 2 - 8}h12"/>` : '') + (this.on.has('upright') ? `<path class="sk-mark" d="M${(a[0] + d[0]) / 2 + 8} ${(a[1] + d[1]) / 2 - 6}v12M${(b[0] + c[0]) / 2 - 8} ${(b[1] + c[1]) / 2 - 6}v12"/>` : '') + (this.on.has('corner') ? `<path class="sk-mark" d="M${a[0] - 9} ${a[1]}h18M${a[0]} ${a[1] - 9}v18"/>` : '');
    this.status(left === 0 ? this.t.done! : left === 8 ? this.t.wild! : this.say(left === 1 ? 'left1' : 'left', { n: left }), left === 0 ? 'good' : 'plain');
  }
}
customElements.define('tame-sketch', TameSketch);

class OneNumber extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const w = Number(this.value('w')), edge = this.value('from') === 'edge', x = edge ? w - 12 : 88, gap = w - x, bad = gap < 5, off = !bad && gap !== 12; this.text('w', this.say('mm', { n: w }));
    const across = (a: number, b: number, y: number, text: string, cls = '') => `<path class="sk-dim ${cls}" d="M${a} ${y - 3}v6M${b} ${y - 3}v6M${a} ${y}H${b}"/><text class="sk-text ${cls}" x="${(a + b) / 2}" y="${y - 3.500}">${text}</text>`;
    this.$('scene').innerHTML = `<path class="sk-plate" d="M4 -34H${w - 4}a4 4 0 0 1 4 4V-4a4 4 0 0 1 -4 4H4a4 4 0 0 1 -4 -4V-30a4 4 0 0 1 4 -4Z"/><circle class="sk-hole" cx="12" cy="-17" r="4"/><circle class="sk-hole ${bad ? 'is-bad' : ''}" cx="${x}" cy="-17" r="4"/>${across(0, w, 32, String(w), 'is-main')}${across(0, 12, 14, '12')}${edge ? across(x, w, 14, '12') : across(0, 88, -44, '88')}`;
    this.status(this.t[bad ? 'gone' : off ? 'odd' : edge ? 'follows' : 'fine']!, bad ? 'bad' : edge ? 'good' : 'plain');
  }
}
customElements.define('one-number', OneNumber);

// a closed shape; only the step (line 3) has no height yet
const SHAPE = (y: number) => [[0, 0], [150, 0], [150, -40], [96, -40], [96, y], [0, y]] as const, LOOSE = 4;
class LooseLine extends Toy {
  y = -72; held = -1; found = false; fixed = false;
  setup() {
    this.$('scene').innerHTML = Array.from({ length: 6 }, (_, i) => `<g class="grab" data-ref="side"><path class="hit-line"/><path class="line is-done"/></g>`).join('') + '<g data-ref="marks"></g>';
    this.$$('side').forEach((g, i) => {
      holdPage(g); g.addEventListener('pointerdown', (e) => { this.held = i; g.setPointerCapture((e as PointerEvent).pointerId); e.preventDefault(); if (i !== LOOSE || this.fixed) { g.classList.remove('shake'); void (g as unknown as HTMLElement).getBoundingClientRect(); g.classList.add('shake'); if (!this.found) this.status(this.t.firm!); } });
      g.addEventListener('pointermove', (e) => { if (this.held !== i || i !== LOOSE || this.fixed) return; this.y = clamp(spot(e as PointerEvent, g).y, -90, -48); this.found = true; this.$<HTMLElement>('fixes').hidden = false; this.draw(); });
      for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { this.held = -1; });
    });
    this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-fix]'); if (!b) return; const i = Number(b.dataset.fix), [, answer] = (this.t.fix as unknown as [string, string][])[i]!; this.fixed = i === 0; if (this.fixed) this.y = -72; this.querySelectorAll('[data-fix]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); this.draw(); this.status(answer, i === 0 ? 'good' : 'bad'); });
    this.draw();
  }
  draw() {
    this.querySelector<HTMLElement>('[data-ref="rows"] li:last-child')!.dataset.state = this.fixed ? 'on' : 'loose'; const q = SHAPE(this.y); this.$$('side').forEach((g, i) => { const [a, b] = [q[i]!, q[(i + 1) % 6]!]; for (const l of g.children) l.setAttribute('d', `M${a.join(' ')}L${b.join(' ')}`); g.toggleAttribute('data-loose', this.found && !this.fixed && i === LOOSE); });
    this.$('marks').innerHTML = `<text class="sk-text" x="75" y="11">150</text><text class="sk-text" x="160" y="-17">40</text><text class="sk-text" x="123" y="-44">54</text>${this.fixed ? '<text class="sk-text" x="-9" y="-33">72</text>' : ''}`; this.status(this.t[this.found ? 'found' : 'ask']!);
  }
}
customElements.define('loose-line', LooseLine);
