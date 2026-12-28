import { Toy, clamp } from '../lib/toy';
import { lay, put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const TUBE = 'stroke="#b4b1a8" stroke-width="6" stroke-linecap="round" fill="none"', CLAW = `<path d="M0 -9V9M0 -9H14M0 9H14" fill="none" stroke="#c9c5b8" stroke-width="4" stroke-linecap="round"/><rect x="8" y="-5.500" width="24" height="11" rx="1.500" fill="#e8c400"/>`;
class HoldOut extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 58H104"/><path d="M-62 58V4" stroke="#55524a" stroke-width="10"/><g data-ref="arm" transform="translate(-62 0)"><path d="M0 0H140" ${TUBE}/>${put('gear-big', 0, 0, 0.42)}<g data-ref="w"><g data-ref="hang"><path d="M0 0V12" stroke="#c9c5b8" stroke-width="1.500"/><circle cy="22" r="10" class="fillhot"/><text class="lbl" y="24.700" style="fill:#000;font-weight:800">1 kg</text></g></g></g><path data-ref="arrow" class="force" stroke-width="3"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const r = Number(this.value('r')), a = Number(this.value('a')), x = r * 3.3, t = r * Math.cos((a * Math.PI) / 180); this.$('arm').setAttribute('transform', `translate(-62 0) rotate(${-a})`); at(this.$('w'), x, 0); at(this.$('hang'), 0, 0, a); this.text('rOut', `${r} cm`); this.text('aOut', `${a}°`); this.text('torque', `${this.num(t)} kg·cm`); const s = clamp(t / 40, 0.02, 1) * 250; const e = (d: number) => { const q = ((-90 - d) * Math.PI) / 180; return `${(-62 + 26 * Math.cos(q)).toFixed(1)} ${(26 * Math.sin(q)).toFixed(1)}`; }; this.$('arrow').setAttribute('d', `M${e(-s / 2)}A26 26 0 ${s > 180 ? 1 : 0} 0 ${e(s / 2)}`); this.status(this.t[a > 80 ? 'up' : t > 30 ? 'far' : t < 14 ? 'near' : 'mid']!, t > 30 ? 'bad' : t < 14 ? 'good' : 'plain'); }
}
customElements.define('hold-out', HoldOut);

/** Tilt of the claw when the arm turns by `a`: a belt from a fixed pulley with `fixed` teeth to one with `own` teeth on the claw. */
export const clawTilt = (a: number, fixed: number, own: number) => a - (a * fixed) / own;
class KeepLevel extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 58H104"/><path d="M0 58V20" stroke="#55524a" stroke-width="12"/><g data-ref="arm"><path d="M0 0H74" ${TUBE}/><g data-ref="belt"><path data-ref="band" fill="none" stroke="#e8e4d8" stroke-width="1.800"/></g><g data-ref="hand">${CLAW}</g></g><g data-ref="p1"></g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const a = Number(this.value('a')), how = this.value('belt'), own = how === 'same' ? 1 : how === 'big' ? 2 : 0.5, tilt = how === 'none' ? a : clawTilt(a, 1, own), r1 = 9, r2 = 9 * own; this.$('arm').setAttribute('transform', `translate(0 14) rotate(${-a})`); at(this.$('hand'), 74, 0, a - tilt); this.$('belt').style.display = how === 'none' ? 'none' : ''; this.$('band').setAttribute('d', `M0 ${-r1}L74 ${-r2}A${r2} ${r2} 0 0 1 74 ${r2}L0 ${r1}A${r1} ${r1} 0 0 1 0 ${-r1}Z`); this.$('p1').innerHTML = put('pulley-face', 0, 14, 0.7) + (how === 'none' ? '' : `<path d="M0 14V6" class="hot" stroke-width="2"/>`);
    this.text('tilt', `${Math.round(tilt)}°`); this.$('tilt').toggleAttribute('data-bad', Math.abs(tilt) > 5); this.text('aOut', `${a}°`); this.status(this.t[`is_${how}`]!, how === 'same' ? 'good' : a > 15 ? 'bad' : 'plain');
  }
}
customElements.define('keep-level', KeepLevel);

