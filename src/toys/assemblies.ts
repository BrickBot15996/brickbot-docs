import { Toy, clamp, holdPage } from '../lib/toy';
import { draw, plate, ring, type Slab } from '../lib/turntable';
import { spin, spot } from '../lib/spin';
import { cube, row } from '../lib/cad';

const HEX = ring(4, 0, 0, 6), BORE = ring(7), STEEL = '#8e8b81', side = [ring(2, -24, 0, 14), ring(2, 24, 0, 14), ring(2, 0, 24, 14), ring(2, 0, -24, 14)];
class DropIn extends Toy {
  view = { yaw: 48, pitch: 20 };
  setup() { spin(this.querySelector('svg[role="img"]')!, this.view, () => this.draw()); this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const at = Number(this.value('at')) / 100, step = (i: number) => { const k = clamp(at * 3.2 - i * 0.75, 0, 1); return (1 - k) ** 2; }, a = step(0), b = step(1), c = step(2), color = '#93b4cc';
    const slabs: Slab[] = [ // back to front
      { outline: BORE, holes: [HEX], z0: -29 - 34 * b - 40 * a, z1: -23 - 34 * b - 40 * a, color: '#ffec17' },
      { outline: plate(66, 66, 10), holes: [BORE, ...side], z0: -28 - 40 * a, z1: -24 - 40 * a, color },
      { outline: HEX, z0: -40 - 92 * c, z1: 40 - 92 * c, color: STEEL },
      { outline: plate(66, 66, 10), holes: [BORE, ...side], z0: 24 + 40 * a, z1: 28 + 40 * a, color },
      { outline: BORE, holes: [HEX], z0: 23 + 34 * b + 40 * a, z1: 29 + 34 * b + 40 * a, color: '#ffec17' }, ...(c < 0.35 ? [{ outline: HEX, z0: 29, z1: 40 - 92 * c, color: STEEL }].filter((o) => o.z1 > o.z0) : []),
    ];
    this.$('scene').innerHTML = draw(slabs.sort((p, q) => p.z0 + p.z1 - q.z0 - q.z1), this.view.yaw, this.view.pitch);
    this.$('cube').innerHTML = cube(this.view.yaw, this.view.pitch); this.status(this.t[at < 0.05 ? 's0' : a > 0.02 ? 's1' : b > 0.02 ? 's2' : c > 0.01 ? 's3' : 's4']!, c <= 0.01 ? 'good' : 'plain');
  }
}
customElements.define('drop-in', DropIn);

