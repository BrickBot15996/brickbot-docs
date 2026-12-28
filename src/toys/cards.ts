/** The formats many lessons share: sort, swap, fill, order, tap and tick. Their words come from the lesson. */
import { Toy, still } from '../lib/toy';
import { keep, recall } from '../scripts/progress';

class SortCards extends Toy {
  i = 0; right = 0; cards: { text: string; bin: number; why: string; pic?: string }[] = [];
  setup() {
    this.cards = JSON.parse(this.dataset.cards!); this.$$<HTMLButtonElement>('bin').forEach((b, i) => b.addEventListener('click', () => this.pick(i)));
    this.$('next').addEventListener('click', () => { if (this.i + 1 < this.cards.length) this.i++; else { this.i = 0; this.right = 0; } this.show(); this.$$<HTMLButtonElement>('bin')[0]!.focus({ preventScroll: true }); }); this.show(true);
  }
  show(first = false) {
    const c = this.cards[this.i]!, pic = this.$<HTMLImageElement>('pic'); this.text('count', `${this.i + 1} / ${this.cards.length}`); this.text('text', c.text); pic.hidden = !c.pic; if (c.pic) pic.src = c.pic; else pic.removeAttribute('src');
    this.$$<HTMLButtonElement>('bin').forEach((b) => { b.disabled = false; delete b.dataset.is; }); const next = this.$<HTMLButtonElement>('next'); next.disabled = true; next.textContent = this.t.next!; if (!first) this.status('');
  }
  pick(n: number) {
    const c = this.cards[this.i]!, ok = n === c.bin, last = this.i + 1 === this.cards.length; if (ok) this.right++; this.$$<HTMLButtonElement>('bin').forEach((b, i) => { b.disabled = true; if (i === c.bin) b.dataset.is = 'right'; else if (i === n) b.dataset.is = 'wrong'; });
    this.status(`${c.why}${last ? ` ${this.say('score', { n: this.right, of: this.cards.length })}` : ''}`, ok ? 'good' : 'bad'); const next = this.$<HTMLButtonElement>('next'); next.disabled = false; next.textContent = this.t[last ? 'again' : 'next']!; next.focus({ preventScroll: true });
  }
}
customElements.define('sort-cards', SortCards);

class SwapView extends Toy {
  i = 0;
  setup() {
    const back = this.querySelector('[data-ref="back"]'); this.onChange(() => this.go(Number(this.value('view')))); if (!back) return;
    back.addEventListener('click', () => this.go(this.i - 1)); this.$('next').addEventListener('click', () => this.go(this.i + 1 < this.$$('view').length ? this.i + 1 : 0));
  }
  go(i: number) {
    const says = JSON.parse(this.dataset.says!) as [string, 'plain'][], last = i + 1 === says.length; this.i = i; for (const ref of ['view', 'dot']) this.$$(ref).forEach((v, k) => v.toggleAttribute('data-on', k === i)); this.status(...says[i]!);
    const back = this.querySelector<HTMLButtonElement>('[data-ref="back"]'); if (back) { back.disabled = !i; this.text('next', this.t[last ? 'again' : 'next']!); } this.dispatchEvent(new CustomEvent('swap', { detail: i }));
  }
}
customElements.define('swap-view', SwapView);

class FillUp extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const cap = Number(this.dataset.cap), room = Number(this.dataset.room), blocks = this.$$<HTMLInputElement>('block'), on = blocks.filter((b) => b.checked), sum = on.reduce((n, b) => n + Number(b.value), 0), full = Math.max(cap, sum), digits = Number.isInteger(sum) ? 0 : 1;
    this.text('sum', this.num(sum, digits)); this.$$<HTMLElement>('part').forEach((p, i) => { const b = blocks[i]!; p.style.width = b.checked ? `${(Number(b.value) / full) * 100}%` : '0'; }); this.toggleAttribute('data-over', sum > cap);
    const missing = blocks.find((b) => b.dataset.must && !b.checked), n = { left: this.num(cap - sum, digits), over: this.num(sum - cap, digits) };
    if (!on.length) this.status(this.t.empty!); else if (sum > cap) this.status(this.say('over', n), 'bad'); else if (missing) this.status(missing.dataset.must!, 'bad'); else if (cap - sum < room) this.status(this.say('room', n), 'bad'); else this.status(this.say('good', n), 'good');
  }
}
customElements.define('fill-up', FillUp);

