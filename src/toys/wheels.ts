import { Toy, clamp, holdPage, still } from '../lib/toy';
import { box, put } from '../lib/shots';
import { spot } from '../lib/spin';
import { WHEEL, shoot } from '../lib/flywheel';

const TREAD = { normal: 0, mecanum: 45, odo: 90 } as const;
/** Seen from above. The wheel rolls up and down the page; sideways, the rollers decide. */
class PushWheel extends Toy {
  x = 0; y = 0; roll = 0; side = 0; skids = ''; dir = '';
  setup() {
    this.$('scene').innerHTML = '<g class="floor" data-ref="floor"></g><g data-ref="skid"></g><g class="grab" data-ref="wheel" tabindex="0" role="application"></g>'; let floor = ''; for (let i = -5; i <= 5; i++) floor += `M${i * 20} -70V70M-100 ${i * 20}H100`; this.$('floor').innerHTML = `<path d="${floor}"/>`;
    const g = this.$('wheel'); g.setAttribute('aria-label', this.t.hint!); let on = false, px = 0, py = 0; holdPage(g);
    g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); const q = spot(e as PointerEvent, g); px = q.x; py = q.y; e.preventDefault(); });
    g.addEventListener('pointermove', (e) => { if (!on) return; const q = spot(e as PointerEvent, g); this.push(q.x - px, q.y - py); px = q.x; py = q.y; });
    for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; });
    g.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[(e as KeyboardEvent).key]; if (d) { e.preventDefault(); this.push(d[0]!, d[1]!); } });
    this.onChange(() => { this.x = this.y = this.roll = this.side = 0; this.skids = this.dir = ''; this.draw(); }); this.draw();
  }
  push(dx: number, dy: number) {
    const x = clamp(this.x + dx, -80, 80), y = clamp(this.y + dy, -38, 38), kind = this.value('wheel'); dx = x - this.x; dy = y - this.y; if (!dx && !dy) return;
    if (kind === 'normal' && Math.abs(dx) > 0.05) this.skids += `M${this.x.toFixed(1)} ${this.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
    this.x = x; this.y = y; this.roll -= dy + (kind === 'mecanum' ? dx : 0); this.side += dx; if (Math.hypot(dx, dy) > 0.3) this.dir = Math.abs(dx) > Math.abs(dy) ? 'side' : 'ahead'; this.draw();
  }
  draw() {
    const kind = this.value('wheel') as keyof typeof TREAD, w = kind === 'odo' ? 9 : 16, h = 30, turn = (((this.roll % 7.5) + 7.5) % 7.5); let tread = '';
    for (let y = -h - 22; y <= h + 22; y += 7.5) tread += kind === 'normal' ? `<path d="M${-w} ${y - turn}H${w}"/>` : kind === 'odo' ? `<rect x="${-w + 1.5}" y="${y - turn - 2.4}" width="${2 * w - 3}" height="4.800" rx="2.400"/>` : `<rect x="${-w - 3}" y="${y - turn - 2.4}" width="${2 * w + 6}" height="4.800" rx="2.400" transform="rotate(-45 0 ${y - turn})"/>`;
    this.$('skid').innerHTML = `<path class="skid" d="${this.skids}"/>`;
    this.$('wheel').innerHTML = `<g transform="translate(${this.x.toFixed(1)} ${this.y.toFixed(1)})"><clipPath id="wheelTop"><rect x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="4"/></clipPath><rect class="hit" x="${-w - 12}" y="${-h - 8}" width="${2 * w + 24}" height="${2 * h + 16}"/><rect class="wheel__body" x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="4"/><g class="wheel__tread is-${kind}" clip-path="url(#wheelTop)">${tread}</g></g>`;
    this.text('count', kind === 'odo' ? this.say('count', { n: Math.round(this.roll) }) : ''); this.status(this.t[this.dir ? `${kind}_${this.dir}` : 'start']!, kind === 'normal' && this.dir === 'side' ? 'bad' : this.dir ? 'good' : 'plain');
  }
}
customElements.define('push-wheel', PushWheel);

/** soft: how much it gives in, grip: how well it holds, 0 to 1. A rough order from how the materials feel, not a measurement. */
const ROLLER = { compliant: { soft: 0.7, grip: 0.7 }, gecko: { soft: 0.35, grip: 0.8 }, tubing: { soft: 1, grip: 0.45 }, silicone: { soft: 0.5, grip: 1 } } as const;
class SqueezeBall extends Toy {
  a = 0;
  setup() { this.onChange(() => { this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { if (still.matches) return false; this.a += dt * 90; this.draw(); return true; }
  draw() {
    const kind = this.value('roller') as keyof typeof ROLLER, s = Number(this.value('squeeze')), r = ROLLER[kind], room = 6 + r.soft * 12, press = s / room, grip = clamp(press * 1.25, 0, 1) * r.grip, load = clamp(press * press * 0.75, 0, 1), jam = press > 1.05, holds = grip > 0.34; this.text('squeeze', this.say('mm', { n: s }));
    const R = 30, B = 26, dent = Math.min(s, room), top = -R - B + s, cut = `M-100 -100H100V${(R - dent * 0.98).toFixed(1)}H-100Z`;
    const body = kind === 'gecko' ? put('gecko-face', 0, 0, (2 * R) / 49.14) : kind === 'tubing' ? Array.from({ length: 12 }, (_, i) => `<path class="roller__tube" d="M0 0L0 -${R}" transform="rotate(${i * 30})"/>`).join('') : `<circle class="roller__skin is-${kind}" r="${R}"/>${kind === 'compliant' ? Array.from({ length: 9 }, (_, i) => `<path class="roller__rib" d="M0 -11Q9 -18 3 -27" transform="rotate(${i * 40})"/>`).join('') : ''}<path class="roller__mark" d="M0 -${R - 6}V-${R - 13}"/>`;
    this.$('scene').innerHTML = `<path class="ground" d="M-96 52H40"/><g transform="translate(-30 ${top + 26})"><clipPath id="squash"><path d="${cut}"/></clipPath><g clip-path="url(#squash)"><g transform="rotate(${this.a.toFixed(1)})">${body}</g></g>${kind === 'gecko' ? '' : '<circle class="roller__hub" r="9"/>'}</g><g transform="translate(-30 ${52 - B}) rotate(${(holds && !jam ? (-this.a * R) / B : 0).toFixed(1)})">${put('bee-ball', 0, 0, (2 * B) / box('bee-ball')[2])}</g><path class="hot" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M-66 26H-90M-84 20L-90 26L-84 32"/>${(['grip', 'load'] as const).map((k, i) => { const v = k === 'grip' ? grip : load; return `<text class="sk-text" x="50" y="${-22 + i * 38}" style="text-anchor:start">${this.t[k]}</text><rect class="meter" x="50" y="${-16 + i * 38}" width="60" height="7" rx="3.500"/><rect class="meter__on ${k === 'load' && v > 0.7 ? 'is-bad' : ''}" x="50" y="${-16 + i * 38}" width="${(60 * v).toFixed(1)}" height="7" rx="3.500"/>`; }).join('')}`;
    this.status(this.t[s === 0 ? 'touch' : jam ? 'jam' : holds ? 'holds' : 'slips']! + (s && !jam ? ` ${this.t[`about_${kind}`]}` : ''), jam ? 'bad' : holds ? 'good' : 'plain');
  }
}
customElements.define('squeeze-ball', SqueezeBall);

