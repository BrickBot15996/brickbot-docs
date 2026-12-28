import { Toy, clamp, still } from '../lib/toy';
import { box, lay, put } from '../lib/shots';
import { PUSH, fieldToRobot, mix, sum, type Four } from '../lib/mecanum';
import { stick } from '../lib/stick';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
/** The robot's drivetrain from above, front up. Wheels in the order front left, front right, back left, back right. */
const SPOTS = [[-146, -111], [146, -111], [-146, 114], [146, 114]] as const;
const base = () => `${lay('chassis-top')}${SPOTS.map(([x, y], i) => `<g transform="translate(${x} ${y})${i % 2 ? '' : ' scale(-1 1)'}">${lay(i < 2 ? 'wheel-top-a' : 'wheel-top-b')}</g>`).join('')}`;
const TILE = 40;
/** `data-code` shows the numbers in the lines of a piece of code; `data-field` starts field-centric. */
class MecanumDrive extends Toy {
  static lazy = true; f = 0; r = 0; w = 0; x = 0; y = 0; h = 0;
  setup() {
    this.$('scene').innerHTML = `<defs><pattern id="tiles" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse" data-ref="tiles"><rect width="${TILE}" height="${TILE}" fill="#1c1b18"/><path d="M0 0H${TILE}M0 0V${TILE}" stroke="#000" stroke-width="1.500"/></pattern></defs><rect x="-108" y="-62" width="216" height="124" rx="6" fill="url(#tiles)"/><g data-ref="bot"><g transform="scale(.2)">${base()}${SPOTS.map(([x, y]) => `<path data-ref="push" class="force" stroke-width="13" transform="translate(${x} ${y})"/>`).join('')}<path data-ref="total" class="force" stroke-width="20" style="stroke:#f4f1e8"/></g></g><g data-ref="left" transform="translate(-82 34)" aria-label="${this.t.move}"/><g data-ref="right" transform="translate(82 34)" aria-label="${this.t.turn}"/>`;
    stick(this.$<SVGGElement>('left'), (x, y) => { this.r = x; this.f = y; this.go(); }); stick(this.$<SVGGElement>('right'), (x) => { this.w = x; this.go(); }); this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-go]'); if (b) { [this.f, this.r, this.w] = b.dataset.go!.split(' ').map(Number) as [number, number, number]; this.go(); setTimeout(() => { this.f = this.r = this.w = 0; this.draw(); }, 1400); } }); this.draw();
  }
  go() { this.draw(); this.wake(); }
  get field() { return this.querySelector('[data-name="mode"]') ? this.value('mode') === 'field' : false; }
  powers(): Four { const [f, r] = this.field ? fieldToRobot(this.f, this.r, -this.h) : [this.f, this.r]; return mix(f, r, this.w); }
  tick(dt: number) { const p = this.powers(), [sx, sy] = sum(p), v = 42 * dt, c = Math.cos(this.h), s = Math.sin(this.h); this.x += (sx * c + sy * s) * v; this.y += (sy * c - sx * s) * v; this.h += ((p[0] - p[1] + p[2] - p[3]) / 4) * 2.6 * dt; this.place(); return !!(this.f || this.r || this.w); }
  place() { this.$('tiles').setAttribute('patternTransform', `translate(${(-this.x).toFixed(2)} ${this.y.toFixed(2)})`); at(this.$('bot'), 0, 0, (this.h * 180) / Math.PI); }
  draw() {
    const p = this.powers(), [sx, sy] = sum(p), arrow = (x: number, y: number, k: number) => { const l = Math.hypot(x, y); if (l < 0.06) return ''; const a = Math.atan2(-y, x), tx = x * k, ty = -y * k, q = (t: number) => `${(tx - 34 * Math.cos(a + t)).toFixed(1)} ${(ty - 34 * Math.sin(a + t)).toFixed(1)}`; return `M0 0L${tx.toFixed(1)} ${ty.toFixed(1)}M${q(0.6)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${q(-0.6)}`; };
    this.$$('push').forEach((el, i) => el.setAttribute('d', arrow(p[i]! * PUSH[i]![0], p[i]! * PUSH[i]![1], 170))); this.$('total').setAttribute('d', arrow(sx, sy, 62)); this.place(); ['fl', 'fr', 'bl', 'br'].forEach((k, i) => { if (this.querySelector(`[data-ref="${k}"]`)) this.text(k, this.num(p[i]! + 0, 2)); }); if (this.querySelector('[data-ref="forward"]')) { this.text('forward', this.num(this.f + 0, 2)); this.text('sideways', this.num(this.r + 0, 2)); this.text('turning_', this.num(this.w + 0, 2)); }
    const code = this.querySelector('.java'); if (code) this.lines(...(this.f || this.r || this.w ? [1, 2, 3, 4] : []), ...(Math.abs(this.f) + Math.abs(this.r) + Math.abs(this.w) > 1 ? [6, 7, 8] : []));
    const big = Math.max(Math.abs(this.f), Math.abs(this.r), Math.abs(this.w)); this.status(this.t[big < 0.1 ? 'rest' : this.field ? 'field' : Math.abs(this.w) === big ? 'turning' : Math.abs(this.r) > 0.4 && Math.abs(this.f) > 0.4 ? 'diagonal' : Math.abs(this.r) === big ? 'side' : 'ahead']!);
  }
}
customElements.define('mecanum-drive', MecanumDrive);
customElements.define('mecanum-code', class extends MecanumDrive {});

