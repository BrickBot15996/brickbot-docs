import { AUTO, DRIVE, FLOWERS_OPEN, LAST, SCORES, pose, total } from '../lib/match';
import { Toy, clamp } from '../lib/toy';

const SPEED = LAST / 32, HIVE = { red: 58, blue: 86 }, SHOOTING = 7; // the whole match takes about half a minute; a robot shoots for 7 seconds before the hive tips
class MatchPlay extends Toy {
  at = 0; playing = false; angle = [0, 0, 180, 180]; slider!: HTMLInputElement;
  setup() {
    this.slider = this.$<HTMLInputElement>('status').parentElement!.querySelector('input[type=range]')!;
    this.$('go').addEventListener('click', () => { if (this.at >= LAST) this.at = 0; this.playing = !this.playing; this.draw(); this.wake(); });
    this.onChange(() => { this.playing = false; this.at = Number(this.slider.value); this.draw(); });
    this.draw();
  }
  tick(dt: number) { if (!this.playing) return false; this.at = Math.min(LAST, this.at + dt * SPEED); if (this.at >= LAST) this.playing = false; this.draw(); return this.playing; }
  draw() {
    const at = this.at, left = at < AUTO ? AUTO - at : at < DRIVE ? DRIVE - at : LAST - at, s = Math.ceil(left), phase = at < AUTO ? 'auto' : at < DRIVE ? 'pause' : at < FLOWERS_OPEN ? 'drive' : at < LAST ? 'flowers' : 'over';
    this.slider.value = String(at); this.slider.setAttribute('aria-valuetext', `${this.t[`p_${phase}`]}, ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.text('time', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); this.text('phase', this.t[`p_${phase}`]!);
    this.text('red', String(total('red', at))); this.text('blue', String(total('blue', at)));
    this.text('go', this.t[this.playing ? 'stop' : at >= LAST ? 'again' : 'go']!);
    this.$$('bot').forEach((g, i) => {
      const p = pose(i, at), q = pose(i, Math.min(LAST, at + 0.8)), moving = Math.hypot(q.x - p.x, q.y - p.y) > 0.15, shot = SCORES.find((x) => x.bot === i && at > x.at - SHOOTING && at <= x.at);
      if (shot) this.angle[i] = (Math.atan2(72 - p.y, HIVE[shot.side] - p.x) * 180) / Math.PI; else if (moving) this.angle[i] = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${this.angle[i]!.toFixed(1)})`);
    });
    const shot = SCORES.find((x) => x.bot !== undefined && at > x.at - SHOOTING && at <= x.at), balls = [...this.$('balls').children] as SVGCircleElement[];
    balls.forEach((b, i) => {
      const k = shot ? (at - (shot.at - SHOOTING + i * 0.75)) / 1.5 : -1; b.style.opacity = k > 0 && k < 1 ? '1' : '0'; if (!shot || k <= 0 || k >= 1) return;
      const p = pose(shot.bot!, at); b.setAttribute('cx', String(p.x + (HIVE[shot.side] - p.x) * k)); b.setAttribute('cy', String(p.y + (72 - p.y) * k)); b.setAttribute('r', (1.9 + 1.6 * Math.sin(Math.PI * clamp(k, 0, 1))).toFixed(2));
    });
    this.$$('hive').forEach((g, i) => { const side = i ? 'blue' : 'red', tips = SCORES.filter((x) => x.side === side && x.bot !== undefined && x.at <= at).length; g.toggleAttribute('data-down', tips % 2 === 1); });
    this.$$('flower').forEach((g) => g.toggleAttribute('data-open', at >= FLOWERS_OPEN));
    const recent = SCORES.filter((x) => x.at <= at && at - x.at < 9), now = recent.at(-1);
    if (at >= LAST) this.status(this.say('over', { red: total('red', LAST), blue: total('blue', LAST) }), 'good');
    else if (now) this.status(this.say(now.text, { who: this.t[now.side]!, n: now.points }), 'good'); else this.status(this.t[`s_${phase}`]!);
  }
}
customElements.define('match-play', MatchPlay);
