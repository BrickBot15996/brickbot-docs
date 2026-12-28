import { Toy, clamp, still } from '../lib/toy';
import { LAST, judge, type Job } from '../lib/sequence';
import { fit } from './hardware';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);

/** Loops until each command says yes: at once, after 200 ms, when the flywheel is fast. */
const YES = [1, 10, 15];
class DoneYet extends Toy {
  n = 0; wait = 0; on = false;
  setup() { this.$('scene').innerHTML = `${['open', 'wait', 'speed'].map((k, r) => `<text class="lbl start" x="-104" y="${r * 30 - 33}" style="fill:var(--ink)">${this.t[k]}</text>${Array.from({ length: 15 }, (_, i) => `<rect data-ref="cell" x="${-104 + i * 14}" y="${r * 30 - 29}" width="12" height="12" rx="2.500"/>`).join('')}`).join('')}`; this.$('go').addEventListener('click', () => { this.n = still.matches ? 15 : 0; this.on = !still.matches; this.wait = 0; this.draw(); this.wake(); }); this.draw(); this.status(this.t.ask!); }
  tick(dt: number) { if (!this.on) return false; if ((this.wait += dt) > (YES.includes(this.n) ? 1.9 : 0.3)) { this.wait = 0; this.n++; this.draw(); if (this.n >= 15) this.on = false; } return this.on; }
  draw() { this.$$('cell').forEach((c, i) => { const r = Math.floor(i / 15), k = (i % 15) + 1, seen = k <= this.n && k <= YES[r]!; c.style.fill = !seen ? (k <= YES[r]! ? '#2b2a25' : 'none') : k === YES[r] ? '#ffec17' : '#8e8b81'; }); if (this.n) this.status(this.say(this.n === 1 ? 'openDone' : this.n === 10 ? 'waitDone' : this.n === 15 ? 'speedDone' : 'asking', { n: this.n }), this.n === 15 ? 'good' : 'plain'); }
}
customElements.define('done-yet', DoneYet);

class BuildShot extends Toy {
  jobs: Job[] = []; t0 = -1; end = 0; stop = 0; want = 0; fed = 0; wheel = 0; belt = 0; result = '';
  setup() {
    this.$('scene').innerHTML = `<path d="M-104 22H34" stroke="#55524a" stroke-width="3"/>${[0, 1, 2, 3].map(() => `<g data-ref="ball">${fit('ball-purple', 26)}</g>`).join('')}${[-84, -46, -8].map((x) => `<g transform="translate(${x} 31)"><g data-ref="belt">${fit('gecko-face', 16)}</g></g>`).join('')}<g data-ref="gate"><rect x="-2.500" y="0" width="5" height="50" rx="2" fill="#ffec17"/></g><g transform="translate(22 -30)">${fit('servo-face', 18)}</g><g transform="translate(62 34)"><g data-ref="wheel">${fit('flywheel-side', 46)}</g></g><g data-ref="rows"></g>`;
    for (const j of ['open', 'wait', 'feed', 'close'] as const) this.$(j).addEventListener('click', () => { if (this.t0 >= 0) return; if (this.jobs.length >= 6) return this.status(this.t.full!); this.jobs.push(j); this.home(); this.status(this.t.ask!); });
    this.$('clear').addEventListener('click', () => { this.jobs = []; this.home(); this.status(this.t.ask!); }); this.onChange(() => { this.home(); this.status(this.t.ask!); });
    this.$('go').addEventListener('click', () => { if (!this.jobs.length) return this.status(this.t.none!); this.home(); this.result = judge(this.jobs, this.together); this.end = this.together ? Math.max(...this.jobs.map((j) => LAST[j])) : this.jobs.reduce((s, j) => s + LAST[j], 0); this.t0 = 0; this.status(this.t.running!); this.wake(); });
    this.home(); this.status(this.t.ask!);
  }
  get together() { return this.value('group') === 'Parallel'; }
  home() { this.t0 = -1; this.stop = this.want = this.fed = 0; this.draw(); this.wake(); }
  /** The commands that run now. */
  get active() { if (this.t0 < 0) return []; if (this.together) return this.jobs.map((j, i) => (this.t0 <= Math.max(0.05, LAST[j]) ? i : -1)).filter((i) => i >= 0); let s = 0; for (let i = 0; i < this.jobs.length; i++) { s += LAST[this.jobs[i]!]; if (this.t0 < s) return [i]; } return []; }
  tick(dt: number) {
    if (!still.matches) this.wheel += dt * 700;
    if (this.t0 >= 0) {
      const on = this.active; this.t0 += dt; let s = 0; this.jobs.forEach((j) => { if (this.together || this.t0 >= s) { if (j === 'open') this.want = 1; if (j === 'close') this.want = 0; } s += this.together ? 0 : LAST[j]; });
      if (on.some((i) => this.jobs[i] === 'feed')) { this.fed += dt; this.belt += dt * 420; }
      if (this.t0 > this.end + 0.9) { this.t0 = -1; this.status(this.t[this.result]!, this.result === 'good' ? 'good' : ['jam', 'slow', 'together'].includes(this.result) ? 'bad' : 'plain'); }
    }
    this.stop += clamp(this.want - this.stop, -dt * 3, dt * 3); this.draw(); return this.t0 >= 0 || !still.matches;
  }
  draw() {
    const flows = this.result === 'good' || this.result === 'left' || this.result === 'slow'; at(this.$('gate'), 22, -30, this.stop * 86); at(this.$('wheel'), 0, 0, this.wheel); this.$$('belt').forEach((b) => at(b, 0, 0, this.belt));
    this.$$('ball').forEach((b, i) => {
      const start = 6 - i * 27, p = start + (flows ? this.fed * 95 : Math.min(3, this.fed * 95)); let x = p, y = 8, a = p * 4.4;
      if (p > 46) { const u = (p - 46) / 44, weak = this.result === 'slow' && i === 0 ? 0.42 : 1; x = 46 + u * 74 * weak; y = 8 - u * 78 * weak + u * u * (weak < 1 ? 62 : 14); if (weak < 1 && y > 8 && u > 0.6) { y = 8; } }
      at(b, x, y, a); b.style.display = x > 128 || y < -84 ? 'none' : '';
    });
    const on = this.active, w = 34; this.$('rows').innerHTML = `<text class="lbl start" x="-108" y="-57">${this.t.list}${this.jobs.length ? '' : `: ${this.t.empty}`}</text>${this.jobs.map((j, i) => { const x = this.together ? -108 + Math.floor(i / 2) * (w + 2) : -108 + i * (w + 2), y = this.together ? -52 + (i % 2) * 13 : -52, lit = on.includes(i); return `<g transform="translate(${x} ${y})"><rect width="${w}" height="11" rx="3" fill="${lit ? '#ffec17' : '#2b2a25'}"/><text class="lbl" x="${w / 2}" y="7.600" style="font-size:6px;fill:${lit ? '#111' : 'var(--ink)'}">${{ open: 'open', wait: 'wait', feed: 'feed', close: 'close' }[j]}</text></g>`; }).join('')}`;
  }
}
customElements.define('build-shot', BuildShot);
