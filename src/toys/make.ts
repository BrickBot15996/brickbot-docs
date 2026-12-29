import { Toy, clamp, still } from '../lib/toy';
import { put } from '../lib/shots';
import { BIG, BOLTS, HOLES, OUTLINE, POCKETS, grams, hole } from '../lib/plate';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const SET = 'translate(-2 70) scale(.46)', bolts = BOLTS.map((h) => hole(h)).join('');

class OneVariable extends Toy {
  static lazy = true; made: number[] = [];
  setup() { this.made = BIG.map((h) => h[2]!); this.$('scene').innerHTML = `<g transform="${SET}"><path data-ref="plate" fill="#8d8f93" fill-rule="evenodd"/>${BIG.map(() => '<path data-ref="ring" class="hot" stroke-width="2.500"/>').join('')}</g>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const d = Number(this.value('d')), all = this.value('how') === 'variable', list = BIG.map((h, i) => ({ h, i })).filter(({ h }) => h[2]! === 7); this.text('dOut', `${d} mm`); list.forEach(({ i }, n) => { this.made[i] = all || n === 0 ? d / 2 : 7; });
    this.$('plate').setAttribute('d', OUTLINE + POCKETS.join('') + bolts + BIG.map((h, i) => hole([h[0]!, h[1]!, this.made[i]!])).join('')); this.$$('ring').forEach((r, i) => { const n = list.findIndex((l) => l.i === i); r.setAttribute('d', n < 0 ? '' : hole([BIG[i]![0]!, BIG[i]![1]!, this.made[i]!], 1.5)); (r as SVGElement).style.stroke = n > 0 && this.made[i] !== d / 2 ? 'var(--alarm)' : ''; });
    this.status(this.t[d === 14 ? 'ask' : all ? 'all' : 'one']!, d === 14 ? 'plain' : all ? 'good' : 'bad');
  }
}
customElements.define('one-variable', OneVariable);

class CutOut extends Toy {
  static lazy = true; cut = new Set<number>();
  setup() {
    this.$('scene').innerHTML = `<g transform="${SET}"><path data-ref="body" fill-rule="evenodd" d="${OUTLINE}${HOLES.join('')}"/>${POCKETS.map((d, i) => `<path data-ref="pocket" data-i="${i}" d="${d}" stroke-linejoin="round" class="pocket" tabindex="-1"/>`).join('')}<path data-ref="load" class="force" stroke-width="7" d="M-32.500 -165V-108M-46 -122L-32.500 -106L-19 -122"/></g>`;
    this.$$<SVGPathElement>('pocket').forEach((p, i) => p.addEventListener('click', () => { if (!this.cut.delete(i)) this.cut.add(i); this.draw(); })); this.$('all').addEventListener('click', () => { POCKETS.forEach((_, i) => this.cut.add(i)); this.draw(); }); this.$('none').addEventListener('click', () => { this.cut.clear(); this.draw(); }); this.onChange(() => this.draw()); this.draw();
  }
  draw() {
    const rib = Number(this.value('rib')), extra = (7 - rib) / 2, n = this.cut.size, part = n / POCKETS.length, g = grams([...this.cut], 3, extra), load = part * clamp((7 / rib) ** 2, 0, 9); // a rib half as wide bends about four times more easily, or worse
    this.$$('pocket').forEach((p, i) => { const on = this.cut.has(i); p.toggleAttribute('data-cut', on); p.setAttribute('stroke-width', on ? String(Math.max(0, extra * 2)) : '1'); }); const hue = load < 1.6 ? `color-mix(in oklab, #8d8f93, #e8c400 ${Math.round(clamp((load - 1) / 0.6, 0, 1) * 60)}%)` : `color-mix(in oklab, #e8a400, #e0364f ${Math.round(clamp((load - 1.6) / 3, 0, 1) * 100)}%)`; this.$('body').style.fill = hue;
    this.text('ribOut', `${rib} mm`); this.text('weight', `${Math.round(g)} g`); this.text('saved', `${Math.round((1 - g / grams([])) * 100)}%`); this.status(this.t[!n ? 'ask' : load > 3 ? 'weak' : load > 1.6 ? 'thin' : part > 0.9 ? 'ours' : 'more']!, load > 1.6 ? 'bad' : part > 0.9 ? 'good' : 'plain');
  }
}
customElements.define('cut-out', CutOut);

class ShaftGap extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<g data-ref="belt"><path data-ref="band" fill="none" stroke="#e8e4d8" stroke-width="3"/></g><g data-ref="a"></g><g data-ref="b"></g><path data-ref="dim" class="hot" stroke-width="1"/><text data-ref="mm" class="lbl big" y="-55" style="fill:var(--yellow)"></text>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const off = Number(this.value('off')) / 10, gears = this.value('kind') === 'gears', k = gears ? 2.1 : 1.6, right = gears ? 38.4 : 72, d = right + off, x = (d * k) / 2, pic = (r: number) => put(gears ? 'gear-face' : 'pulley-face', 0, 0, k, `transform="rotate(${r})"`); if (this.dataset.kind !== String(gears)) { this.dataset.kind = String(gears); this.$('a').innerHTML = pic(0); this.$('b').innerHTML = pic(gears ? 3.75 : 0); }
    at(this.$('a'), -x, 2); at(this.$('b'), x, 2); this.$('dim').setAttribute('d', `M${-x} -48H${x}M${-x} -52V2M${x} -52V2`); this.text('mm', `${this.num(d)} mm`); this.text('offOut', `${off > 0 ? '+' : ''}${this.num(off)} mm`); const r = 12 * k, sag = Math.max(0, -off) * 7; this.$('belt').style.display = gears ? 'none' : ''; this.$('band').setAttribute('d', `M${-x} ${2 - r}Q0 ${2 - r + sag} ${x} ${2 - r}A${r} ${r} 0 0 1 ${x} ${2 + r}Q0 ${2 + r + sag * 1.6} ${-x} ${2 + r}A${r} ${r} 0 0 1 ${-x} ${2 - r}Z`); this.$('band').style.stroke = !gears && off > 0.5 ? 'var(--alarm)' : '';
    const s = gears ? (off < -0.05 ? 'jam' : off <= 0.2 ? 'good' : off <= 0.8 ? 'play' : 'skip') : off < -1 ? 'slack' : off < -0.3 ? 'loose' : off <= 0.5 ? 'fits' : 'tight'; this.status(this.t[s]!, s === 'good' || s === 'fits' ? 'good' : s === 'play' || s === 'loose' ? 'plain' : 'bad');
  }
}
customElements.define('shaft-gap', ShaftGap);

