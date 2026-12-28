import { Toy, still } from '../lib/toy';
import { box, put } from '../lib/shots';

/** A branch from start to merge. A hollow dot is only on this laptop. */
class GitTree extends Toy {
  main = 3; from = 0; own = 0; sent = 0;
  setup() { for (const k of ['branch', 'commit', 'push', 'merge']) this.$(k).addEventListener('click', () => this.go(k)); this.$('again').addEventListener('click', () => { this.main = 3; this.from = this.own = this.sent = 0; this.draw(); this.status(this.t.ask!); }); this.draw(); this.status(this.t.ask!); }
  go(k: string) {
    let say = k, mood: 'plain' | 'good' | 'bad' = 'plain'; const open = this.from > 0;
    if (k === 'branch') { if (open) say = 'already'; else if (this.main > 7) say = 'full'; else { this.from = this.main; this.own = this.sent = 0; } }
    else if (!open) { say = `${k}_main`; mood = 'bad'; }
    else if (k === 'commit') { if (this.own < 4) this.own++; else say = 'enough'; }
    else if (k === 'push') { if (this.sent === this.own) say = 'nothing'; else this.sent = this.own; }
    else if (!this.own) say = 'empty'; else if (this.sent < this.own) { say = 'unsent'; mood = 'bad'; } else { this.main = this.from + this.own + 1; this.merged.push([this.from, this.own]); this.from = 0; mood = 'good'; }
    this.draw(); this.status(this.t[`s_${say}`]!, mood);
  }
  merged: [number, number][] = [];
  draw() {
    if (this.main === 3) this.merged = []; const X = (i: number) => -92 + i * 17, dot = (i: number, y: number, on = true) => `<circle cx="${X(i)}" cy="${y}" r="5" fill="${on ? (y < 0 ? '#ffec17' : '#ff9b2f') : '#111210'}" stroke="${y < 0 ? '#ffec17' : '#ff9b2f'}" stroke-width="2"/>`, side = (from: number, n: number, done: boolean) => `<path d="M${X(from - 1)} -18C${X(from - 1) + 8} -18 ${X(from) - 10} 20 ${X(from)} 20H${X(from + Math.max(0, n - 1))}${done ? `C${X(from + n - 1) + 10} 20 ${X(from + n) - 8} -18 ${X(from + n)} -18` : ''}" fill="none" stroke="#ff9b2f" stroke-width="2.500"/>`;
    const skip = new Set(this.merged.flatMap(([f, n]) => Array.from({ length: n }, (_, i) => f + i))); let o = `<path d="M${X(0)} -18H${X(this.main - 1)}" stroke="#ffec17" stroke-width="2.500"/>`; for (const [f, n] of this.merged) o += side(f, n, true) + Array.from({ length: n }, (_, i) => dot(f + i, 20)).join('');
    if (this.from) o += side(this.from, this.own, false) + Array.from({ length: this.own }, (_, i) => dot(this.from + i, 20, i < this.sent)).join('') + `<text class="lbl" x="${X(this.from + Math.max(0, this.own - 1))}" y="38" style="fill:#ff9b2f;font-weight:800">intake</text>`;
    for (let i = 0; i < this.main; i++) if (!skip.has(i)) o += dot(i, -18); this.$('scene').innerHTML = `${o}<text class="lbl" x="${X(this.main - 1)}" y="-30" style="fill:#ffec17;font-weight:800">main</text>`;
  }
}
customElements.define('git-tree', GitTree);

/** A number in the code that you change, and the wheel that turns with it. */
class PowerNumber extends Toy {
  a = 0;
  setup() { this.$('scene').innerHTML = `<g data-ref="wheel">${put('gecko-face', 0, 0, 80 / Math.max(box('gecko-face')[2], box('gecko-face')[3]))}</g>`; this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { const p = Number(this.value('power')); this.a += p * dt * 400; this.$('wheel').setAttribute('transform', `rotate(${this.a.toFixed(1)})`); return p !== 0 && !still.matches; }
  draw() { const p = Number(this.value('power')), n = p.toFixed(1), spans = [...this.querySelectorAll('.java .line')[0]!.querySelectorAll('span')]; spans.filter((s) => !s.children.length && /\d/.test(s.textContent!)).at(-1)!.textContent = ` ${n}`; this.lines(1); this.text('powerOut', n); this.status(this.t[p === 0 ? 'zero' : p < 0 ? 'back' : p < 0.4 ? 'slow' : p < 1 ? 'mid' : 'full']!); }
}
customElements.define('power-number', PowerNumber);
