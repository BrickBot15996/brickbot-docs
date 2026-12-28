import { Toy, clamp, holdPage } from '../lib/toy';
import { spot } from '../lib/spin';
import { SIDE, bend } from '../lib/channel';

const GRID = Array.from({ length: 20 }, (_, i) => [0, 1, 2, 3].map((j) => [8 + i * 8, 8 + j * 8] as const)).flat(), OURS = [0, 1, 2, 3, 4].flatMap((i) => [0, 1].map((j) => [8 + i * 8, 8 + j * 8] as const));
class PatternSlide extends Toy {
  x = 51; y = 13;
  setup() {
    this.$('scene').innerHTML = `<rect class="sk-plate" width="168" height="40" rx="3"/>${GRID.map(([x, y]) => `<circle class="sk-hole" cx="${x}" cy="${y}" r="2"/>`).join('')}<g class="grab" data-ref="ours" tabindex="0" role="application" aria-label="${this.t.hint}"><rect class="slide__plate" width="48" height="24" rx="4"/>${OURS.map(([x, y]) => `<circle class="sk-hole" data-ref="hole" cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`;
    const g = this.$('ours'); let on = false, dx = 0, dy = 0; holdPage(g);
    g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); const q = spot(e as PointerEvent, g); dx = q.x - this.x; dy = q.y - this.y; e.preventDefault(); });
    g.addEventListener('pointermove', (e) => { if (!on) return; const q = spot(e as PointerEvent, g); this.go(q.x - dx, q.y - dy); });
    for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; });
    g.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[(e as KeyboardEvent).key]; if (d) { e.preventDefault(); this.go(this.x + d[0]!, this.y + d[1]!); } }); this.draw();
  }
  go(x: number, y: number) { const near = (v: number) => (Math.abs(v - Math.round(v / 8) * 8) < 0.7 ? Math.round(v / 8) * 8 : v); this.x = near(clamp(x, -32, 152)); this.y = near(clamp(y, -20, 36)); this.draw(); }
  draw() {
    this.$('ours').setAttribute('transform', `translate(${this.x.toFixed(2)} ${this.y.toFixed(2)})`); let n = 0;
    this.$$('hole').forEach((h, i) => { const x = OURS[i]![0] + this.x, y = OURS[i]![1] + this.y, ok = x % 8 === 0 && y % 8 === 0 && x >= 8 && x <= 160 && y >= 8 && y <= 32; h.classList.toggle('is-ok', ok); if (ok) n++; });
    this.status(n === 0 ? this.t.none! : n === OURS.length ? this.t.all! : this.say('some', { n }), n ? 'good' : 'plain');
  }
}
customElements.define('pattern-slide', PatternSlide);

class BendIt extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const kg = Number(this.value('kg')), way = this.value('way') as 'flat' | 'edge'; this.text('kg', this.say('kilos', { n: kg }));
    const row = (kind: keyof typeof SIDE, y: number) => {
      const side = SIDE[kind], mm = bend(kg, side, way), sag = Math.min(34, mm * 8), tall = way === 'flat' ? side : 48, h = tall * 0.42, at = (x: number, up: number) => `${x.toFixed(1)} ${(y - up + sag * Math.sin((Math.PI * (x + 80)) / 160)).toFixed(2)}`, xs = Array.from({ length: 21 }, (_, i) => -80 + i * 8);
      const cut = way === 'flat' ? `M96 ${y}h20v${-side * 0.42}h-1.5v${side * 0.42 - 1.5}h-17v${-(side * 0.42 - 1.5)}h-1.5z` : `M98 ${y}v-20h${side * 0.42}v1.500h${-(side * 0.42 - 1.5)}v17h${side * 0.42 - 1.5}v1.500z`;
      return `<text class="sk-text" x="-80" y="${y - h - 9}" style="text-anchor:start">${this.t[kind]}</text><text class="sk-text is-main" x="80" y="${y - h - 9}" style="text-anchor:end">${this.say('mm', { n: this.num(mm, mm < 0.095 ? 2 : 1) })}</text><path class="sk-plate" d="M${xs.map((x) => at(x, h)).join('L')}L${xs.toReversed().map((x) => at(x, 0)).join('L')}Z"/><path class="bend__foot" d="M-80 ${y + 1}l-5 8h10zM80 ${y + 1}l-5 8h10z"/><path class="bend__cut" d="${cut}"/>${kg ? `<path class="pull" d="M0 ${y - h - 14 + sag}v11M-4 ${y - h - 7 + sag}l4 4l4 -4"/>` : ''}`;
    };
    this.$('scene').innerHTML = row('low', 0) + row('normal', 74); const low = bend(kg, SIDE.low, way); this.status(kg === 0 ? this.t.start! : way === 'edge' ? this.t.edge! : low > 1 ? this.t.flat! : this.t.little!, kg && way === 'flat' && low > 1 ? 'bad' : kg && way === 'edge' ? 'good' : 'plain');
  }
}
customElements.define('bend-it', BendIt);