class MoveWeight extends Toy {
  static lazy = true;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 44H104"/><g data-ref="bot"><g transform="translate(0 44) scale(.27)">${lay('chassis-side')}</g><g data-ref="mass"><circle r="11" class="fillhot"/><text class="lbl" y="2.600" style="fill:#000;font-weight:800;font-size:7px">${this.t.kg}</text></g></g>${[-31, 30].map((x) => `<g transform="translate(${x} 44)"><path data-ref="load" class="force" stroke-width="3"/><text data-ref="num" class="lbl" style="fill:var(--ink);font-weight:800"></text></g>`).join('')}<path data-ref="acc" class="force" stroke-width="3" style="stroke:#f4f1e8"/>`; this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const x = Number(this.value('x')), y = Number(this.value('y')), a = this.value('drive'), g = a === 'go' ? 0.6 : a === 'stop' ? -0.6 : 0, front = clamp(0.5 + (x / 61) * 0.62 - (g * y) / 61 * 0.5, 0, 1), loads = [1 - front, front]; at(this.$('mass'), x, 40 - y); at(this.$('bot'), 0, 0, 0);
    loads.forEach((l, i) => { this.$$('load')[i]!.setAttribute('d', `M0 ${4 + l * 9}V2M-3 5L0 2L3 5`); const n = this.$$('num')[i]!; n.textContent = `${Math.round(l * 100)}%`; n.setAttribute('y', '21'); }); this.$('acc').setAttribute('d', a === 'still' ? '' : a === 'go' ? 'M62 0H84M78 -5L84 0L78 5' : 'M84 0H62M68 -5L62 0L68 5');
    const low = Math.min(...loads); this.status(this.t[low < 0.04 ? 'tip' : low < 0.28 ? (loads[0]! < loads[1]! ? 'rear' : 'front') : low < 0.42 ? 'soso' : 'good']!, low < 0.28 ? 'bad' : low < 0.42 ? 'plain' : 'good');
  }
}
customElements.define('move-weight', MoveWeight);

class LiftPod extends Toy {
  static lazy = true; t0 = -1;
  setup() { this.$('scene').innerHTML = `<g data-ref="world"><path class="ground" d="M-300 44H300"/><path d="M-8 44Q8 30 24 44Z" class="solidpart"/></g><g data-ref="bot"><g transform="translate(0 44) scale(.27)">${lay('chassis-side')}</g></g><g data-ref="pod"><g transform="translate(0 0) scale(.5)">${put('pod', 0, -28)}</g></g><path data-ref="gap" class="bad" stroke-width="1.500" stroke-dasharray="3 2"/>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 3 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 3; }
  draw() {
    const t = clamp(this.t0, 0, 3) / 3, s = 90 - 180 * t, hill = (x: number) => { const u = (x - s + 8) / 32; return u > 0 && u < 1 ? 14 * u * (1 - u) * 2 : 0; }, front = hill(30), back = hill(-31), lift = (front + back) / 2 + 0.0001, a = (Math.atan2(front - back, 61) * 180) / Math.PI, sprung = this.value('pod') === 'sprung', air = lift - hill(0);
    at(this.$('world'), s, 0); this.$('bot').setAttribute('transform', `translate(0 ${-lift.toFixed(2)}) rotate(${-a.toFixed(2)} 0 44)`); at(this.$('pod'), 0, 44 - (sprung ? hill(0) : Math.max(lift, hill(0))));
    // the loose pod loses the way it spends in the air: about a fifth of this drive
    const real = 150 * t, lost = sprung ? 0 : 30 * clamp((t - 0.36) / 0.3, 0, 1), off = !sprung && air > 1; this.$('gap').setAttribute('d', off ? `M-14 ${44 - hill(0)}H14` : ''); this.text('real', `${Math.round(real)} cm`); this.text('think', `${Math.round(real - lost)} cm`); this.$('think').toggleAttribute('data-bad', lost > 1);
    this.status(this.t[this.t0 < 0 ? 'ask' : off ? 'air' : t < 1 ? 'roll' : sprung ? 'ok' : 'lost']!, t === 1 ? (sprung ? 'good' : 'bad') : off ? 'bad' : 'plain');
  }
}
customElements.define('lift-pod', LiftPod);
export { base, SPOTS, box };
