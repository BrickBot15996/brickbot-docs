import { Toy, clamp, still } from '../lib/toy';
import { lay, put } from '../lib/shots';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);
const K = 0.27; // the whole robot
class FasterThan extends Toy {
  static lazy = true; x = 440; a = 0; floor = 0;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 52H104"/><path data-ref="floor" d="M-140 56H140" stroke="var(--line)" stroke-width="3" stroke-dasharray="3 17"/><g transform="translate(-46 52) scale(${K})"><g data-ref="ball">${put('ball-purple')}</g>${lay('bot-side')}<g transform="translate(230.400 -137.700)"><g data-ref="roller">${put('roller-side')}</g></g></g>`; this.onChange(() => { this.x = 440; this.draw(); this.wake(); }); this.draw(); }
  get v() { return [Number(this.value('roll')) / 10, Number(this.value('drive')) / 10] as const; }
  tick(dt: number) { const [r, d] = this.v; this.a += r * 270 * dt; this.floor -= d * 60 * dt; at(this.$('floor'), this.floor % 20, 0); at(this.$('roller'), 0, 0, this.a); this.x -= (this.x > 290 ? d : clamp(r - d, r > d ? 0.25 : 0, 3)) * 130 * dt; if (this.x < -60) this.x = 470; this.place(); return !still.matches; }
  place() { const x = this.x, y = x > 290 ? 63 : 63 + clamp((290 - x) / 230, 0, 1) * 50 + clamp((30 - x) / 90, 0, 1) * 70; at(this.$('ball'), x, -y, x * 1.2); }
  draw() { const [r, d] = this.v; this.place(); this.text('rollOut', `${this.num(r)} m/s`); this.text('driveOut', `${this.num(d)} m/s`); this.status(this.t[r <= d ? 'push' : r < d * 1.5 ? 'just' : 'own']!, r <= d ? 'bad' : r < d * 1.5 ? 'plain' : 'good'); }
}
customElements.define('faster-than', FasterThan);