class HeavyLight extends Toy {
  t0 = 99; on = false;
  setup() { const go = () => { this.t0 = still.matches ? 8.6 : 0; this.on = !still.matches; this.draw(); this.wake(); }; this.onChange(go); this.$('go').addEventListener('click', go); this.t0 = 8.6; this.draw(); }
  tick(dt: number) { if (!this.on) return false; this.t0 += dt * 1.3; if (this.t0 >= 8.6) { this.t0 = 8.6; this.on = false; } this.draw(); return this.on; }
  draw() {
    const kind = this.value('fly') as keyof typeof WHEEL, X = (t: number) => -80 + (t / 8.6) * 168, Y = (v: number) => 40 - v * 84, line = (k: keyof typeof WHEEL, end: number) => `M${shoot(WHEEL[k]).speed.filter(([t], i) => t <= end && i % 3 === 0).map(([t, v]) => `${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}`, { before } = shoot(WHEEL[kind]), other = kind === 'light' ? 'heavy' : 'light';
    this.$('scene').innerHTML = `<path class="sk-dim" d="M-80 -46V40H88"/><text class="sk-text" x="-80" y="-52" style="text-anchor:start">${this.t.speed}</text><text class="sk-text" x="88" y="52" style="text-anchor:end">${this.t.time}</text><path class="fly__other" d="${line(other, 8.6)}"/><path class="fly__line" d="${line(kind, this.t0)}"/>${before.map((v, i) => this.t0 >= 5.2 + i * 0.25 ? `<circle class="ball" cx="${X(5.2 + i * 0.25).toFixed(1)}" cy="${(Y(v) - 5).toFixed(1)}" r="2.500"/>` : '').join('')}`;
    const last = Math.round(before.at(-1)! * 100), spun = shoot(WHEEL[kind]).speed.find(([, v]) => v > 0.9)?.[0]; this.status(this.on ? this.t.busy! : this.say(kind, { n: last, s: spun ? this.num(spun, 1) : '' }), this.on ? 'plain' : kind === 'heavy' ? 'good' : 'bad');
  }
}
customElements.define('heavy-light', HeavyLight);
