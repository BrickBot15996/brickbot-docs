import { Toy, clamp, holdPage, still } from '../lib/toy';
import { box, put } from '../lib/shots';
import { spot } from '../lib/spin';

const BEST = { lift: 'motor', claw: 'servo', intake: 'motor' } as const;
class ThreeJobs extends Toy {
  a = 0; t0 = 0;
  setup() { this.onChange(() => { this.t0 = still.matches ? 4 : 0; this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { if (still.matches) return false; this.t0 += dt; this.draw(); return true; }
  draw() {
    const job = this.value('job') as keyof typeof BEST, m = this.value('muscle'), t = this.t0, swing = still.matches ? 1 : (1 - Math.cos(t * 1.6)) / 2; let art = '';
    if (job === 'lift') { const h = m === 'motor' ? swing * 50 : m === 'servo' ? Math.min(1, swing) * 9 : swing * 16 + (still.matches ? 0 : Math.sin(t * 40) * 0.5); art = `<path class="ground" d="M-60 46H60"/><rect class="sk-plate" x="-5" y="-46" width="10" height="92" rx="1.500"/><path class="sk-dim" d="M5 ${34 - h}V40"/><g transform="translate(0 ${-h})"><rect class="sk-part ${m === 'motor' ? '' : 'is-bad'}" x="-24" y="26" width="48" height="8" rx="2"/>${put('bee-ball', 0, 13, 26 / 73.9)}</g>`; }
    if (job === 'claw') { const a = m === 'servo' ? 26 * swing : m === 'motor' ? 26 * swing + (still.matches ? 16 : Math.sin(t * 9) * 11) : 26 + (still.matches ? 20 : (t * 26) % 40); art = `<rect class="sk-plate" x="-20" y="18" width="40" height="26" rx="4"/>${[-1, 1].map((k) => `<g transform="translate(${k * 11} 22) scale(${k} 1) rotate(${a.toFixed(1)})"><path class="sk-part ${m === 'servo' ? '' : 'is-bad'}" d="M-4 0Q18 -18 8 -52l-9 8Q6 -20 -4 0z"/></g>`).join('')}${put('bee-ball', 0, -22, 24 / 73.9)}`; }
    if (job === 'intake') { const v = m === 'motor' ? 420 : m === 'crservo' ? 130 : 0, a = m === 'servo' ? 90 * swing : (t * v) % 360, x = still.matches ? 10 : m === 'motor' ? -70 + ((t * 70) % 130) : m === 'crservo' ? -70 + ((t * 20) % 130) : -34; art = `<path class="ground" d="M-84 40H70"/>${put('bee-ball', x, 24, 30 / 73.9)}<g transform="translate(-6 -14) rotate(${a.toFixed(1)})">${put('roller-side', 0, 0, 0.74)}</g>`; }
    this.$('scene').innerHTML = `${art}${m === 'motor' ? put('motor-side', 66, -34, 0.5) : put('servo-side', 72, -30, 0.62)}`; const good = BEST[job] === m, soso = job === 'intake' && m === 'crservo'; this.status(this.t[`${job}_${m}`]!, good ? 'good' : soso ? 'plain' : 'bad');
  }
}
customElements.define('three-jobs', ThreeJobs);

const MOUTH = -20, IN = 26, MM = 0.495; // the ball is in the robot right of MOUTH, and its middle cuts the beam at IN. MM: how big a millimetre of ball is
const SKIN = { pollen: 'bee-ball', red: 'nectar-red', blue: 'nectar-blue' } as const;
/** A break beam sensor with its light at (IN, y), looking up; with `flip`, down. */
const eye = (y: number, flip = 1) => `<g transform="translate(${IN - 6.2} ${y}) scale(1 ${flip})">${put('beam-side', 0, 8.1, 1.15)}<rect class="sees__rim" x="-12.200" y="5.600" width="24.400" height="10.600" rx="1"/></g>`;
class RobotSees extends Toy {
  x = -84;
  get r() { return (box(SKIN[this.value('ball') as keyof typeof SKIN])[2] * MM) / 2; }
  /** The middle of the ball: on the field, then up the ramp onto the robot's floor. */
  get y() { const u = clamp((this.x + 26) / 26, 0, 1); return 40 - 18 * u * u * (3 - 2 * u) - this.r; }
  setup() {
    this.$('scene').innerHTML = `<path class="ground" d="M-112 40H96"/><path class="sk-plate" d="M-20 -30H84V40H80V26H9L-9 40H-17L7 22H80V-26H-20Z"/><rect class="sees__box" x="-30" y="-34" width="10" height="13" rx="2"/><path class="sees__ray" data-ref="ray"/><path class="sees__beam" data-ref="beam"/>${eye(-25, -1)}${eye(21)}<rect class="sees__box" x="72" y="-6" width="8" height="14" rx="1.500"/><path class="sees__look" d="M72 1L54 -9V11Z"/><g class="grab" data-ref="ball" tabindex="0" role="application" aria-label="${this.t.hint}"><circle class="hit" r="26"/><g data-ref="skin"></g></g>`;
    const g = this.$('ball'); let on = false, d = 0; holdPage(g); g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); d = spot(e as PointerEvent, g).x - this.x; e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (on) this.go(spot(e as PointerEvent, g).x - d); }); for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; });
    g.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key, s = k === 'ArrowLeft' ? -4 : k === 'ArrowRight' ? 4 : 0; if (s) { e.preventDefault(); this.go(this.x + s); } }); this.onChange(() => { this.skin(); this.go(this.x); }); this.skin(); this.draw();
  }
  skin() { this.$('skin').innerHTML = put(SKIN[this.value('ball') as keyof typeof SKIN], 0, 0, MM); }
  go(x: number) { this.x = clamp(x, -92, 71 - this.r); this.draw(); }
  draw() {
    const kind = this.value('ball'), { x, y, r } = this, cm = Math.max(0, MOUTH - (x + r)) * 0.2, out = x + r < MOUTH, cut = Math.abs(x - IN) < r, close = x + r > 58; this.$('ball').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); this.$('skin').setAttribute('transform', `rotate(${((x / r) * 57.3).toFixed(1)})`);
    this.$('ray').setAttribute('d', out ? `M-28 -22L${(x + r * 0.72).toFixed(1)} ${(y - r * 0.7).toFixed(1)}` : 'M-28 -22L-46 40'); this.$('beam').setAttribute('d', `M${IN} -25V${cut ? (y - Math.sqrt(r * r - (x - IN) ** 2)).toFixed(1) : 21}`); this.toggleAttribute('data-close', close);
    this.text('dist', out ? this.say('cm', { n: this.num(cm, 1) }) : this.t.floor!); this.text('beamOut', this.t[cut ? 'broken' : 'whole']!); this.text('colour', close ? this.t[kind]! : this.t.nothing!); this.status(this.t[close ? 's3' : cut ? 's2' : out ? (x > -70 ? 's1' : 's0') : 's15']!, close ? 'good' : 'plain');
  }
}
customElements.define('robot-sees', RobotSees);

class HubPorts extends Toy {
  setup() { this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-port]'); if (b) this.show(b.dataset.port!); }); this.addEventListener('focusin', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-port]'); if (b) this.show(b.dataset.port!); }); }
  show(k: string) { this.querySelectorAll('[data-port]').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.port === k))); this.status(this.t[`p_${k}`]!); }
}
customElements.define('hub-ports', HubPorts);
