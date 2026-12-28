import { Toy, clamp, still } from '../lib/toy';

const INCOME = [['sponsors', 3500], ['school', 1500], ['fair', 1000]] as const, TOTAL = 6000;
class HalfPageBudget extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const cost = (['parts', 'travel', 'events'] as const).map((k) => Number(this.value(k))), sum = cost.reduce((a, b) => a + b, 0), rest = TOTAL - sum, k = 208 / Math.max(TOTAL, sum), money = (n: number) => n.toLocaleString('en-US');
    const bar = (y: number, items: readonly (readonly [string, number])[], colors: string[]) => { let x = -104; return items.map(([name, n], i) => { const w = n * k, at = x; x += w; return w ? `<rect x="${at.toFixed(1)}" y="${y}" width="${Math.max(0, w - 1).toFixed(1)}" height="24" rx="2" fill="${colors[i]}"/>${w > 26 ? `<text class="lbl" x="${(at + w / 2).toFixed(1)}" y="${y + 15}" style="font-size:7px;fill:#111">${this.t[name]}</text>` : ''}` : ''; }).join(''); };
    this.$('scene').innerHTML = `<text class="lbl start" x="-104" y="-36">${this.t.in}</text>${bar(-30, INCOME, ['#f4f1e8', '#d8d4c8', '#bdb9ad'])}<text class="lbl start" x="-104" y="14">${this.say('out', { n: money(sum) })}</text>${bar(20, [['pParts', cost[0]!], ['pTravel', cost[1]!], ['pEvents', cost[2]!]], rest < 0 ? ['#ff7b8e', '#ff9aa8', '#ffb8c2'] : ['#ffec17', '#e8d400', '#cdbb00'])}<path d="M${(-104 + TOTAL * k).toFixed(1)} -32V46" stroke="#fff" stroke-width="1" stroke-dasharray="3 2"/>`;
    ['parts', 'travel', 'events'].forEach((n, i) => this.text(`${n}Out`, `${money(cost[i]!)} €`)); this.text('rest', `${money(rest)} €`);
    const key = rest < 0 ? 'over' : cost[1]! < 1000 ? 'home' : !cost[2] ? 'alone' : rest < 500 ? 'thin' : 'good'; this.status(this.say(key, { n: money(-rest) }), key === 'good' ? 'good' : key === 'thin' ? 'plain' : 'bad');
  }
}
customElements.define('half-page-budget', HalfPageBudget);

/** Eight groups, each stays four seasons: one to learn, two to build, one to teach. */
const X = (s: number) => -104 + (s - 1) * 41.6;
class FiveYears extends Toy {
  now = 1; on = false;
  setup() {
    this.$('scene').innerHTML = `<rect data-ref="col" y="-50" width="41.600" height="108" fill="#ffec17" opacity=".14"/>${[1, 2, 3, 4, 5].map((s) => `<text class="lbl" x="${X(s) + 20.8}" y="-54" style="font-size:6.500px">${this.say('season', { n: s })}</text>`).join('')}<g data-ref="rows"></g>`;
    this.onChange(() => { this.now = 1; this.on = false; this.draw(); this.status(this.t.ask!); }); this.$('go').addEventListener('click', () => { this.now = still.matches ? 5 : 1; this.on = !still.matches; this.draw(); this.tell(); this.wake(); }); this.draw(); this.status(this.t.ask!);
  }
  get teach() { return this.querySelector<HTMLInputElement>('input[name="teach"]')!.checked; }
  get season() { return Math.min(5, Math.floor(this.now + 0.001)); }
  tell() { const n = this.season; if (n === 5) this.status(this.t[this.teach ? 'good' : 'bad']!, this.teach ? 'good' : 'bad'); else this.status(this.say(this.teach || n < 2 ? 'run' : 'fade', { n })); }
  tick(dt: number) { if (!this.on) return false; const was = this.season; this.now = Math.min(5, this.now + dt / 1.7); if (this.season !== was) this.tell(); if (this.now >= 5) this.on = false; this.draw(); return this.on; }
  draw() {
    const teach = this.teach, seen = X(this.now) + 41.6; this.$('col').setAttribute('x', X(this.now).toFixed(1));
    this.$('rows').innerHTML = Array.from({ length: 8 }, (_, g) => { const from = g - 2, y = -48 + g * 13.2; return ([['learn', 0, 1, '#8e8b81'], ['build', 1, 2, '#f4f1e8'], [teach ? 'lead' : 'gone', 3, 1, teach ? '#ffec17' : '#ff7b8e']] as const).map(([k, a, n, c]) => { const x0 = Math.max(-104, X(from + a)), x1 = Math.min(104, X(from + a + n)), w = clamp(x1, -104, seen) - x0, weak = !teach && from > 0; return w > 0.5 ? `<rect x="${x0.toFixed(1)}" y="${y.toFixed(1)}" width="${(w - 1).toFixed(1)}" height="11" rx="2" fill="${c}" opacity="${weak ? Math.max(0.2, 0.75 - from * 0.13) : 1}"/>${w > 24 ? `<text class="lbl" x="${(x0 + w / 2).toFixed(1)}" y="${(y + 8).toFixed(1)}" style="font-size:6.500px;fill:${weak ? '#fff' : '#111'}">${this.t[k]}</text>` : ''}` : ''; }).join(''); }).join('');
  }
}
customElements.define('five-years', FiveYears);