class TwistIt extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 60H104"/><g data-ref="g"></g><path data-ref="arrow" class="force" stroke-width="3"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const f = Number(this.value('force')) / 100, n = Number(this.value('n')), lean = (f * 46) / (n * n * 0.32), tx = Math.min(44, lean); // the top of the front plate moves away from the back one
    const W = 104, H = 62, dx = 34, dy = -26, front = [[-70, 50], [-70 + W, 50], [-70 + W + tx, 50 - H + tx * 0.25], [-70 + tx * 0.25, 50 - H]], back = [[-70 + dx, 50 + dy], [-70 + dx + W, 50 + dy], [-70 + dx + W - tx * 0.2, 50 + dy - H], [-70 + dx, 50 + dy - H]], on = (q: number[][], u: number, v: number) => [0, 1].map((i) => q[0]![i]! * (1 - u) * (1 - v) + q[1]![i]! * u * (1 - v) + q[2]![i]! * u * v + q[3]![i]! * (1 - u) * v), poly = (q: number[][]) => `M${q.map((p) => p.map((c) => c.toFixed(1)).join(' ')).join('L')}Z`;
    const spots = [[0.06, 0.1], [0.94, 0.9], [0.94, 0.1], [0.06, 0.9], [0.5, 0.92], [0.5, 0.08], [0.06, 0.5], [0.94, 0.5]].slice(0, n), line = ([u, v]: number[]) => { const a = on(back, u!, v!), b = on(front, u!, v!); return `M${a.map((c) => c.toFixed(1)).join(' ')}L${b.map((c) => c.toFixed(1)).join(' ')}`; };
    this.$('g').innerHTML = `<path d="${poly(back)}" fill="#6d6f73" stroke="#a9abb0"/><path d="${spots.map(line).join('')}" stroke="#d9dade" stroke-width="5" stroke-linecap="round"/><path d="${spots.map(line).join('')}" stroke="#8b8d92" stroke-width="1.500"/><path d="${poly(front)}" fill="#a5a7ab" fill-opacity=".82" stroke="#e6e7ea"/>${spots.map(([u, v]) => { const [x, y] = on(front, u!, v!); return `<circle cx="${x}" cy="${y}" r="2.600" fill="#26251f"/>`; }).join('')}`;
    const [ax, ay] = front[2]!; this.$('arrow').setAttribute('d', f < 0.05 ? '' : `M${ax! + 4} ${ay! - 4}h${(f * 26).toFixed(1)}m-6 -5l6 5l-6 5`); this.text('nOut', String(n)); this.status(this.t[f < 0.05 ? 'ask' : tx > 18 ? 'twist' : tx > 6 ? 'some' : 'stiff']!, f < 0.05 ? 'plain' : tx > 18 ? 'bad' : tx > 6 ? 'plain' : 'good');
  }
}
customElements.define('twist-it', TwistIt);