class BeltBars extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `${[-72, 24].map((x, i) => `<g transform="translate(${x} 18)"><path d="M0 40V0" stroke="#55524a" stroke-width="10"/><g fill="var(--yellow)" opacity=".13"><path data-ref="sweep"/>${i ? '<path data-ref="sweep" transform="translate(0 18)"/>' : ''}</g>${i ? `<path d="M0 18V0" stroke="#55524a" stroke-width="10"/><path data-ref="b1" ${TUBE}/><path data-ref="b2" ${TUBE}/>` : `<path data-ref="b0" ${TUBE}/>${put('pulley-face', 0, 0, 0.6)}`}<g data-ref="hand">${CLAW}</g><text class="lbl" y="50">${this.t[i ? 'bars' : 'belt']}</text></g>`).join('')}<path class="ground" d="M-104 58H104"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const a = (Number(this.value('a')) * Math.PI) / 180, L = 44, x = L * Math.cos(a), y = -L * Math.sin(a); this.$('b0').setAttribute('d', `M0 0L${x} ${y}`); this.$('b1').setAttribute('d', `M0 0L${x} ${y}`); this.$('b2').setAttribute('d', `M0 18L${x} ${y + 18}V${y}`); this.$$('hand').forEach((h) => at(h, x, y)); const e = [Math.cos(-0.5), Math.cos(2.2)].map((c, i) => [L * c, -L * Math.sin([-0.5, 2.2][i]!)]); this.$$('sweep').forEach((s) => s.setAttribute('d', `M0 0L${e[0]!.join(' ')}A${L} ${L} 0 0 0 ${e[1]!.join(' ')}Z`)); const v = Number(this.value('a')); this.status(this.t[v > 85 ? 'cross' : 'same']!, v > 85 ? 'bad' : 'plain'); }
}
customElements.define('belt-bars', BeltBars);

class AddSpring extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 58H104"/><path d="M-40 58V-46" stroke="#55524a" stroke-width="9"/><g data-ref="arm"><path d="M0 0H104" ${TUBE}/>${put('gear-face', 0, 0, 0.6)}<g data-ref="load"><circle cx="100" r="9" class="fillhot"/></g></g><path data-ref="spring" fill="none" stroke="#b98cff" stroke-width="2.500" stroke-linejoin="round"/><path data-ref="net" class="force" stroke-width="3.500"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const a = Number(this.value('a')), k = Number(this.value('k')) / 100, r = (a * Math.PI) / 180, need = Math.cos(r), hook = 34, hx = hook * Math.cos(r), hy = -hook * Math.sin(r); this.$('arm').setAttribute('transform', `translate(-40 10) rotate(${-a})`);
    // a spring with no length of its own, hooked right above the shaft, gives a turning force that falls with cos(a), just like the weight's
    const give = k * need * 1.25, net = need - give, bx = -40, by = -44, ex = -40 + hx, ey = 10 + hy, n = 9; let d = `M${bx} ${by}`; for (let i = 1; i < n; i++) { const f = i / n, w = (i % 2 ? 1 : -1) * 3.4, L = Math.hypot(ex - bx, ey - by); d += `L${(bx + (ex - bx) * f - ((ey - by) / L) * w).toFixed(1)} ${(by + (ey - by) * f + ((ex - bx) / L) * w).toFixed(1)}`; } this.$('spring').setAttribute('d', k ? `${d}L${ex} ${ey}` : '');
    const tx = -40 + 100 * Math.cos(r), ty = 10 - 100 * Math.sin(r), l = net * 34; this.$('net').setAttribute('d', Math.abs(net) < 0.06 ? '' : `M${tx} ${ty}v${l.toFixed(1)}m-4 ${l > 0 ? -5 : 5}l4 ${l > 0 ? 5 : -5}l4 ${l > 0 ? -5 : 5}`); this.text('motor', `${Math.round(Math.abs(net / 1) * 100)}%`); this.status(this.t[!k ? 'none' : net > 0.12 * need + 0.02 ? 'weak' : net < -0.12 * need - 0.02 ? 'strong' : 'float']!, !k || net > 0.12 ? 'plain' : net < -0.12 ? 'bad' : 'good');
  }
}
customElements.define('add-spring', AddSpring);

class PivotLink extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g transform="translate(-46 56) scale(.24)">${lay('chassis-side')}</g><rect x="2" y="34" width="14" height="10" rx="2" fill="#b3274a"/><path data-ref="trail" class="hot" stroke-width="1.200" stroke-dasharray="2 3"/><path data-ref="links" ${TUBE} style="stroke-width:3.500"/><g data-ref="head"><path d="M-12 -8H16L20 6H-8Z" class="darkpart" stroke="#8e8b81"/><g transform="translate(15 3)">${put('roller-side', 0, 0, 0.32)}</g></g>`; this.onChange(() => this.draw()); this.draw(); }
  pose(v: number, how: string): [number, number, number] { const a = how === 'pivot' ? -1.15 + v * 2.1 : -1.35 + v * 2.15, x = how === 'pivot' ? -10 : 6, y = how === 'pivot' ? -4 : 2; return [x + 52 * Math.cos(a), y + 52 * Math.sin(a), how === 'pivot' ? (a * 180) / Math.PI - 20 : 0]; }
  draw() {
    const v = Number(this.value('down')) / 100, how = this.value('how'), [x, y, a] = this.pose(v, how); at(this.$('head'), x, y, how === 'pivot' ? a : 0); this.$('trail').setAttribute('d', `M${Array.from({ length: 21 }, (_, i) => this.pose(i / 20, how)).map(([p, q, w]) => { const c = how === 'pivot' ? (w * Math.PI) / 180 : 0; return `${(p + 15 * Math.cos(c) - 3 * Math.sin(c)).toFixed(1)} ${(q + 15 * Math.sin(c) + 3 * Math.cos(c)).toFixed(1)}`; }).join('L')}`);
    this.$('links').setAttribute('d', how === 'pivot' ? `M-10 -4L${x} ${y}` : `M6 2L${x} ${y}M-8 2L${x - 14} ${y}`); this.status(this.t[v < 0.05 ? 'ask' : `${how}${v > 0.95 ? '2' : '1'}`]!, v > 0.95 ? 'good' : 'plain');
  }
}
customElements.define('pivot-link', PivotLink);

