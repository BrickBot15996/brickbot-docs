import { Toy, clamp, still } from '../lib/toy';
import { draw, plate, ring, type Slab } from '../lib/turntable';
import { spin } from '../lib/spin';

const PLAY = 0.1, OUT = 20, RADIUS = 48; // mm of play in a bearing, from the outer bearing to the wheel, and the wheel's radius
class HoldShaft extends Toy {
  a = 0;
  setup() { this.onChange(() => { this.draw(1); this.wake(); }); this.draw(1); }
  tick(_dt: number, now: number) { if (still.matches) return false; this.draw(Math.sin(now * 5)); return true; }
  draw(k: number) {
    const d = Number(this.value('d')), one = d === 0, lean = one ? 0.06 : PLAY / d, move = lean * RADIUS, big = clamp(lean * 6, 0, 0.36) * k, deg = ((big * 180) / Math.PI).toFixed(2); this.text('d', one ? this.t.one! : this.say('mm', { n: d }));
    const bearing = (x: number) => `<rect class="sk-plate" x="${x - 3}" y="-34" width="6" height="68"/><rect class="shaft__bearing" x="${x - 4}" y="-13" width="8" height="26" rx="1.500"/>`;
    this.$('scene').innerHTML = `${bearing(0)}${one ? '' : bearing(-d)}<g transform="rotate(${deg})"><rect class="shaft__rod" x="-96" y="-4" width="126" height="8" rx="1"/><rect class="sk-part" x="${OUT - 7}" y="-${RADIUS}" width="14" height="${RADIUS * 2}" rx="4"/></g><path class="sk-limit" d="M${OUT} -58V58"/>`;
    this.status(this.say(one ? 'single' : d < 24 ? 'close' : 'far', { n: this.num(move, move < 0.95 ? 2 : 1) }), d < 24 ? 'bad' : 'good');
  }
}
customElements.define('hold-shaft', HoldShaft);

const HEX = ring(4, 0, 0, 6), WHITE = '#f4f1e8', GREY = '#8e8b81', YELLOW = '#ffec17', four = [[8, 8], [-8, 8], [-8, -8], [8, -8]].map(([x, y]) => ring(2, x, y, 12));
type Piece = { name: string; go: number; slab: Slab };
const PIECES: Piece[] = [ // back to front
  { name: 'collar', go: -92, slab: { outline: ring(9.5), holes: [HEX], z0: -34, z1: -28, color: YELLOW } },
  { name: 'bearing', go: -66, slab: { outline: ring(7), holes: [HEX], z0: -27, z1: -22, color: YELLOW } },
  { name: 'plate', go: -44, slab: { outline: plate(48, 48, 6), holes: [ring(7), ...[[-16, -16], [16, -16], [16, 16], [-16, 16]].map(([x, y]) => ring(2, x, y, 12))], z0: -26, z1: -23, color: GREY } },
  { name: 'spacer', go: -20, slab: { outline: ring(5.5), holes: [HEX], z0: -22, z1: -8, color: WHITE } },
  { name: 'shaft', go: 0, slab: { outline: HEX, z0: -38, z1: 18, color: GREY } },
  { name: 'wheel', go: 26, slab: { outline: ring(38, 0, 0, 48), holes: [ring(7), ...four, ...[0, 1, 2, 3, 4, 5].map((i) => ring(6.5, 23 * Math.cos((i * Math.PI) / 3), 23 * Math.sin((i * Math.PI) / 3), 18))], z0: -7, z1: 7, color: WHITE } },
  { name: 'hub', go: 58, slab: { outline: ring(14), holes: [HEX, ...four], z0: 7, z1: 14, color: YELLOW } },
];
class WheelApart extends Toy {
  view = { yaw: 52, pitch: 16 }; pick = '';
  setup() {
    spin(this.querySelector('svg')!, this.view, () => this.draw()); this.onChange(() => this.draw());
    this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('button[data-part]'); if (!b) return; this.pick = this.pick === b.dataset.part ? '' : b.dataset.part!; const open = this.querySelector<HTMLInputElement>('input')!; if (this.pick && Number(open.value) < 60) open.value = '100'; this.draw(); }); this.draw();
  }
  draw() {
    const open = Number(this.value('open')) / 100, slabs = PIECES.flatMap(({ name, go, slab }) => { const d = go * open, color = !this.pick || this.pick === name ? slab.color : '#3a3832', cut = name === 'shaft' ? [[-38, -28], [-28, -22], [-22, -8], [-8, 7], [7, 14], [14, 18]] : [[slab.z0, slab.z1]]; return cut.map(([z0, z1]) => ({ ...slab, color, z0: z0! + d, z1: z1! + d })); });
    this.$('scene').innerHTML = draw(slabs.sort((p, q) => p.z0 + p.z1 - q.z0 - q.z1), this.view.yaw, this.view.pitch);
    this.querySelectorAll<HTMLElement>('button[data-part]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === this.pick))); this.status(this.t[this.pick ? `why_${this.pick}` : 'ask']!);
  }
}
customElements.define('wheel-apart', WheelApart);

