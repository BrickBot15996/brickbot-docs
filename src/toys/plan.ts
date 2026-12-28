import { Toy, clamp, holdPage, still } from '../lib/toy';
import { spot } from '../lib/spin';
import { box, lay, put, type ShotName } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const ticked = (el: Element) => new Set([...el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')].map((i) => i.name));

/** Three concepts, marked from 1 to 5 for speed, simplicity and low risk. */
const IDEAS = [['turret', 5, 1, 2], ['fixed', 3, 4, 4], ['place', 2, 3, 5]] as const;
class WeighUp extends Toy {
  setup() { this.$('scene').innerHTML = IDEAS.map(([k], i) => `<g transform="translate(-104 ${-36 + i * 30})" data-ref="row"><text class="lbl start" y="-4" style="fill:var(--ink)">${this.t[k]}</text><rect width="180" height="12" rx="2" class="solidpart" opacity=".4"/>${['#ffec17', '#b9a90f', '#7a7012'].map((c) => `<rect data-ref="bar" height="12" fill="${c}"/>`).join('')}<text class="lbl end" data-ref="sum" x="208" y="10" style="fill:var(--ink);font-weight:800"></text></g>`).join(''); this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const w = ['fast', 'simple', 'safe'].map((k) => Number(this.value(k))), all = w[0]! + w[1]! + w[2]!; const sums = IDEAS.map(([, ...m]) => (all ? m.reduce<number>((n, v, i) => n + v * w[i]!, 0) / all : 0)), best = Math.max(...sums), first = sums.indexOf(best), second = Math.max(...sums.filter((_, i) => i !== first));
    IDEAS.forEach(([, ...m], r) => { let x = 0; m.forEach((v, i) => { const b = this.$$('bar')[r * 3 + i]!, l = all ? ((v * w[i]!) / all) * 36 : 0; b.setAttribute('x', x.toFixed(1)); b.setAttribute('width', l.toFixed(1)); x += l; }); this.$$('sum')[r]!.textContent = this.num(sums[r]!); this.$$('row')[r]!.style.opacity = r === first || !all ? '1' : '.55'; });
    this.status(!all ? this.t.nothing! : best - second < 0.25 ? this.t.close! : this.say('wins', { n: this.t[IDEAS[first]![0]]! }), all && best - second >= 0.25 ? 'good' : 'plain');
  }
}
customElements.define('weigh-up', WeighUp);

/** What each mechanism takes: motors, servos. */
const TAKES: Record<string, [number, number]> = { drive: [4, 0], intake: [1, 1], transfer: [1, 1], shooter: [2, 1], turret: [0, 2], slides: [2, 0], arm: [1, 2], claw: [0, 3] };
class ShareOut extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = ['s-motor', 's-servo'].map((s, r) => `<text class="lbl start" x="-104" y="${-38 + r * 52}" data-ref="n${r}" style="fill:var(--ink)"></text>${Array.from({ length: 12 }, (_, i) => `<g data-ref="u${r}" transform="translate(${-94 + (i % 12) * 17} ${-18 + r * 52})">${put(s as ShotName, 0, 0, r ? 0.33 : 0.2)}<path class="bad" stroke-width="2" d="M-6 -6L6 6M6 -6L-6 6"/></g>`).join('')}`).join('') + '<path class="thin" stroke-dasharray="3 3" d="M33.500 -34V-2M33.500 18V50"/>'; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const on = ticked(this), use = [0, 1].map((i) => [...on].reduce((n, k) => n + TAKES[k]![i]!, 0)); use.forEach((n, r) => { this.text(`n${r}`, this.say(r ? 'servos' : 'motors', { n })); this.$$(`u${r}`).forEach((g, i) => { g.style.opacity = i < n ? '1' : i < 8 ? '.16' : '0'; (g.lastElementChild as SVGElement).style.display = i < n && i >= 8 ? '' : 'none'; }); });
    const [m, s] = use as [number, number], scores = on.has('shooter') || on.has('claw'), grabs = on.has('intake') || on.has('claw'); this.status(m > 8 ? this.say('overM', { n: m - 8 }) : s > 8 ? this.say('overS', { n: s - 8 }) : !on.has('drive') ? this.t.noDrive! : !grabs ? this.t.noGrab! : !scores ? this.t.noScore! : this.say(m === 8 ? 'full' : 'good', { m: 8 - m, s: 8 - s }), m > 8 || s > 8 || !on.has('drive') ? 'bad' : grabs && scores ? 'good' : 'plain');
  }
}
customElements.define('share-out', ShareOut);