/** Same strip, same size. `soft`: how far it bends per step of load; `give`: load where it changes for good; `end`: where it breaks. */
const STUFF: Record<string, { color: string; soft: number; give: number; end: number }> = { alu: { color: '#b9bbc0', soft: 0.24, give: 58, end: 999 }, poly: { color: '#a9d4ee', soft: 0.95, give: 999, end: 999 }, carbon: { color: '#3a3a3e', soft: 0.15, give: 999, end: 86 }, birch: { color: '#d9b27c', soft: 0.7, give: 999, end: 44 } };
class BendFour extends Toy {
  static lazy = true; most = 0; broken = false; stay = 0;
  setup() { this.$('scene').innerHTML = '<path d="M-106 -46H-70V40H-106Z" class="solidpart"/><path data-ref="old" fill="none" stroke="var(--ink-3)" stroke-width="1" stroke-dasharray="3 3" d="M-70 -20H88"/><path data-ref="strip" fill="none" stroke-width="7"/><g data-ref="bits"></g><path data-ref="arrow" class="force" stroke-width="3"/>'; this.onChange(() => { const s = this.value('stuff'); if (s !== this.dataset.s) { this.dataset.s = s; this.querySelector<HTMLInputElement>('input[type="range"]')!.value = '0'; this.broken = false; this.stay = this.most = 0; } this.draw(); }); this.dataset.s = this.value('stuff'); this.draw(); }
  draw() {
    const s = STUFF[this.value('stuff')]!, f = Number(this.value('load')); this.most = Math.max(this.most, f); if (f >= s.end) this.broken = true; if (f > s.give) this.stay = Math.max(this.stay, (f - s.give) * 1.1); const sag = Math.min(66, f * s.soft + this.stay), x1 = 88 - sag * 0.32, strip = this.$('strip'), y1 = -20 + sag; strip.style.stroke = s.color;
    if (this.broken) { strip.setAttribute('d', `M-70 -20Q-52 -20 -36 ${-19}`); this.$('bits').innerHTML = `<path d="M-26 26L58 40" stroke="${s.color}" stroke-width="7"/>${this.value('stuff') === 'birch' ? `<path d="M-36 -21l9 -3M-36 -18l12 2M-36 -16l7 5M-26 24l-10 -4M-26 28l-12 1" stroke="${s.color}" stroke-width="1.800"/>` : `<path d="M-32 -6l3 4M-24 -16l4 3M-14 4l2 4M-30 10l4 1" stroke="#77777d" stroke-width="2.500"/>`}`; } else { strip.setAttribute('d', `M-70 -20C-20 -20 ${x1 - 60} ${y1 - sag * 0.62} ${x1} ${y1}`); this.$('bits').innerHTML = ''; }
    this.$('arrow').setAttribute('d', this.broken || f < 3 ? '' : `M${x1} ${y1 - 8 - f * 0.22}V${y1 - 6}m-5 -5l5 5l5 -5`); const k = this.value('stuff'), back = f < 3 && this.most > 30; this.status(this.t[this.broken ? `${k}_end` : back ? `${k}_back` : f < 3 ? 'ask' : this.stay ? `${k}_stay` : `${k}_bend`]!, this.broken ? 'bad' : back && k === 'poly' ? 'good' : 'plain');
  }
}
customElements.define('bend-four', BendFour);