/** Seen from the side, a spinning thing shows as marks that travel over it. */
const marks = (x: number, w: number, r: number, a: number, n: number) => Array.from({ length: n }, (_, i) => a + (i * 2 * Math.PI) / n).filter((q) => Math.cos(q) > 0.08).map((q) => `<path class="axle__mark" style="opacity:${(0.25 + 0.75 * Math.cos(q)).toFixed(2)}" d="M${x} ${(r * Math.sin(q)).toFixed(2)}h${w}"/>`).join('');
class LiveDead extends Toy {
  a = 0.4;
  setup() { this.draw(); this.status(this.t.text!); }
  tick(dt: number) { if (still.matches) return false; this.a += dt * 2.2; this.draw(); return true; }
  draw() {
    const one = (cx: number, live: boolean) => {
      const plates = [-34, 34].map((x) => `<rect class="sk-plate" x="${x - 3}" y="-40" width="6" height="80"/>`).join(''), rod = `<rect class="${live ? 'axle__spin' : 'axle__rest'}" x="-42" y="-4.500" width="84" height="9" rx="1"/>${live ? marks(-42, 84, 4.5, this.a, 3) : ''}`;
      const wheel = `<rect class="axle__spin" x="-11" y="-34" width="22" height="68" rx="3"/>${marks(-11, 22, 34, this.a, 14)}`, inside = live ? '<rect class="axle__spin is-hub" x="11" y="-11" width="8" height="22" rx="1"/>' : '', bearings = (live ? [-34, 34] : [-15, 15]).map((x) => `<rect class="shaft__bearing" x="${x - 4}" y="-11" width="8" height="22" rx="1.500"/>`).join(''), ends = live ? '' : [-41, 41].map((x) => `<rect class="axle__rest" x="${x - 4}" y="-9" width="8" height="18" rx="1.500"/>`).join('');
      return `<g transform="translate(${cx} 0)">${rod}${wheel}${inside}${plates}${bearings}${ends}<text class="sk-text" y="56">${live ? this.t.live : this.t.dead}</text></g>`;
    }; this.$('scene').innerHTML = one(-52, true) + one(52, false);
  }
}
customElements.define('live-dead', LiveDead);

class FlangeSide extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const kind = this.value('kind'), push = Number(this.value('push')) / 100, out = kind === 'inside' ? 0 : push * (kind === 'plain' ? 34 : 40), gone = out > 14; // the load pushes the shaft to the right, out of the plate
    const bearing = kind === 'plain' ? '<rect class="shaft__bearing" x="-10" y="-22" width="20" height="44" rx="2"/>' : kind === 'inside' ? '<path class="shaft__bearing" d="M-10 -22h20v44h-20v5h-6v-54h6z"/>' : '<path class="shaft__bearing" d="M10 -22h-20v44h20v5h6v-54h-6z"/>';
    this.$('scene').innerHTML = `<path class="sk-plate" d="M-10 -56h20v34h-20zM-10 22h20v34h-20z"/><g transform="translate(${out.toFixed(1)} 0)"><rect class="shaft__rod" x="-74" y="-8" width="132" height="16" rx="1"/><rect class="shaft__collar" x="-34" y="-17" width="${kind === 'inside' ? 18 : 24}" height="34" rx="2"/>${bearing}</g><path class="pull" d="M66 0h${(10 + push * 14).toFixed(0)}m-6 -6l6 6l-6 6"/><text class="sk-text" x="-72" y="52" style="text-anchor:start">${this.t.in}</text><text class="sk-text" x="88" y="52" style="text-anchor:end">${this.t.out}</text>`;
    this.status(this.t[push < 0.05 ? 'start' : kind === 'inside' ? 'holds' : gone ? 'gone' : 'slips']!, push < 0.05 ? 'plain' : kind === 'inside' ? 'good' : 'bad');
  }
}
customElements.define('flange-side', FlangeSide);
