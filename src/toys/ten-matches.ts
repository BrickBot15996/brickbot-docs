import { Toy, still } from '../lib/toy';

const SIMPLE = 40, CLEVER = 100, PACE = 0.32; // points in a match that goes well, and seconds between matches
class TenMatches extends Toy {
  runs: Record<'simple' | 'clever', number[]> = { simple: [], clever: [] }; shown = 0; clock = 0; wins = { simple: 0, clever: 0 };
  setup() {
    this.onChange(() => { this.shown = 0; this.wins = { simple: 0, clever: 0 }; this.runs = { simple: [], clever: [] }; this.status(this.t.ready!); this.draw(); });
    this.$('go').addEventListener('click', () => {
      const p = Number(this.value('works')) / 100; this.runs = { simple: Array(10).fill(SIMPLE), clever: Array.from({ length: 10 }, () => (Math.random() < p ? CLEVER : 0)) };
      this.clock = 0; this.shown = still.matches ? 10 : 0; this.status(this.t.playing!); this.draw(); if (still.matches) this.finish(); else this.wake();
    });
    this.draw();
  }
  tick(dt: number) {
    if (!this.runs.simple.length || this.shown >= 10) return false;
    this.clock += dt; const n = Math.min(10, Math.floor(this.clock / PACE)); if (n !== this.shown) { this.shown = n; this.draw(); if (n === 10) this.finish(); } return n < 10;
  }
  sum(k: 'simple' | 'clever', n = this.shown) { return this.runs[k].slice(0, n).reduce((a, b) => a + b, 0); }
  finish() {
    const a = this.sum('simple'), b = this.sum('clever'), w = a === b ? undefined : a > b ? 'simple' as const : 'clever' as const; if (w) this.wins[w]++;
    const tally = this.wins.simple + this.wins.clever > 1 ? ` ${this.say('tally', { s: this.wins.simple, c: this.wins.clever })}` : ''; this.status(this.t[w ? `${w}Wins` : 'draw']! + tally, 'good');
  }
  draw() {
    this.text('worksOut', this.say('outOf', { n: Number(this.value('works')) / 10 }));
    for (const k of ['simple', 'clever'] as const) { [...this.$(k).children].forEach((li, i) => { const v = i < this.shown ? this.runs[k][i]! : -1; (li as HTMLElement).style.setProperty('--v', String(Math.max(0, v) / CLEVER)); li.toggleAttribute('data-broke', v === 0); li.lastElementChild!.textContent = v < 0 ? '' : String(v); }); this.text(`${k}Sum`, String(this.sum(k))); }
  }
}
customElements.define('ten-matches', TenMatches);