class TheGap extends Toy {
  static lazy = true; x = 90; a = 0;
  setup() { this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g data-ref="ball"><g data-ref="skin">${put('ball-purple', 0, 0, 0.55)}</g></g><g data-ref="arm"><path d="M-70 -8L0 0" stroke="#55524a" stroke-width="7" stroke-linecap="round"/><g data-ref="roller">${put('roller-side', 0, 0, 0.9)}</g></g><path data-ref="dim" class="thin" stroke-width="1"/><text class="lbl start" x="-94" data-ref="gap"></text>`; this.onChange(() => { this.x = 90; this.draw(); this.wake(); }); this.draw(); }
  get mm() { return Number(this.value('mm')); }
  tick(dt: number) { const m = this.mm, grip = m < 4 ? 0.12 : m > 22 ? 0 : 1; if (m <= 22) this.a += 520 * dt; if (this.x > 30) this.x -= 40 * dt; else this.x -= grip * 62 * dt; if (this.x < -92) this.x = 96; this.place(); return !still.matches; }
  place() { const m = this.mm, near = clamp(1 - Math.abs(this.x) / 34, 0, 1), sq = (m * 0.55 * near) / 69; at(this.$('ball'), this.x, 56 - 34.6 * (1 - sq), 0); this.$('skin').setAttribute('transform', `scale(${(1 + sq * 0.6).toFixed(3)} ${(1 - sq).toFixed(3)}) rotate(${(this.x * 1.6).toFixed(1)})`); at(this.$('roller'), 0, 0, this.a); }
  draw() { const m = this.mm, bottom = 56 - (126 - m) * 0.55; at(this.$('arm'), 0, bottom - 29.7); this.$('dim').setAttribute('d', `M-100 ${bottom}V56M-104 ${bottom}H-96`); this.text('gap', `${126 - m} mm`); this.$('gap').setAttribute('y', String(bottom + 34)); this.text('mmOut', `${m} mm`); this.place(); this.status(this.t[m < 4 ? 'slip' : m > 22 ? 'stall' : m < 9 ? 'light' : m > 16 ? 'hard' : 'good']!, m < 4 || m > 22 ? 'bad' : m < 9 || m > 16 ? 'plain' : 'good'); }
}
customElements.define('the-gap', TheGap);

class ToCentre extends Toy {
  static lazy = true; auto = true;
  setup() { this.$('scene').innerHTML = `<g transform="translate(13 96) scale(.42)"><g data-ref="b">${put('ball-purple')}</g><g data-ref="b">${put('ball-green')}</g><g style="opacity:.93">${lay('intake-top')}</g>${[-1, 1].map((k) => `<path class="force" stroke-width="6" d="M${k * 150} -300H${k * 60}M${k * 78} -314L${k * 60} -300L${k * 78} -286"/>`).join('')}</g>`; const i = this.querySelector<HTMLInputElement>('input')!; i.step = 'any'; this.onChange(() => { this.auto = false; this.draw(); }); if (still.matches) i.value = '60'; this.draw(); }
  tick(dt: number) { if (still.matches || !this.auto) return false; const i = this.querySelector<HTMLInputElement>('input')!; i.value = String((Number(i.value) + dt * 22) % 100); this.draw(); return true; }
  draw() { const v = Number(this.value('at')) / 100; this.$$('b').forEach((b, i) => { const t = clamp((v - i * 0.22) / 0.74, 0, 1), s = i ? 1 : -1, side = clamp((t - 0.18) / 0.42, 0, 1), y = t < 0.18 ? -340 + (t / 0.18) * 100 : t < 0.6 ? -240 : -240 + ((t - 0.6) / 0.4) * 190; at(b, s * 135 * (1 - side), y, t * 300); }); this.status(this.t[v < 0.2 ? 'touch' : v < 0.65 ? 'slide' : 'line']!); }
}
customElements.define('to-centre', ToCentre);

/** The robot opened from the side, with its balls. Places in the robot: [z, y] in mm, the first one is the top. */
const SEATS = [[-25, 195], [-72, 92], [62, 100], [186, 78]] as const;
class FourEnough extends Toy {
  static lazy = true; n = 0; tilt = 0; at: number[] = []; shot = false;
  setup() {
    this.$('scene').innerHTML = `<path class="ground" d="M-104 56H104"/><g transform="translate(-14 56) scale(.3)">${lay('bot-open')}<g data-ref="intake">${lay('intake-side')}</g><g data-ref="balls">${SEATS.map((_, i) => `<g data-ref="b">${put(i % 2 ? 'ball-green' : 'ball-purple')}</g>`).join('')}</g></g><text class="lbl big" x="-86" y="-34" data-ref="count" style="font-size:22px"></text>`;
    this.$('feed').addEventListener('click', () => { if (this.n < 4) { this.at[this.n] = 0; this.n++; } this.say2(); this.wake(); }); this.querySelector('[data-ref="shoot"]')?.addEventListener('click', () => { if (!this.n) return this.status(this.t.empty!, 'bad'); this.shot = true; this.at.shift(); this.n--; this.say2(); this.wake(); }); this.querySelector('[data-ref="reset"]')?.addEventListener('click', () => { this.n = 0; this.at = []; this.say2(); this.wake(); }); this.say2(); this.place();
  }
  say2() { this.text('count', String(this.n)); this.status(this.t[this.n === 4 ? 'full' : this.shot ? 'shot' : this.n ? 'some' : 'none']!, this.n === 4 ? 'good' : 'plain'); this.shot = false; }
  tick(dt: number) { const to = this.n === 4 && this.dataset.lift !== 'no' ? 1 : 0; this.tilt += clamp(to - this.tilt, -3 * dt, 3 * dt); let more = Math.abs(to - this.tilt) > 0.001; this.at = this.at.slice(0, this.n).map((v) => { if (v < 1) more = true; return still.matches ? 1 : Math.min(1, v + dt * 1.1); }); this.place(); return more; }
  place() {
    this.$('intake').setAttribute('transform', `rotate(${(-26 * this.tilt).toFixed(2)} 159.200 -165.600)`);
    this.$$('b').forEach((b, i) => { const on = i < this.n; (b as unknown as HTMLElement).style.display = on ? '' : 'none'; if (!on) return; const t = this.at[i]!, way = [[390, 63], [250, 66], [186, 78], [62, 100], [-72, 92], [-25, 195]], end = [5, 4, 3, 2][i]!, p = t * end, k = Math.min(end - 1, Math.floor(p)), f = p - k, a = way[k]!, c = way[k + 1]!; at(b, a[0]! + (c[0]! - a[0]!) * f, -(a[1]! + (c[1]! - a[1]!) * f), -t * 400); });
  }
}
customElements.define('four-enough', FourEnough);
class FourTower extends FourEnough { connectedCallback() { this.dataset.lift = 'no'; super.connectedCallback(); } }
customElements.define('four-tower', FourTower);
