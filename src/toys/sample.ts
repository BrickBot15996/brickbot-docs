import { Toy, clamp, still } from '../lib/toy';
import { put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const COLORS: Record<string, string> = { yellow: '#e8c400', red: '#c8283c', blue: '#2f62d8' };
const sample = (c: string) => `<rect x="-14" y="-6" width="28" height="12" rx="1.500" fill="${COLORS[c]}"/><rect x="-14" y="-6" width="28" height="4" rx="1.500" fill="#fff" opacity=".22"/>`;
/** A roller with four pieces of surgical tubing. */
const tubes = (len: number, bend: number) => `${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M4 0Q${4 + len * 0.6} 0 ${(4 + len * (1 - bend * 0.25)).toFixed(1)} ${(-len * bend * 0.6).toFixed(1)}" fill="none" stroke="#d9a35c" stroke-width="3.600" stroke-linecap="round"/>`).join('')}<circle r="5" fill="#8e8b81"/><circle r="2" fill="#26251f"/>`;

class OneCycle extends Toy {
  static lazy = true; auto = false;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 50H104"/><g transform="translate(-72 50) scale(.17)">${put('chassis-side', 0, -150)}</g><g data-ref="arm"><rect x="-70" y="-3" width="72" height="6" rx="1.500" class="lightpart"/><g data-ref="head"><path d="M-6 -12H24V10H16L12 16H-2Z" class="darkpart" stroke="#8e8b81" stroke-width="1.200"/><g data-ref="held"></g><g transform="translate(14 8)"><g data-ref="roller">${tubes(9, 0.4)}</g></g></g></g><g data-ref="sample">${sample('yellow')}</g>`; const i = this.querySelector<HTMLInputElement>('input')!; this.onChange(() => { this.auto = false; this.draw(); }); this.$('go').addEventListener('click', () => { i.value = '0'; this.auto = true; this.wake(); }); this.draw(); }
  tick(dt: number) { if (!this.auto) return false; const i = this.querySelector<HTMLInputElement>('input')!; i.value = String(Number(i.value) + dt * (still.matches ? 100 : 16)); if (Number(i.value) >= 100) this.auto = false; this.draw(); return this.auto; }
  draw() {
    const v = Number(this.value('at')) / 100, k = (a: number, b: number) => clamp((v - a) / (b - a), 0, 1), out = k(0, 0.22) - k(0.78, 1), down = k(0.22, 0.36) - k(0.64, 0.78), grab = k(0.42, 0.6), x = -44 + out * 76; at(this.$('arm'), x, 8); at(this.$('head'), 0, 0, 8 - 34 * (1 - down)); at(this.$('roller'), 0, 0, v > 0.36 && v < 0.64 ? v * 5400 : 0);
    const a = ((8 - 34 * (1 - down)) * Math.PI) / 180, hx = x + 6 * Math.cos(a) - 0 * Math.sin(a), hy = 8 + 6 * Math.sin(a) + 0; if (grab < 1) at(this.$('sample'), 60 - grab * (60 - hx), 44 - grab * (44 - hy), grab * -10); else at(this.$('sample'), hx, hy, (a * 180) / Math.PI);
    const i = v < 0.22 ? 0 : v < 0.38 ? 1 : v < 0.62 ? 2 : v < 0.78 ? 3 : v < 1 ? 4 : 5; this.status((this.t.steps as unknown as string[])[i]!, i === 5 ? 'good' : 'plain'); this.$$('stop').forEach((s, n) => s.toggleAttribute('data-on', n === Math.min(i, 4)));
  }
}
customElements.define('one-cycle', OneCycle);

class TubeLength extends Toy {
  static lazy = true; a = 0; x = 70;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 44H104"/><path d="M-60 -34H10V-26H-52V44H-60Z" class="solidpart"/><g transform="translate(0 0)"><g data-ref="roller"></g></g><g data-ref="sample">${sample('yellow')}</g>`; this.onChange(() => { this.x = 70; this.draw(); this.wake(); }); this.draw(); }
  get state() { const l = Number(this.value('len')), v = Number(this.value('speed')); return l < 28 ? 'short' : l > 42 ? 'wrap' : v < 30 ? 'slow' : v > 85 ? 'fast' : 'good'; }
  tick(dt: number) { const s = this.state, v = Number(this.value('speed')), into = s === 'good' ? 60 : s === 'slow' ? 12 : 0; this.a -= still.matches ? 0 : v * 9 * dt; this.x += this.x > 16 ? -34 * dt : s === 'fast' ? (Math.sin(this.a / 20) * 24 + 6) * dt : -into * dt; if (this.x < -38) this.x = 76; this.x = Math.max(this.x, s === 'short' || s === 'wrap' ? 14 : -40); this.move(); return !still.matches; }
  move() { at(this.$('roller'), 0, 0, this.a); at(this.$('sample'), this.x, 38); }
  draw() { const l = Number(this.value('len')), s = this.state; this.$('roller').innerHTML = tubes(l, s === 'wrap' ? 1.15 : 0.35 + Number(this.value('speed')) / 300); this.text('lenOut', `${l} mm`); this.move(); this.status(this.t[s]!, s === 'good' ? 'good' : 'bad'); }
}
customElements.define('tube-length', TubeLength);

class YesNo extends Toy {
  static lazy = true; t0 = 9;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 34H104"/><path d="M-46 -26H46V-20H-46Z" class="solidpart"/><rect x="-6" y="-20" width="12" height="7" rx="1.500" class="lightpart"/><path data-ref="ray" d="M-3 -13L-9 26H9L3 -13Z" fill="#fff" opacity=".12"/>${[-30, 30].map((x) => `<g transform="translate(${x} 2)"><g data-ref="roller">${tubes(16, 0.4)}</g></g>`).join('')}<g data-ref="s"></g><text class="lbl big" y="-36" data-ref="seen"></text>`; this.$('go').addEventListener('click', () => { this.t0 = still.matches ? 6 : 0; this.draw(); this.wake(); }); this.onChange(() => { this.t0 = -1; this.draw(); }); this.t0 = -1; this.draw(); }
  tick(dt: number) { if (this.t0 < 0) return false; this.t0 += dt; this.draw(); return this.t0 < 6; }
  draw() {
    const team = this.value('team'), other = team === 'red' ? 'blue' : 'red', line = ['yellow', team, other], n = clamp(Math.floor(this.t0 / 2), 0, 2), c = line[n]!, t = this.t0 < 0 ? 0 : this.t0 >= 6 ? 1 : (this.t0 % 2) / 2, no = c === other, x = t < 0.45 ? 96 - (t / 0.45) * 96 : t < 0.6 ? 0 : no ? ((t - 0.6) / 0.4) * 100 : ((t - 0.6) / 0.4) * -110, seen = t >= 0.45 || this.t0 >= 6;
    this.$('s').innerHTML = sample(c); at(this.$('s'), x, 27); this.$$('roller').forEach((r) => at(r, 0, 0, (no && t > 0.6 ? 1 : -1) * this.t0 * 500)); this.text('seen', this.t0 < 0 ? '' : seen ? this.t[c]! : '?'); this.$('seen').style.fill = seen ? { yellow: 'var(--yellow)', red: '#ff6b79', blue: '#6ea2ff' }[c]! : ''; this.status(this.t[this.t0 < 0 ? 'ask' : !seen ? 'look' : no ? 'no' : 'yes']!, seen && this.t0 >= 0 ? (no ? 'bad' : 'good') : 'plain');
  }
}
customElements.define('yes-no', YesNo);
