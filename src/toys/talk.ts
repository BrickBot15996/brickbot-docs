import { Toy } from '../lib/toy';

/** Draws questions and times the answer. The clock uses real time, so it also runs while the card is out of view. */
class QuestionDeck extends Toy {
  t0 = 0; timer = 0; i = 0; cards: [string, string][] = []; used = new Set<number>([0]);
  setup() { this.cards = JSON.parse(this.dataset.cards!); this.$('go').addEventListener('click', () => (this.timer ? this.stop() : this.start())); this.$('next').addEventListener('click', () => this.draw()); this.onChange(() => this.draw()); }
  get seconds() { return (performance.now() - this.t0) / 1000; }
  get hi() { return Number(this.dataset.hi); }
  start() { this.t0 = performance.now(); this.timer = window.setInterval(() => this.show(this.seconds), 100); this.text('go', this.t.stop!); this.status(this.t.talk!); }
  halt() { clearInterval(this.timer); this.timer = 0; this.text('go', this.t.start!); }
  stop() { const s = this.seconds; this.halt(); this.show(s); const key = s < Number(this.dataset.lo) ? 'short' : s <= this.hi ? 'right' : 'long'; this.status(this.t[key]!, key === 'right' ? 'good' : 'bad'); }
  show(s: number) { this.text('time', `${Math.floor(s)} s`); this.$('bar').style.width = `${Math.min(100, (s / this.hi / 1.5) * 100)}%`; }
  draw() {
    const v = this.querySelector('[data-name="topic"]') ? Number(this.value('topic')) : 0, names = [...new Set(this.cards.map((c) => c[0]))], fits = this.cards.flatMap((c, i) => (!v || c[0] === names[v - 1] ? [i] : [])); let left = fits.filter((i) => !this.used.has(i));
    if (!left.length) { fits.forEach((i) => this.used.delete(i)); left = fits.filter((i) => i !== this.i || fits.length === 1); } this.i = left[Math.floor(Math.random() * left.length)]!; this.used.add(this.i); this.halt(); this.show(0); this.text('topic', this.cards[this.i]![0]); this.text('text', this.cards[this.i]![1]); this.status(this.t.ask!);
  }
}
customElements.define('question-deck', QuestionDeck);

class ReadAloud extends Toy {
  t0 = 0; timer = 0; round = 0;
  setup() { const pace = this.hasAttribute('data-pace'); if (pace) this.onChange(() => this.text('wpmOut', this.say('perMin', { n: this.value('wpm') }))); if (pace) this.text('wpmOut', this.say('perMin', { n: this.value('wpm') })); this.$('go').addEventListener('click', () => (pace ? this.run() : this.hide())); }
  run() {
    if (this.timer) return this.end(this.t.ask!); const words = this.$$('word'); let at = 0, was = performance.now(); this.text('go', this.t.stop!); this.status(this.t.aloud!);
    this.timer = window.setInterval(() => { const now = performance.now(); at += ((now - was) / 60000) * Number(this.value('wpm')); was = now; words.forEach((w, i) => { w.toggleAttribute('data-on', i === Math.floor(at)); w.toggleAttribute('data-said', i < Math.floor(at)); }); if (at >= words.length) this.end(this.t.done!, 'good'); }, 60);
  }
  end(say: string, mood: 'plain' | 'good' = 'plain') { clearInterval(this.timer); this.timer = 0; this.text('go', this.t.start!); this.$$('word').forEach((w) => { w.removeAttribute('data-on'); w.removeAttribute('data-said'); }); this.status(say, mood); }
  /** Always the same mix: a third of the plain words goes in each round. */
  hide() { this.round = (this.round + 1) % 4; let n = 0; this.$$('word').forEach((w) => { if (!('key' in w.dataset)) w.toggleAttribute('data-off', (n++ * 5) % 3 < this.round); }); this.text('go', this.t[this.round === 3 ? 'back' : 'fewer']!); this.status(this.round === 3 ? this.t.done! : this.round ? this.t.again! : this.t.ask!, this.round === 3 ? 'good' : 'plain'); }
}
customElements.define('read-aloud', ReadAloud);
