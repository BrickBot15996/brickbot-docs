import { Toy, clamp, still } from '../lib/toy';
import { beeTop } from './bee';
import { put } from '../lib/shots';
import { stick } from '../lib/stick';

const at = (el: Element, x: number, y: number, a = 0) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`);

/** The order of one loop, from the README of the quickstart. */
const RING = ['run', 'where', 'commands', 'subsystems', 'updatables', 'cache', 'bindings', 'telemetry'];
class LoopRing extends Toy {
  p = 0; shown = -1; n = 0;
  setup() { const pos = (i: number) => [Math.sin((i / 8) * Math.PI * 2) * 72, -Math.cos((i / 8) * Math.PI * 2) * 56] as const; this.$('scene').innerHTML = `<ellipse rx="72" ry="56" class="thin" stroke-width="2"/>${RING.map((k, i) => { const [x, y] = pos(i); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect data-ref="node" x="-29" y="-7" width="58" height="14" rx="5" fill="#26251f" stroke="#55524a" stroke-width="1.200"/><text class="lbl" data-ref="name" y="2.600" style="fill:var(--ink)">${this.t[k]}</text></g>`; }).join('')}<text class="lbl big" data-ref="count" y="5"></text>`; this.onChange(() => this.wake()); this.draw(); }
  tick(dt: number) { const v = Number(this.value('speed')); this.p += dt * v * (still.matches ? 0.5 : 1); if (this.p >= 8) { this.p -= 8; this.n++; } this.draw(); return v > 0; }
  draw() { const i = Math.floor(this.p) % 8; if (i === this.shown) return; this.shown = i; this.$$('node').forEach((e, k) => { (e as unknown as SVGElement).style.fill = k === i ? '#ffec17' : ''; }); this.$$('name').forEach((e, k) => { e.style.fill = k === i ? '#111' : 'var(--ink)'; }); this.text('count', this.say('loop', { n: this.n + 1 })); if (Number(this.value('speed')) <= 1) this.status(this.t[`is_${RING[i]}`]!); else this.status(this.t.fast!); }
}
customElements.define('loop-ring', LoopRing);

class RobotFroze extends Toy {
  static lazy = true; x = -20; y = 0; vx = 0; vy = 0; sx = 0; sy = 0; busy = 0;
  setup() {
    this.$('scene').innerHTML = `<rect x="-104" y="-58" width="150" height="116" rx="3" fill="#26251f"/><path class="thin" opacity=".5" d="M-54 -58V58M-4 -58V58M-104 -19H46M-104 19H46"/><g data-ref="bot">${beeTop(31)}</g><path data-ref="ice" d="M-18 -18H18V18H-18Z" fill="#6ea2ff" opacity=".4"/><g data-ref="stick" transform="translate(76 20)" aria-label="${this.t.stick}"></g><text class="lbl" x="76" y="-24" data-ref="ms"></text>`;
    stick(this.$('stick') as unknown as SVGGElement, (r, u) => { this.sx = r; this.sy = -u; this.wake(); }); this.$('go').addEventListener('click', () => { this.busy = 1.5; this.wake(); this.tell(); }); this.onChange(() => { this.busy = 0; this.tell(); }); this.draw(); this.tell();
  }
  tell() { const s = this.value('code') === 'sleep'; this.status(this.t[this.busy > 0 ? (s ? 'frozen' : 'works') : s ? 'ask' : 'askc']!, this.busy > 0 ? (s ? 'bad' : 'good') : 'plain'); }
  tick(dt: number) {
    const frozen = this.busy > 0 && this.value('code') === 'sleep', was = this.busy > 0; this.busy = Math.max(0, this.busy - dt); if (was && !this.busy) this.tell(); if (!frozen) { this.vx = this.sx * 60; this.vy = this.sy * 60; }
    this.x = clamp(this.x + this.vx * dt, -86, 28); this.y = clamp(this.y + this.vy * dt, -40, 40); this.draw(); return this.busy > 0 || Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.sx) + Math.abs(this.sy) > 0.01;
  }
  draw() { at(this.$('bot'), this.x, this.y); at(this.$('ice'), this.x, this.y); this.$('ice').style.display = this.busy > 0 && this.value('code') === 'sleep' ? '' : 'none'; this.text('ms', this.busy > 0 ? `${Math.ceil(this.busy * 1000)} ms` : ''); }
}
customElements.define('robot-froze', RobotFroze);