class LaserCut extends Toy {
  static lazy = true; on = false;
  setup() { this.querySelector<HTMLInputElement>('input[type="range"]')!.step = 'any'; const inside = [...HOLES, ...POCKETS]; this.$('scene').innerHTML = `<rect x="-86" y="-74" width="172" height="152" rx="2" fill="#d9b27c"/><path d="M-86 -50Q0 -58 86 -48M-86 -14Q-20 -24 86 -10M-86 26Q10 16 86 30M-86 58Q0 50 86 62" stroke="#b98d52" stroke-width=".800" fill="none"/><g data-ref="piece" transform="${SET}">${[...inside, OUTLINE].map((d) => `<path data-ref="line" d="${d}" pathLength="1" fill="none" stroke="#1d1206" stroke-width="2.400" stroke-dasharray="1 1" stroke-dashoffset="1"/>`).join('')}</g><g data-ref="dot"><circle r="6" fill="#ff5a3c" opacity=".35"/><circle r="2" fill="#fff3c4"/></g>`; this.onChange(() => { this.on = false; this.draw(); }); this.$('go').addEventListener('click', () => { this.querySelector<HTMLInputElement>('input[type="range"]')!.value = still.matches ? '100' : '0'; this.on = !still.matches; this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { if (!this.on) return false; const i = this.querySelector<HTMLInputElement>('input[type="range"]')!; i.value = String(Number(i.value) + dt * 11); if (Number(i.value) >= 100) this.on = false; this.draw(); return this.on; }
  draw() {
    const v = Number(this.value('at')) / 100, lines = this.$$<SVGPathElement>('line'), first = this.value('order') === 'outside', list = first ? [lines.at(-1)!, ...lines.slice(0, -1)] : lines, size = (l: SVGPathElement) => (l === lines.at(-1) ? 40 : 4), all = list.reduce((n, l) => n + size(l), 0); let left = v * all, tip: DOMPoint | undefined; const loose = first && v * all > 40;
    for (const l of list) { const k = clamp(left / size(l), 0, 1); l.setAttribute('stroke-dashoffset', String(1 - k)); if (k > 0 && k < 1) { const p = l.getPointAtLength(l.getTotalLength() * k); tip = new DOMPoint(p.x * 0.46 - 2, p.y * 0.46 + 70); } l.setAttribute('transform', loose && l !== lines.at(-1) ? 'translate(9 6)' : ''); left -= size(l); }
    this.$('dot').style.display = tip ? '' : 'none'; if (tip) at(this.$('dot'), tip.x + (loose ? 4 : 0), tip.y + (loose ? 3 : 0)); this.status(this.t[!v ? 'ask' : loose ? 'moved' : v === 1 ? 'done' : first ? 'outline' : v * all > all - 40 ? 'last' : 'inside']!, loose ? 'bad' : v === 1 ? 'good' : 'plain');
  }
}
customElements.define('laser-cut', LaserCut);

/** How each plastic comes out of the three tests: 0 fails, 1 so-so, 2 good. */
const TESTS: Record<string, Record<string, number>> = { pla: { heat: 0, hit: 0, bend: 1 }, petg: { heat: 1, hit: 1, bend: 1 }, abs: { heat: 2, hit: 2, bend: 1 }, tpu: { heat: 1, hit: 2, bend: 2 } };
class PrintTest extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = '<path class="ground" d="M-104 48H104"/><g data-ref="part"></g><g data-ref="tool"></g>'; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 1.6; }
  draw() {
    const p = this.value('plastic'), test = this.value('test'), r = TESTS[p]![test]!, t = clamp(this.t0 / 1.2, 0, 1), color = { pla: '#e8c400', petg: '#4aa3a0', abs: '#d5d2c8', tpu: '#8b3fd0' }[p]!; let a = 0, broken = false;
    if (test === 'heat') a = r === 0 ? 46 * t : r === 1 ? 9 * t : 0; else if (test === 'hit') { broken = r === 0 && t > 0.5; a = !broken && t > 0.4 ? (r === 2 && p === 'tpu' ? 24 : 7) * Math.max(0, 1 - (t - 0.4) * 1.9) : 0; } else a = r === 2 ? 44 * Math.sin(Math.PI * t) : 12 * Math.sin(Math.PI * t);
    const rad = (a * Math.PI) / 180, arm = 84, q = (d: number, off: number) => [d * Math.cos(rad * (d / arm)) + off * Math.sin(rad), d * Math.sin(rad * (d / arm)) + off], [mx, my] = q(arm / 2, 0), [ex, ey] = q(arm, 0), at2 = broken ? `<path d="M-40 -28H-6" stroke="${color}" stroke-width="13"/><g transform="translate(16 ${-28 + t * 62}) rotate(${(t - 0.5) * 60})"><path d="M0 0H42" stroke="${color}" stroke-width="13"/></g>` : `<path d="M-40 -28Q${(-40 + mx!).toFixed(1)} ${(-28 + my! * 0.6).toFixed(1)} ${(-40 + ex!).toFixed(1)} ${(-28 + ey!).toFixed(1)}" fill="none" stroke="${color}" stroke-width="13"/>`;
    this.$('part').innerHTML = `<path d="M-46 48V-34" stroke="${color}" stroke-width="13"/>${at2}<path d="M-52.500 ${[...Array(20)].map((_, i) => 46 - i * 4).join('H-39.500M-52.500 ')}H-39.500" stroke="#000" stroke-opacity=".22" stroke-width=".700"/>`;
    this.$('tool').innerHTML = test === 'heat' ? [0, 1, 2].map((i) => `<path d="M${-14 + i * 18} 40q5 -8 0 -16t0 -16" fill="none" stroke="#ff7a4a" stroke-width="2.500" opacity="${this.t0 < 0 ? 0.35 : 0.9}"/>`).join('') : test === 'hit' ? `<g transform="translate(24 ${-86 + Math.min(1, t / 0.4) * 44 - (t > 0.4 ? (t - 0.4) * 26 : 0)})"><rect x="-13" y="-10" width="26" height="16" rx="2" fill="#8e8b81"/><path d="M0 -10V-40" stroke="#8a6738" stroke-width="5"/></g>` : `<path class="force" stroke-width="3" d="M${-40 + ex!} ${-62 + ey!}v18m-5 -5l5 5l5 -5"/>`;
    this.status(this.t[this.t0 < 1 ? `ask_${test}` : `${p}_${test}`]!, this.t0 < 1 ? 'plain' : r === 0 ? 'bad' : r === 2 ? 'good' : 'plain');
  }
}
customElements.define('print-test', PrintTest);

class LayerPull extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = '<g data-ref="bed" transform="translate(-54 0)"></g><g transform="translate(54 0)" data-ref="pull"></g><path class="thin" d="M0 -46V56"/>'; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 1.4; }
  hook(a: number, gap: number) { const id = `lay-${this.dataset.play}`, shape = 'M-8 -34H8V-8A17 17 0 1 1 -17 9H-7A7 7 0 1 0 0 1H-8Z'; return `<defs><pattern id="${id}" width="8" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect width="8" height="3" fill="#e8c400"/><path d="M0 0H8" stroke="#6d5d00" stroke-width="1"/></pattern><clipPath id="${id}t"><path d="M-60 -60H60V-14H-60Z"/></clipPath><clipPath id="${id}b"><path d="M-60 -14H60V60H-60Z"/></clipPath></defs><g clip-path="url(#${id}t)"><path d="${shape}" fill="url(#${id})"/></g><g transform="translate(0 ${gap})"><g clip-path="url(#${id}b)"><path d="${shape}" fill="url(#${id})"/></g></g>`; }
  draw() {
    const a = Number(this.value('turn')), r = (a * Math.PI) / 180, strong = Math.abs(Math.sin(r)), force = clamp(this.t0, 0, 1), snap = this.t0 >= 0.3 + strong * 0.72 && strong < 0.9, low = 9 * Math.cos(r) + 17; // the picture on the left lies the way it is printed, layers flat
    this.$('bed').innerHTML = `<rect x="-42" y="42" width="84" height="5" rx="1" class="solidpart"/><g transform="translate(0 ${(41 - low).toFixed(1)}) rotate(${-a})">${this.hook(a, 0)}</g>`; this.$('pull').innerHTML = `${this.hook(a, snap ? 14 : 0).replaceAll('lay-', 'pul-')}<path class="force" stroke-width="3" d="M0 -38v${-6 - force * 8}m-4 5l4 -5l4 5M0 ${36 + (snap ? 14 : 0)}v${6 + force * 8}m-4 -5l4 5l4 -5"/>`; this.text('turnOut', `${a}°`); const kg = Math.round(8 + strong * 34); this.text('holds', this.t0 >= 0.3 ? `${kg} kg` : '?');
    this.status(this.t[this.t0 < 0 ? 'ask' : snap ? 'snap' : this.t0 < 1 ? 'wait' : 'holds_']!, snap ? 'bad' : this.t0 >= 1 && strong >= 0.9 ? 'good' : 'plain');
  }
}
customElements.define('layer-pull', LayerPull);