/** Height of the centre of mass, in mm: 130 for the bare robot, and what each choice adds. */
const RAISE: Record<string, number> = { battery: 25, shooter: 40, slides: 55 };
class TipOver extends Toy {
  static lazy = true; a = 0; v = 0; t0 = -1;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="bot"><g transform="translate(-20 56) scale(.25)">${lay('chassis-side')}<g data-ref="top">${lay('turret-side')}</g><g data-ref="rails">${[0, 1, 2].map((i) => `<rect x="${-150 + i * 16}" y="${-330 - i * 90}" width="14" height="${i ? 200 : 270}" fill="#c9c5b8" stroke="#000"/>`).join('')}</g><g data-ref="bat">${put('battery', 0, 0, 0.7)}</g></g><g data-ref="cg"><circle r="5" fill="none" stroke="#ffec17" stroke-width="1.500"/><path d="M-5 0H5M0 -5V5" stroke="#ffec17" stroke-width="1.500"/></g></g><path data-ref="plumb" class="hot" stroke-width="1" stroke-dasharray="2 3"/>`; this.onChange(() => { this.t0 = -1; this.a = this.v = 0; this.draw(); }); this.$('go').addEventListener('click', () => { this.t0 = 0; this.a = this.v = 0; this.wake(); }); this.draw(); }
  get high() { return [...ticked(this)].reduce((n, k) => n + RAISE[k]!, 130); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; const push = this.t0 < 0.9 ? 0.62 : 0, h = this.high, r = 112, a = this.a; this.v += ((push * (h * Math.cos(a) + r * Math.sin(a)) - (r * Math.cos(a) - h * Math.sin(a))) / 4) * dt; this.a = clamp(a + this.v * dt * (still.matches ? 4 : 1), 0, 1.45); if (this.a === 0 || this.a >= 1.45) this.v = 0; this.draw(); return this.t0 < 2.6; }
  draw() {
    const on = ticked(this), h = this.high * 0.25, x = (this.a * 180) / Math.PI, over = this.a > 1; this.$('top').style.display = on.has('shooter') ? '' : 'none'; this.$('rails').style.display = on.has('slides') ? '' : 'none'; at(this.$('bat'), -20, on.has('battery') ? -330 : -40); at(this.$('cg'), -20, 56 - h); this.$('bot').setAttribute('transform', `translate(0 ${(-23 * Math.sin(this.a)).toFixed(1)}) rotate(${x.toFixed(1)} 8 56)`); this.text('cgmm', `${this.high} mm`);
    this.status(this.t[this.t0 < 0 ? 'ask' : over ? 'fell' : this.a > 0.02 ? 'lift' : this.t0 > 0.9 ? 'stays' : 'brake']!, over ? 'bad' : this.t0 > 0.9 && this.a < 0.02 ? 'good' : 'plain');
  }
}
customElements.define('tip-over', TipOver);

const BOX = 457, WHEELS: Rect[] = [[13, 0, 104, 104], [340, 0, 104, 104]]; // mm, from the bottom left corner of the size box
type Rect = [x: number, y: number, w: number, h: number];
const PIECES: Record<string, [w: number, h: number, pic: ShotName | null]> = { intake: [230, 120, 'intake-side'], shooter: [230, 180, 'turret-side'], slides: [44, 335, null], hub: [140, 100, 'hub'], battery: [165, 44, 'battery'] };
const crosses = (a: Rect, b: Rect) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
/** Drag the mechanisms into the size box. Subclasses only differ in where the pieces start. */
class FitLayout extends Toy {
  static lazy = true; start: Record<string, [number, number]> = { intake: [250, 40], shooter: [150, 200], slides: [80, 60] }; pos: Record<string, [number, number]> = {};
  setup() {
    this.pos = structuredClone(this.start); const names = Object.keys(this.start);
    this.$('scene').innerHTML = `<g transform="translate(-68 62) scale(.3)"><rect y="${-BOX}" width="${BOX}" height="${BOX}" fill="#1c1b18" stroke="var(--yellow)" stroke-width="5" stroke-dasharray="14 10"/>${WHEELS.map(([x, , w]) => put('mecanum', x + w / 2, -w / 2, w / Math.max(box('mecanum')[2], box('mecanum')[3]))).join('')}${names.map((k) => { const [w, h, pic] = PIECES[k]!; return `<g data-ref="p" data-k="${k}" class="grab" tabindex="0" role="button" aria-label="${this.t[k]}"><rect data-ref="r" width="${w}" height="${h}" rx="8" fill="#fff" fill-opacity=".05" stroke="#8e8b81" stroke-width="3"/>${pic ? put(pic, w / 2, h / 2, Math.min((w - 10) / box(pic)[2], (h - 8) / box(pic)[3])) : [0, 1, 2].map((i) => `<rect x="${4 + i * 13}" y="6" width="10" height="${h - 12}" rx="2" fill="#c9c5b8"/>`).join('')}</g>`; }).join('')}</g>`;
    this.$$<SVGGElement>('p').forEach((g) => { const k = g.dataset.k!; let id = -1, ox = 0, oy = 0; holdPage(g); const here = (e: PointerEvent) => { const p = spot(e, g); return [(p.x + 68) / 0.3, (62 - p.y) / 0.3] as const; };
      g.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; g.setPointerCapture(id); const [x, y] = here(e); ox = x - this.pos[k]![0]; oy = y - this.pos[k]![1]; }); g.addEventListener('pointermove', (e) => { if (e.pointerId === id) { const [x, y] = here(e); this.move(k, x - ox, y - oy); } }); for (const n of ['pointerup', 'pointercancel'] as const) g.addEventListener(n, () => { id = -1; });
      g.addEventListener('keydown', (e) => { const d = ({ ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); this.move(k, this.pos[k]![0] + d[0], this.pos[k]![1] + d[1]); } }); });
    this.$('again').addEventListener('click', () => { this.pos = structuredClone(this.start); this.draw(); }); this.draw();
  }
  move(k: string, x: number, y: number) { this.pos[k] = [clamp(x, -120, 560 - PIECES[k]![0]), clamp(y, 0, 540 - PIECES[k]![1])]; this.draw(); }
  draw() {
    const names = Object.keys(this.pos), rect = (k: string): Rect => [...this.pos[k]!, PIECES[k]![0], PIECES[k]![1]], bad = new Map<string, string>();
    for (const k of names) { const r = rect(k); if (r[0] < 0 || r[0] + r[2] > BOX || r[1] + r[3] > BOX) bad.set(k, 'out'); else if (WHEELS.some((w) => crosses(r, w))) bad.set(k, 'wheel'); else { const o = names.find((n) => n !== k && crosses(r, rect(n))); if (o) bad.set(k, 'cross'); } }
    this.$$<SVGGElement>('p').forEach((g, i) => { const k = g.dataset.k!, [x, y] = this.pos[k]!; at(g, x, -y - PIECES[k]![1]); this.$$('r')[i]!.style.stroke = bad.has(k) ? 'var(--alarm)' : ''; });
    const [k, why] = [...bad][0] ?? []; if (k) return this.status(this.say(why!, { n: this.t[k]! }), 'bad'); const b = this.pos.battery; this.status(this.t[b && b[1] > 120 ? 'high' : 'good']!, b && b[1] > 120 ? 'plain' : 'good');
  }
}
customElements.define('fit-layout', FitLayout);
class NoBattery extends FitLayout { start: Record<string, [number, number]> = { slides: [2, 110], shooter: [60, 272], intake: [60, 115], hub: [160, 4], battery: [285, 480] }; }
customElements.define('no-battery', NoBattery);

class TenWider extends Toy {
  static lazy = true;
  setup() { const k = 0.38; this.$('scene').innerHTML = `<g data-ref="across">${[-120, -40, 60, 130].map((y, i) => `<rect data-ref="rod" y="${y * k - 1.5}" height="3" fill="#c9c5b8"/>${i === 1 ? '<g data-ref="belts"></g>' : ''}`).join('')}</g>${[-1, 1].map((s) => `<g data-ref="side"><rect x="-1.200" y="-68" width="2.400" height="136" fill="#d5d2c8"/><rect x="${s * -15 - 1.2}" y="-68" width="2.400" height="136" fill="#d5d2c8"/>${[-111, 114].map((y, i) => `<g transform="translate(${s * -7.5} ${y * k})"><g transform="scale(${s > 0 ? k : -k} ${k})">${put(i ? 'wheel-top-b' : 'wheel-top-a')}</g></g>`).join('')}</g>`).join('')}<path data-ref="dim" class="hot" stroke-width="1.200"/><text class="lbl big" y="-79" data-ref="wide" style="fill:var(--yellow)"></text>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const w = Number(this.value('w')), x = (w * 0.38) / 2, inside = w - 88; this.$$('side').forEach((g, i) => at(g, i ? x : -x, 0)); this.$$('rod').forEach((r) => { r.setAttribute('x', String(-x)); r.setAttribute('width', String(2 * x)); }); const n = Math.floor(inside / 62); this.$('belts').innerHTML = Array.from({ length: n }, (_, i) => `<rect x="${((i - (n - 1) / 2) * 62 * 0.38 - 4).toFixed(1)}" y="-27" width="8" height="24" rx="1.500" fill="#8b3fd0"/>`).join('');
    this.$('dim').setAttribute('d', `M${-x} -73H${x}M${-x} -77V-69M${x} -77V-69`); this.text('wide', `${w} mm`); this.text('shaft1', `${w} mm`); this.text('inside', `${inside} mm`); this.text('rollers', String(n)); this.status(this.t[w > 457 ? 'over' : w > 440 ? 'edge' : w < 370 ? 'narrow' : 'good']!, w > 457 ? 'bad' : 'plain');
  }
}
customElements.define('ten-wider', TenWider);
