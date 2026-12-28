import { Toy, clamp, still } from '../lib/toy';
import { LAST, judge, type Job } from '../lib/sequence';
import { BALL, FLOOR, bee, way } from './bee';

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
    this.$('scene').innerHTML = `<path class="ground" d="M-108 62H108"/><g transform="translate(-10 ${62 - FLOOR * 0.29}) scale(.29)">${bee(4)}</g><g data-ref="rows"></g>`; at(this.$('row'), 373.3, -83.6);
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
    const flows = this.result === 'good' || this.result === 'left' || this.result === 'slow', open = this.stop > 0.5; at(this.$('wheel'), 0, 0, this.wheel); this.$$('belt').forEach((b) => at(b, 0, 0, b.hasAttribute('data-back') ? -this.belt : this.belt)); at(this.$('roller'), 0, 0, this.belt);
    this.$('gate').style.display = open ? 'none' : ''; this.$('aside').style.display = open ? '' : 'none';
    this.$$('ball').forEach((b, i) => { const s = (flows ? this.fed * 620 : Math.min(3, this.fed * 95)) - i * BALL, weak = this.result === 'slow' && i === 0, [x, y] = way(s, weak ? 0.0026 : undefined); at(b, x, y, s * 0.7); b.style.display = y < -700 || (!weak && x < -420) ? 'none' : ''; });
    const on = this.active, w = 34; this.$('rows').innerHTML = `<text class="lbl start" x="-108" y="-57">${this.t.list}${this.jobs.length ? '' : `: ${this.t.empty}`}</text>${this.jobs.map((j, i) => { const x = this.together ? -108 + Math.floor(i / 2) * (w + 2) : -108 + i * (w + 2), y = this.together ? -52 + (i % 2) * 13 : -52, lit = on.includes(i); return `<g transform="translate(${x} ${y})"><rect width="${w}" height="11" rx="3" fill="${lit ? '#ffec17' : '#2b2a25'}"/><text class="lbl" x="${w / 2}" y="7.600" style="font-size:6px;fill:${lit ? '#111' : 'var(--ink)'}">${{ open: 'open', wait: 'wait', feed: 'feed', close: 'close' }[j]}</text></g>`; }).join('')}`;
  }
}
customElements.define('build-shot', BuildShot);