class PutInOrder extends Toy {
  at = 0;
  setup() { this.$$<HTMLButtonElement>('step').forEach((b) => b.addEventListener('click', () => this.tap(b))); this.$('again').addEventListener('click', () => { this.at = 0; this.$$<HTMLButtonElement>('step').forEach((b) => { b.disabled = false; }); this.$$('slot').forEach((s) => { s.textContent = ''; s.removeAttribute('data-on'); }); this.status(this.t.first!); }); }
  tap(b: HTMLButtonElement) {
    if (Number(b.dataset.i) !== this.at) return this.status(b.dataset.early!, 'bad');
    const slot = this.$$('slot')[this.at++]!, total = this.$$('step').length; slot.textContent = b.textContent; slot.setAttribute('data-on', ''); b.disabled = true; const end = this.at === total; this.status(end ? this.t.done! : this.say('left', { n: total - this.at }), end ? 'good' : 'plain'); if (!end) this.$$<HTMLButtonElement>('step').find((x) => !x.disabled)?.focus({ preventScroll: true });
  }
}
customElements.define('put-in-order', PutInOrder);

class TapSpots extends Toy {
  setup() {
    const spots = this.$$<HTMLButtonElement>('spot'), find = this.hasAttribute('data-find'), open = (i: number) => {
      const s = spots[i]!; s.dataset.found = ''; [spots, this.$$('chip')].forEach((l) => l.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))); const n = spots.filter((x) => 'found' in x.dataset).length, all = find && n === spots.length;
      if (find) { this.text('count', `${n} / ${spots.length}`); s.setAttribute('aria-label', s.dataset.title!); } this.status(`${s.dataset.title}. ${s.dataset.text}${all && this.t.done ? ` ${this.t.done}` : ''}`, find ? 'good' : 'plain');
    };
    spots.forEach((s, i) => s.addEventListener('click', () => open(i))); this.$$('chip').forEach((c, i) => c.addEventListener('click', () => open(i)));
    if (find) this.$('show').addEventListener('click', () => { const i = spots.findIndex((s) => !('found' in s.dataset)); if (i >= 0) open(i); });
  }
}
customElements.define('tap-spots', TapSpots);

class TickList extends Toy {
  setup() {
    const ticks = this.$$<HTMLInputElement>('tick'), key = `ticks-${this.dataset.id}`, old = new Set(recall<number[]>(key, [])), draw = () => { const n = ticks.filter((x) => x.checked).length; this.status(n === ticks.length ? this.t.ready! : this.say('ticked', { n, of: ticks.length }), n === ticks.length ? 'good' : 'plain'); }; ticks.forEach((x, i) => { x.checked = old.has(i); }); draw();
    this.onChange(() => { keep(key, ticks.flatMap((x, i) => (x.checked ? [i] : []))); draw(); }); this.$('clear').addEventListener('click', () => { ticks.forEach((x) => { x.checked = false; }); keep(key, []); draw(); });
    this.$('print').addEventListener('click', () => { const old = document.querySelector('[data-printing]'); old?.removeAttribute('data-printing'); this.setAttribute('data-printing', ''); document.documentElement.setAttribute('data-print', ''); print(); document.documentElement.removeAttribute('data-print'); });
  }
}
customElements.define('tick-list', TickList);

/** Lines of code or settings; one or more are wrong. Tapping a wrong one repairs it. */
class WrongLine extends Toy {
  setup() { const lines = this.$$<HTMLButtonElement>('line'), bad = lines.filter((l) => l.dataset.fix !== undefined); lines.forEach((l) => l.addEventListener('click', () => { const fix = l.dataset.fix; if (fix === undefined) return this.status(l.dataset.why || this.t.fine!, 'bad'); l.querySelector('code')!.textContent = fix || ' '; l.setAttribute('data-on', ''); const left = bad.filter((b) => !b.hasAttribute('data-on')).length; this.status(`${l.dataset.why}${left ? ` ${this.say('left', { n: left })}` : this.t.done ? ` ${this.t.done}` : ''}`, 'good'); })); }
}
customElements.define('wrong-line', WrongLine);

/** A page for a few seconds, then a question about it. After the answer the page comes back. */
class QuickLook extends Toy {
  i = 0; left = 0; answered = false;
  setup() {
    this.$('go').addEventListener('click', () => { if (this.answered) { this.answered = false; if (++this.i === this.$$('view').length) { this.i = 0; this.show(); this.text('go', this.t.look!); return this.status(this.t.start!); } } this.left = Number(this.dataset.seconds); this.show('view'); this.$<HTMLButtonElement>('go').disabled = true; this.status(this.t.hurry!); this.wake(); });
    this.$$('ask').forEach((a) => a.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => this.pick(b))));
  }
  show(what?: 'view' | 'ask') { this.$('cover').toggleAttribute('data-on', !what); for (const k of ['view', 'ask'] as const) this.$$(k).forEach((el, n) => el.toggleAttribute('data-on', k === what && n === this.i)); }
  tick(dt: number) { if (this.left <= 0) return false; this.left -= dt; this.$('bar').style.width = `${Math.max(0, this.left / Number(this.dataset.seconds)) * 100}%`; if (this.left > 0) return true; this.show('ask'); this.status(''); this.$$('ask')[this.i]!.querySelector('button')!.focus({ preventScroll: true }); return false; }
  pick(b: HTMLButtonElement) {
    const ok = 'ok' in b.dataset, end = this.i + 1 === this.$$('view').length, go = this.$<HTMLButtonElement>('go'); this.answered = true; this.show('view'); this.status(`${b.dataset.say}${end ? ` ${this.t.done}` : ''}`, ok ? 'good' : 'bad'); go.disabled = false; go.textContent = this.t[end ? 'again' : 'nextPage']!; go.focus({ preventScroll: true });
  }
}
customElements.define('quick-look', QuickLook);