class RightGap extends Toy {
  static lazy = true; y = 0;
  setup() { this.$('scene').innerHTML = `<path d="M-60 -6H60V44H-60Z" fill="#e8c400"/><path d="${[...Array(12)].map((_, i) => `M-60 ${-2 + i * 4}H60`).join('')}" stroke="#6d5d00" stroke-width=".600" opacity=".5"/><path data-ref="hole" fill="#111210"/><g data-ref="bearing"><rect x="-22" y="-14" width="44" height="28" rx="3" fill="#b9bbc0"/><rect x="-10" y="-14" width="20" height="28" fill="#6d6f73"/><path d="M-22 -14H22M-22 14H22" stroke="#e6e7ea"/></g>`; this.onChange(() => { this.draw(); this.wake(); }); this.y = this.goal; this.draw(); }
  get gap() { return Number(this.value('gap')) / 100; } get goal() { return this.gap < 0 ? -20 : this.gap < 0.1 ? -8 : 16; }
  tick(dt: number) { const d = this.goal - this.y; this.y += clamp(d, -70 * dt, 70 * dt); if (still.matches) this.y = this.goal; this.draw(); return Math.abs(this.goal - this.y) > 0.1 || (this.gap > 0.35 && !still.matches); }
  draw() { const g = this.gap, w = 22 + g * 12; this.$('hole').setAttribute('d', `M${-w} -7H${w}V30H${-w}Z`); at(this.$('bearing'), g > 0.35 && this.y > 10 ? Math.sin(performance.now() / 160) * g * 9 : 0, this.y, g > 0.35 && this.y > 10 ? Math.sin(performance.now() / 160) * g * 5 : 0); this.text('gapOut', `${g > 0 ? '+' : ''}${this.num(g, 2)} mm`); const s = g < 0 ? 'stuck' : g < 0.1 ? 'force' : g <= 0.2 ? 'press' : g <= 0.35 ? 'slide' : 'loose'; this.status(this.t[s]!, s === 'press' ? 'good' : s === 'slide' ? 'plain' : 'bad'); }
}
customElements.define('right-gap', RightGap);

