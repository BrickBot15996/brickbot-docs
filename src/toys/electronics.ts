import { Toy, clamp, holdPage, still } from '../lib/toy';
import { spot } from '../lib/spin';

const BEST = { lift: 'motor', claw: 'servo', intake: 'motor' } as const;
class ThreeJobs extends Toy {
  a = 0; t0 = 0;
  setup() { this.onChange(() => { this.t0 = still.matches ? 4 : 0; this.draw(); this.wake(); }); this.draw(); }
  tick(dt: number) { if (still.matches) return false; this.t0 += dt; this.draw(); return true; }
  draw() {
    const job = this.value('job') as keyof typeof BEST, m = this.value('muscle'), t = this.t0, swing = still.matches ? 1 : (1 - Math.cos(t * 1.6)) / 2; let art = '';
    if (job === 'lift') { const h = m === 'motor' ? swing * 50 : m === 'servo' ? Math.min(1, swing) * 9 : swing * 16 + (still.matches ? 0 : Math.sin(t * 40) * 0.5); art = `<path class="ground" d="M-60 46H60"/><rect class="sk-plate" x="-5" y="-46" width="10" height="92" rx="1.500"/><path class="sk-dim" d="M5 ${34 - h}V40"/><g transform="translate(0 ${-h})"><rect class="sk-part ${m === 'motor' ? '' : 'is-bad'}" x="-24" y="26" width="48" height="8" rx="2"/><circle class="ball" cx="0" cy="13" r="13"/></g>`; }
    if (job === 'claw') { const a = m === 'servo' ? 26 * swing : m === 'motor' ? 26 * swing + (still.matches ? 16 : Math.sin(t * 9) * 11) : 26 + (still.matches ? 20 : (t * 26) % 40); art = `<rect class="sk-plate" x="-20" y="18" width="40" height="26" rx="4"/>${[-1, 1].map((k) => `<g transform="translate(${k * 11} 22) scale(${k} 1) rotate(${a.toFixed(1)})"><path class="sk-part ${m === 'servo' ? '' : 'is-bad'}" d="M-4 0Q18 -18 8 -52l-9 8Q6 -20 -4 0z"/></g>`).join('')}<circle class="ball" cx="0" cy="-22" r="12"/>`; }
    if (job === 'intake') { const v = m === 'motor' ? 420 : m === 'crservo' ? 130 : 0, a = m === 'servo' ? 90 * swing : (t * v) % 360, x = still.matches ? 10 : m === 'motor' ? -70 + ((t * 70) % 130) : m === 'crservo' ? -70 + ((t * 20) % 130) : -34; art = `<path class="ground" d="M-84 40H70"/><circle class="ball" cx="${x.toFixed(1)}" cy="24" r="15"/><g transform="translate(-6 -14) rotate(${a.toFixed(1)})"><circle class="roller__skin is-gecko ${m === 'servo' ? 'is-bad' : ''}" r="24"/><path class="roller__mark" d="M0 -10V-20M0 10V20"/></g><circle class="roller__hub" cx="-6" cy="-14" r="6"/>`; }
    this.$('scene').innerHTML = art; const good = BEST[job] === m, soso = job === 'intake' && m === 'crservo'; this.status(this.t[`${job}_${m}`]!, good ? 'good' : soso ? 'plain' : 'bad');
  }
}
customElements.define('three-jobs', ThreeJobs);

const MOUTH = -20, IN = 22; // the ball is in the robot right of MOUTH, and cuts the beam around IN
class RobotSees extends Toy {
  x = -84;
  setup() {
    this.$('scene').innerHTML = `<path class="ground" d="M-112 40H96"/><path class="sk-plate" d="M-20 -34H84V40H76V-26H-20Z"/><rect class="sees__box" x="-26" y="-34" width="10" height="13" rx="2"/><path class="sees__ray" data-ref="ray"/><path class="sees__beam" data-ref="beam" d="M${IN} -26V40"/><rect class="sees__box" x="${IN - 5}" y="-32" width="10" height="8" rx="1.500"/><rect class="sees__box" x="${IN - 5}" y="38" width="10" height="6" rx="1.500"/><rect class="sees__box" x="70" y="12" width="8" height="14" rx="1.500"/><path class="sees__look" data-ref="look" d="M70 19L52 9V29Z"/><g class="grab" data-ref="ball" tabindex="0" role="application" aria-label="${this.t.hint}"><circle class="hit" r="26"/><circle class="ball" data-ref="skin" r="18"/></g>`;
    const g = this.$('ball'); let on = false, d = 0; holdPage(g); g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture((e as PointerEvent).pointerId); d = spot(e as PointerEvent, g).x - this.x; e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (on) this.go(spot(e as PointerEvent, g).x - d); }); for (const k of ['pointerup', 'pointercancel']) g.addEventListener(k, () => { on = false; });
    g.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key, s = k === 'ArrowLeft' ? -4 : k === 'ArrowRight' ? 4 : 0; if (s) { e.preventDefault(); this.go(this.x + s); } }); this.onChange(() => this.draw()); this.draw();
  }
  go(x: number) { this.x = clamp(x, -92, 52); this.draw(); }
  draw() {
    const kind = this.value('ball'), cm = Math.max(0, MOUTH - (this.x + 18)) * 0.28, out = this.x + 18 < MOUTH, cut = Math.abs(this.x - IN) < 18, close = this.x > 38; this.$('ball').setAttribute('transform', `translate(${this.x.toFixed(1)} 22)`); this.$('skin').setAttribute('class', `ball is-${kind}`);
    this.$('ray').setAttribute('d', out ? `M-26 -22L${(this.x + 13).toFixed(1)} 9` : 'M-26 -22L-44 40'); this.toggleAttribute('data-cut', cut); this.toggleAttribute('data-close', close);
    this.text('dist', out ? this.say('cm', { n: this.num(cm, 1) }) : this.t.floor!); this.text('beamOut', this.t[cut ? 'broken' : 'whole']!); this.text('colour', close ? this.t[kind]! : this.t.nothing!); this.status(this.t[close ? 's3' : cut ? 's2' : out ? (this.x > -70 ? 's1' : 's0') : 's15']!, close ? 'good' : 'plain');
  }
}
customElements.define('robot-sees', RobotSees);

class HubPorts extends Toy {
  setup() { this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-port]'); if (b) this.show(b.dataset.port!); }); this.addEventListener('focusin', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-port]'); if (b) this.show(b.dataset.port!); }); }
  show(k: string) { this.querySelectorAll('[data-port]').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.port === k))); this.status(this.t[`p_${k}`]!); }
}
customElements.define('hub-ports', HubPorts);