class PullFacts extends Toy {
  at = 0;
  setup() { this.$$<HTMLButtonElement>('bit').forEach((b) => b.addEventListener('click', () => this.tap(b))); this.$('again').addEventListener('click', () => { this.at = 0; this.$$<HTMLButtonElement>('bit').forEach((b) => { b.disabled = false; }); this.$$('slot').forEach((s) => { s.textContent = ''; }); this.status(this.asks[0]!); }); }
  get asks() { return JSON.parse(this.dataset.asks!) as string[]; }
  tap(b: HTMLButtonElement) {
    const next = this.asks[this.at]; if (next === undefined) return; if (Number(b.dataset.line) !== this.at) return this.status(`${b.dataset.why} ${next}`, 'bad');
    this.$$('slot')[this.at++]!.textContent = b.textContent; b.disabled = true; const ask = this.asks[this.at]; this.status(ask ?? this.t.done!, ask ? 'plain' : 'good'); if (ask) this.$$<HTMLButtonElement>('bit').find((x) => !x.disabled)?.focus({ preventScroll: true });
  }
}
customElements.define('pull-facts', PullFacts);

class AskMe extends Toy {
  i = 0;
  setup() {
    const scenes = this.$$('scene'), next = this.querySelector<HTMLButtonElement>('[data-ref="next"]');
    this.$$<HTMLButtonElement>('choice').forEach((b) => b.addEventListener('click', () => { const ok = 'ok' in b.dataset, end = this.i + 1 === scenes.length; this.status(`${b.dataset.say}${ok && end ? ` ${this.t.done}` : ''}`, ok ? 'good' : 'bad'); scenes[this.i]!.querySelectorAll('button').forEach((x) => { if (x === b) x.dataset.is = ok ? 'right' : 'wrong'; }); if (ok && next) { next.disabled = false; next.textContent = this.t[end ? 'again' : 'next']!; } }));
    next?.addEventListener('click', () => { this.i = (this.i + 1) % scenes.length; if (!this.i) this.$$('choice').forEach((b) => { delete b.dataset.is; }); scenes.forEach((s, k) => s.toggleAttribute('data-on', k === this.i)); next.disabled = true; this.status(this.t.ask!); scenes[this.i]!.querySelector('button')!.focus({ preventScroll: true }); });
  }
}
customElements.define('ask-me', AskMe);

class PartBench extends Toy {
  setup() { this.$$('part').forEach((b, i, all) => b.addEventListener('click', () => { all.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); for (const ref of ['view', 'spot']) this.$$(ref).forEach((v, k) => v.toggleAttribute('data-on', k === i)); this.status(b.dataset.text!); })); }
}
customElements.define('part-bench', PartBench);

type RunStep = [lines: number[], say: string, set?: Record<string, string>];
/** Runs code line by line. Each button plays its steps from wherever the parts are now. */
class RunCode extends Toy {
  now: Record<string, string> = {}; steps: RunStep[] = []; i = 0; t0 = 0; angles: number[] = [];
  setup() { this.now = JSON.parse(this.dataset.start!); const runs = JSON.parse(this.dataset.runs!) as RunStep[][]; this.$$('run').forEach((b, k) => b.addEventListener('click', () => { this.steps = runs[k]!; this.i = 0; this.step(); this.wake(); })); this.show(); }
  step() { const [lines, say, set] = this.steps[this.i]!; this.t0 = 0; Object.assign(this.now, set); this.lines(...lines); this.status(say); this.show(); }
  show() { this.$$('thing').forEach((el, k) => { const v = this.now[el.dataset.id!]!; this.$$('value')[k]!.textContent = v; el.toggleAttribute('data-on', !['0', '0.0', 'no', 'closed', 'OFF', '–', 'false', 'clear'].includes(v)); }); }
  tick(dt: number) {
    let turning = false; if (!still.matches) this.$$('thing').forEach((el, k) => { const v = Number(this.now[el.dataset.id!]); if (el.dataset.spin && v) { turning = true; this.angles[k] = (this.angles[k] ?? 0) + v * dt * 300; el.querySelector('img')!.style.rotate = `${this.angles[k]}deg`; } });
    if (this.i < this.steps.length - 1 && (this.t0 += dt) > 1.8) { this.i++; this.step(); } return turning || this.i < this.steps.length - 1;
  }
}
customElements.define('run-code', RunCode);