class UnevenFloor extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<g data-ref="world"><path d="M-260 60V52H-20L0 38H40L60 52H260V60Z" class="solidpart"/></g><g transform="translate(-44 52)"><g data-ref="bot"><g transform="scale(.24)">${lay('chassis-side')}</g></g></g><g data-ref="head"><path d="M-42 -16L0 0" ${TUBE} style="stroke-width:4"/>${put('roller-side', 0, 0, 0.4)}</g><path data-ref="hit" class="bad" stroke-width="3"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() { const s = 60 - Number(this.value('x')) * 1.6, h = (x: number) => { const u = x - s; return u < -20 || u > 60 ? 0 : u < 0 ? ((u + 20) / 20) * 14 : u < 40 ? 14 : ((60 - u) / 20) * 14; }, floor = h(28), soft = this.value('how') === 'soft', lift = soft ? floor : 0; at(this.$('world'), s, 0); at(this.$('head'), 28, 40 - lift); const crash = !soft && floor > 2, up = crash ? Math.min(9, floor * 0.6) : 0; at(this.$('bot'), 0, -up * 0.3, -up * 0.5); this.$('hit').setAttribute('d', crash ? 'M40 24l8 -8M44 32l11 -3M36 18l3 -10' : ''); this.status(this.t[crash ? 'crash' : floor > 2 ? 'ride' : soft ? 'soft0' : 'hard0']!, crash ? 'bad' : floor > 2 ? 'good' : 'plain'); }
}
customElements.define('uneven-floor', UnevenFloor);