/** Rough times: about 2 ms for each message to a hub, and 3 ms for everything else. */
class LoopRate extends Toy {
  static lazy = true;
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const r = Number(this.value('reads')), w = Number(this.value('writes')), bulk = this.querySelector<HTMLInputElement>('input[name="bulk"]')!.checked, R = (bulk ? Math.min(r, 1) : r) * 2, W = w * 2, ms = 3 + R + W, u = 208 / 75; let x = -104;
    this.$('scene').innerHTML = `${([['base', 3, '#8e8b81'], ['reads', R, '#4aa3e0'], ['writes', W, '#ff9b2f']] as const).map(([, s, c]) => { const n = Math.round(s / (c === '#8e8b81' ? 3 : 2)), o = Array.from({ length: n }, (_, i) => `<rect x="${(x + (i * s * u) / n).toFixed(1)}" y="-14" width="${((s * u) / n - 0.6).toFixed(1)}" height="28" rx="1" fill="${c}"/>`).join(''); x += s * u; return o; }).join('')}<path class="hot" stroke-width="1.500" d="M${-104 + 20 * u} -22V22"/><text class="lbl start" x="${-101 + 20 * u}" y="-18">20 ms</text>`;
    this.text('readsOut', String(r)); this.text('writesOut', String(w)); this.text('ms', `${ms} ms`); this.text('hz', String(Math.round(1000 / ms))); this.status(this.t[ms > 40 ? 'slow' : ms > 20 ? 'ok' : bulk ? 'bulkok' : 'good']!, ms > 40 ? 'bad' : ms <= 20 ? 'good' : 'plain');
  }
}
customElements.define('loop-rate', LoopRate);

class PadLive extends Toy {
  sx = 0; sy = 0; rt = 0; a = false; was = false; shots = 0; real = false; hold: string | null = null;
  setup() {
    this.$('scene').innerHTML = `<path d="M-52 -34Q0 -44 52 -34Q74 -28 78 8Q80 44 62 44Q50 42 38 22H-38Q-50 42 -62 44Q-80 44 -78 8Q-74 -28 -52 -34Z" fill="#26251f" stroke="#55524a" stroke-width="2"/><g data-ref="rt" class="grab" tabindex="0" role="button" aria-label="${this.t.trigger}"><rect x="30" y="-56" width="30" height="16" rx="6" fill="#55524a"/><rect data-ref="fill" x="30" y="-56" width="0" height="16" rx="6" fill="#ffec17"/><text class="lbl" x="45" y="-45.500" style="fill:#fff;font-weight:800">RT</text></g><g data-ref="a" class="grab" tabindex="0" role="button" aria-label="A" transform="translate(48 -4)"><circle data-ref="dot" r="11" fill="#55524a"/><text class="lbl" data-ref="aa" y="3" style="fill:#fff;font-weight:800">A</text></g><g data-ref="stick" transform="translate(-44 -4)" aria-label="${this.t.stick}"></g>`;
    stick(this.$('stick') as unknown as SVGGElement, (r, u) => { this.sx = r; this.sy = -u; this.draw(); }, 14);
    for (const k of ['rt', 'a']) { const g = this.$(k), on = (v: boolean) => { if (k === 'a') this.a = v; else this.rt = v ? 1 : 0; this.draw(); }; g.addEventListener('pointerdown', (e) => { (g as Element).setPointerCapture((e as PointerEvent).pointerId); on(true); }); for (const n of ['pointerup', 'pointercancel', 'blur']) g.addEventListener(n, () => on(false)); g.addEventListener('keydown', (e) => { if ([' ', 'Enter'].includes((e as KeyboardEvent).key)) { e.preventDefault(); on(true); } }); g.addEventListener('keyup', () => on(false)); }
    addEventListener('gamepadconnected', () => { this.real = true; this.wake(); }); this.draw(); this.status(this.t.ask!);
  }
  tick() { const p = navigator.getGamepads?.().find(Boolean); if (!p) return false; const dead = (v = 0) => (Math.abs(v) < 0.08 ? 0 : v), n = [dead(p.axes[0]), dead(p.axes[1]), p.buttons[7]?.value ?? 0, !!p.buttons[0]?.pressed] as const; if (n[0] !== this.sx || n[1] !== this.sy || n[2] !== this.rt || n[3] !== this.a) { [this.sx, this.sy, this.rt, this.a] = n; this.draw(); } return true; }
  draw() {
    const pressed = this.a && !this.was; if (pressed) this.shots++; this.was = this.a; this.$('fill').setAttribute('width', String(30 * this.rt)); this.$('dot').style.fill = this.a ? '#ffec17' : ''; this.$('aa').style.fill = this.a ? '#111' : '#fff'; this.text('x', this.num(this.sx, 2)); this.text('y', this.num(this.sy, 2)); this.text('trig', this.num(this.rt, 2)); this.text('shots', String(this.shots)); const moving = Math.hypot(this.sx, this.sy) > 0.05;
    this.lines(...(moving ? [1, 2, 3, 4] : []), ...(this.rt > 0.5 ? [6] : []), ...(this.a ? [8, 9, 10] : [])); if (this.a) this.status(this.t.isA!); else if (this.rt > 0) this.status(this.t[this.rt > 0.5 ? 'isRt' : 'half']!); else if (moving) this.status(this.t[this.sy < -0.3 ? 'up' : 'isStick']!);
  }
}
customElements.define('pad-live', PadLive);
