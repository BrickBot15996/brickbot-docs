import { Toy, still } from '../lib/toy';
const spot = (m: number, r: number) => { const a = (m / 10) * Math.PI * 2; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
/** Ten minutes in fifteen seconds. */
class InterviewClock extends Toy {
  at = 0; on = false;
  setup() {
    const arc = (a: number, b: number) => `M${spot(a, 40)}A40 40 0 0 1 ${spot(b, 40)}`;
    this.$('scene').innerHTML = `<g transform="translate(-52 0)"><path d="${arc(0.08, 4.92)}" fill="none" stroke="#ffec17" stroke-width="12"/><path d="${arc(5.08, 9.92)}" fill="none" stroke="#bdb9ad" stroke-width="12"/>${[0, 5].map((m) => `<text class="lbl" style="font-size:8px" x="${spot(m, 25).split(' ')[0]}" y="${Number(spot(m, 25).split(' ')[1]) + 3}">${m}</text>`).join('')}<path data-ref="hand" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><circle r="3.500" fill="#fff"/></g>${['talk', 'questions'].map((k, i) => `<g data-ref="part" transform="translate(14 ${i * 40 - 32})"><rect width="90" height="30" rx="4" fill="${i ? '#bdb9ad' : '#ffec17'}"/><text class="lbl start" x="8" y="13" style="font-size:8.500px;font-weight:800;fill:#111">${this.t[k]}</text><text class="lbl start" x="8" y="23" style="font-size:7px;fill:#33312a">${this.t[`${k}2`]}</text></g>`).join('')}`;
    this.onChange(() => { this.on = false; this.at = Number(this.value('min')); this.draw(); }); this.$('go').addEventListener('click', () => { this.at = still.matches ? 10 : 0; this.on = !still.matches; this.draw(); this.wake(); }); this.draw();
  }
  tick(dt: number) { if (!this.on) return false; this.at = Math.min(10, this.at + dt / 1.5); if (this.at >= 10) this.on = false; this.querySelector<HTMLInputElement>('input[type="range"]')!.value = String(this.at); this.draw(); return this.on; }
  draw() { const m = this.at; this.$('hand').setAttribute('d', `M0 0L${spot(m, 32)}`); this.$$('part').forEach((p, i) => { p.style.opacity = (m < 5) === !i && m < 10 ? '1' : '0.3'; }); this.text('minOut', this.say('minutes', { n: Math.floor(m) })); this.status(this.t[m < 0.6 ? 'hello' : m < 4 ? 'present' : m < 5 ? 'finish' : m < 8.5 ? 'answer' : m < 10 ? 'last' : 'over']!); }
}
customElements.define('interview-clock', InterviewClock);