const RIGHT = { hinge: 'revolute', slide: 'slider', bracket: 'fastened' } as const;
class PickMate extends Toy {
  x = 0; y = 0; a = 0; job = 'hinge';
  setup() {
    const g = this.$('scene'); g.classList.add('grab'); holdPage(g); let on = false, sx = 0, sy = 0, sa = 0, old = { x: 0, y: 0, a: 0 };
    g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); const q = spot(e as PointerEvent, g); sx = q.x; sy = q.y; sa = Math.atan2(q.y, q.x + 40); old = { x: this.x, y: this.y, a: this.a }; e.preventDefault(); });
    g.addEventListener('pointermove', (e) => {
      if (!on) return; const q = spot(e as PointerEvent, g), m = this.value('mate');
      if (m === 'none') { this.x = clamp(old.x + q.x - sx, -60, 60); this.y = clamp(old.y + q.y - sy, -40, 40); this.a = old.a + (q.x - sx) * 0.25; } else if (m === 'slider') this.x = clamp(old.x + q.x - sx, -20, 60); else if (m === 'revolute') { const d = Math.atan2(q.y, q.x + 40) - sa; this.a = old.a + (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI; } this.draw();
    });
    for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; });
    this.onChange(() => { const job = this.value('job'); if (job !== this.job) { this.job = job; this.querySelector<HTMLInputElement>('[data-name="mate"][value="none"]')!.checked = true; } if (this.value('mate') === 'none') { this.x = 22; this.y = -24; this.a = -14; } else { this.x = this.y = this.a = 0; } this.draw(); });
    this.x = 22; this.y = -24; this.a = -14; this.draw();
  }
  draw() {
    const job = this.value('job') as keyof typeof RIGHT, m = this.value('mate'), move = `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) rotate(${this.a.toFixed(1)} -40 0)`;
    const fixed = { hinge: '<rect class="sk-plate" x="-72" y="-34" width="44" height="68" rx="5"/>', slide: '<rect class="sk-plate" x="-76" y="-7" width="152" height="14" rx="3"/>', bracket: '<rect class="sk-plate" x="-76" y="-10" width="152" height="44" rx="4"/>' }[job];
    const part = { hinge: '<rect class="sk-part" x="-48" y="-8" width="104" height="16" rx="8"/><circle class="sk-hole" cx="-40" r="3"/>', slide: '<rect class="sk-part" x="-58" y="-17" width="36" height="34" rx="5"/><circle class="sk-hole" cx="-50" cy="-11" r="2"/><circle class="sk-hole" cx="-30" cy="-11" r="2"/>', bracket: '<path class="sk-part" d="M-54 -44h14v36h34v14h-48z"/><circle class="sk-hole" cx="-34" cy="-1" r="2.500"/><circle class="sk-hole" cx="-16" cy="-1" r="2.500"/>' }[job];
    this.$('scene').innerHTML = `${fixed}<g transform="${move}">${part}</g>`; const name = m === 'none' ? '' : `${m[0]!.toUpperCase()}${m.slice(1)} 1`; this.text('title', name || 'Mate'); this.$('mates').innerHTML = name ? row({ icon: m as 'fastened', name, state: 'on' }) : ''; this.querySelectorAll('[data-tool]').forEach((el) => el.toggleAttribute('data-on', (el as HTMLElement).dataset.tool === m)); const ok = RIGHT[job] === m; this.status(m === 'none' ? this.t.none! : ok ? this.t[`ok_${job}`]! : this.t[`no_${m}`]!, m === 'none' ? 'plain' : ok ? 'good' : 'bad');
  }
}
customElements.define('pick-mate', PickMate);

const HIT = 24, ROOM = 12; // the arm touches the plate below 24 degrees
class ArmLimit extends Toy {
  limit = 0;
  setup() {
    this.onChange(() => { const i = this.querySelector('input')!; if (Number(i.value) < this.limit) i.value = String(this.limit); this.draw(); });
    this.$('set').addEventListener('click', () => { this.limit = Number(this.value('a')); this.draw(true); }); this.$('clear').addEventListener('click', () => { this.limit = 0; this.draw(); }); this.draw();
  }
  draw(asked = false) {
    const a = Number(this.value('a')), crash = a < HIT, at = (d: number, r: number) => `${(-30 + r * Math.cos((d * Math.PI) / 180)).toFixed(1)} ${(-14 - r * Math.sin((d * Math.PI) / 180)).toFixed(1)}`; this.text('a', `${a}°`); this.$<HTMLElement>('clear').hidden = !this.limit; this.$('box').toggleAttribute('data-on', !!this.limit); this.text('min', this.limit ? `${this.limit}° – 180°` : '–');
    this.$('scene').innerHTML = `<path class="ground" d="M-100 20H100"/><rect class="sk-plate" x="-62" y="-14" width="64" height="30" rx="4"/><rect class="sk-plate ${crash ? 'is-bad' : ''}" x="30" y="-32" width="8" height="48" rx="1.500"/>${this.limit ? `<path class="sk-limit" d="M-30 -14L${at(this.limit, 76)}"/><path class="sk-safe" d="M${at(this.limit, 30)}A30 30 0 0 0 ${at(180, 30)}"/>` : ''}<g transform="translate(-30 -14) rotate(${-a})"><rect class="sk-part ${crash ? 'is-bad' : ''}" x="-6" y="-5" width="76" height="10" rx="5"/><circle class="sk-hole" r="2.500"/></g>`;
    if (crash) this.status(this.t[asked ? 'badLimit' : 'crash']!, 'bad'); else if (this.limit && this.limit < HIT) this.status(this.t.badLimit!, 'bad'); else if (this.limit) this.status(this.t[this.limit > HIT + ROOM ? 'waste' : 'safe']!, this.limit > HIT + ROOM ? 'plain' : 'good'); else this.status(this.t.free!);
  }
}
customElements.define('arm-limit', ArmLimit);