/** The mould's inside is a row of three humps. Silicone comes in at the bottom left; air can only leave through a hole at the top of each hump. */
const TOPS: [string, number][] = [['left', -58], ['middle', 0], ['right', 58]];
class AirHoles extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<rect x="-98" y="-44" width="196" height="92" rx="4" class="solidpart"/><path data-ref="hollow" d="${this.shape}" fill="#0c0c0b"/><clipPath id="hollow-clip"><path d="${this.shape}"/></clipPath><g clip-path="url(#hollow-clip)"><path data-ref="fill" fill="#8b3fd0"/><g data-ref="bubbles"></g></g><path d="M-92 -44V30H-80" fill="none" stroke="#8b3fd0" stroke-width="5" stroke-linejoin="round"/>${TOPS.map(([k, x]) => `<path data-ref="${k}Hole" d="M${x} -44V-24" stroke="#0c0c0b" stroke-width="4"/>`).join('')}`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 9 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  shape = 'M-84 36V6A26 26 0 0 1 -32 6V16H-26V6A26 26 0 0 1 26 6V16H32V6A26 26 0 0 1 84 6V36Z';
  open(k: string) { return this.querySelector<HTMLInputElement>(`input[name="${k}"]`)!.checked; }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt * 0.6; this.draw(); return this.t0 < 1.2; }
  draw() {
    const t = clamp(this.t0, 0, 1), level = 38 - t * 62, trapped = TOPS.filter(([k]) => !this.open(k)); this.$('fill').setAttribute('d', t ? TOPS.map(([k, x]) => { const y = this.open(k) ? level : Math.max(level, 2); return `M${x - 32} 40V${y}H${x + 32}V40Z`; }).join('') : ''); for (const [k] of TOPS) this.$(`${k}Hole`).style.display = this.open(k) ? '' : 'none';
    this.$('bubbles').innerHTML = t > 0.6 ? trapped.map(([, x]) => `<path d="M${x - 26} 2H${x + 26}" stroke="#ff7b8e" stroke-width="2"/>${[-9, 4, 12].map((d, i) => `<circle cx="${x + d}" cy="${8 + i * 4}" r="${2 + i * 0.6}" fill="none" stroke="#d8b9ff"/>`).join('')}`).join('') : ''; this.status(this.t[t < 1 ? (this.t0 < 0 ? 'ask' : 'pour') : trapped.length ? 'air' : 'full']!, t < 1 ? 'plain' : trapped.length ? 'bad' : 'good');
  }
}
customElements.define('air-holes', AirHoles);
