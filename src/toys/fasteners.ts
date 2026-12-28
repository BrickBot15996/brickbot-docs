import { Toy, still } from '../lib/toy';

const NUT = 5, K = 3.4, LENGTHS = [8, 12, 16, 20, 25, 30]; // an M4 lock nut is 5 mm high; drawing units per mm
/** Stack from left to right: head, plate, spacers, plate, nut, then a wheel 6 mm further. */
class ScrewStack extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const gap = Number(this.value('gap')), len = Number(this.value('len')), stack = 2.5 + gap + 3, need = stack + NUT, x = (mm: number) => (mm * K).toFixed(1), left = len - need, state = len <= stack ? 'none' : left < 0 ? 'short' : left > 6 ? 'hit' : LENGTHS.some((l) => l >= need && l < len) ? 'long' : 'good', bad = state !== 'good' && state !== 'long'; this.text('gap', this.say('mm', { n: gap }));
    const plate = (at: number, t: number) => `<path class="sk-plate" d="M${x(at)} -34h${x(t)}V34h-${x(t)}z"/>`, thread = Array.from({ length: Math.floor((len * K) / 2.4) }, (_, i) => `M${(i * 2.4 + 1).toFixed(1)} -6.8l1.200 13.600`).join('');
    this.$('scene').innerHTML = `${plate(0, 2.5)}${gap ? `<path class="stack__spacer" d="M${x(2.5)} -11h${x(gap)}V11h-${x(gap)}z"/>` : ''}${plate(2.5 + gap, 3)}<path class="stack__wheel ${state === 'hit' ? 'is-bad' : ''}" d="M${x(need + 6)} -40h26V40h-26z"/><text class="sk-text" x="${Number(x(need + 6)) + 13}" y="50">${this.t.wheel}</text><path class="stack__nut" d="M${x(stack)} -12h${x(3.6)}q${x(1.4)} 3 ${x(1.4)} 7V5q0 4 -${x(1.4)} 7h-${x(3.6)}z"/><path class="stack__ring" d="M${x(stack + 3.4)} -9h${x(1.1)}V9h-${x(1.1)}z"/><path class="stack__screw" d="M0 -13h-3q-4.500 5 -4.500 13t4.500 13h3zM0 -6.800H${x(len)}V6.800H0z"/><path class="stack__thread" d="${thread}"/><path class="sk-dim is-main" d="M0 -46V-54M0 -50H${x(len)}M${x(len)} -46V-54"/><text class="sk-text is-main" x="${(len * K) / 2}" y="-57">${this.say('mm', { n: len })}</text>`;
    this.status(this.say(state, { n: this.num(need, 1) }), bad ? 'bad' : state === 'good' ? 'good' : 'plain');
  }
}
customElements.define('screw-stack', ScrewStack);

/** Three joints on one shaking plate. How fast each one loosens is an example, not a measurement. */
class ShakeLoose extends Toy {
  hits = 0; on = false; now = 0;
  setup() { this.$('go').addEventListener('click', () => { this.hits = 0; if (still.matches) { this.hits = 200; this.draw(0); } else { this.on = true; this.draw(0); this.wake(); } }); this.draw(0); }
  tick(dt: number, now: number) { if (!this.on) return false; this.hits = Math.min(200, this.hits + dt * 34); if (this.hits >= 200) this.on = false; this.draw(this.on ? Math.sin(now * 74) * 1.6 : 0); return this.on; }
  draw(shake: number) {
    const loose = [Math.max(0, (this.hits - 25) / 75), Math.max(0, (this.hits - 70) / 100), 0].map((v) => Math.min(1.4, v)), names = [this.t.plain, this.t.spring, this.t.lock];
    this.$('scene').innerHTML = `<g transform="translate(0 ${shake.toFixed(2)})"><rect class="sk-plate" x="-86" y="-4" width="172" height="8" rx="1.500"/>${loose.map((v, i) => { const x = (i - 1) * 58, y = 4 + v * 15, fell = v >= 1.4; return `<rect class="sk-plate is-ours" x="${x - 17}" y="${(4 + v * 4).toFixed(1)}" width="34" height="6"/><path class="stack__screw" d="M${x - 9} -4q0 -5 9 -5t9 5zM${x - 4} -4h8V32h-8z"/><path class="stack__thread" d="${Array.from({ length: 10 }, (_, j) => `M${x - 4} ${j * 3.4 + 0.5}l8 1.500`).join('')}"/>${i === 1 ? `<path class="shake__spring" d="M${x - 9} ${(y + 7.5).toFixed(1)}l18 1.500"/>` : ''}<g transform="translate(${x} ${(y + 6 + (i === 1 ? 3.5 : 0) + (fell ? 8 : 0)).toFixed(1)}) rotate(${fell ? 14 : 0})"><rect class="stack__nut ${fell ? 'is-bad' : ''}" x="-10" width="20" height="${i === 2 ? 11 : 8}" rx="1.500"/>${i === 2 ? '<rect class="stack__ring" x="-7" y="8" width="14" height="3"/>' : `<path class="shake__mark" d="M${(-7 + ((v * 40) % 14)).toFixed(1)} 1v6"/>`}</g>`; }).join('')}</g>${names.map((n, i) => `<text class="sk-text" x="${(i - 1) * 58}" y="68">${n}</text>`).join('')}`;
    this.text('hits', String(Math.round(this.hits))); this.$<HTMLButtonElement>('go').disabled = this.on; this.status(this.on ? this.t.busy! : this.hits ? this.t.done! : this.t.start!, !this.on && this.hits ? 'good' : 'plain');
  }
}
customElements.define('shake-loose', ShakeLoose);

const HEADS = [['button', 2.2, 7.6], ['socket', 4, 7], ['sunk', 0, 8]] as const; // height above the plate and width, mm
class ThreeHeads extends Toy {
  setup() { this.onChange(() => this.draw()); this.draw(); }
  draw() {
    const room = Number(this.value('room')), S = 4; this.text('room', this.say('mm', { n: this.num(room, 1) })); const ok = HEADS.filter(([, h]) => h < room || (h === 0 && room > 0)).map(([k]) => this.t[k]);
    this.$('scene').innerHTML = `<rect class="sk-plate is-ours" x="-88" y="${-room * S - 14}" width="176" height="14" rx="1.500"/><text class="sk-text" x="-84" y="${-room * S - 4.500}" style="text-anchor:start">${this.t.moving}</text><rect class="sk-plate" x="-88" y="0" width="176" height="12"/>${HEADS.map(([k, h, w], i) => { const x = (i - 1) * 56, bad = h > 0 ? h >= room : room <= 0, r = (w * S) / 2, hex = k === 'socket' ? 6 : 5; return `<path class="stack__screw ${bad ? 'is-bad' : ''}" d="${k === 'button' ? `M${x - r} 0q2 -8.800 ${r} -8.800t${r} 8.800z` : k === 'socket' ? `M${x - r} 0v-16h${2 * r}v16z` : `M${x - r} 0h${2 * r}l-7.500 8.500h${-(2 * r - 15)}z`}M${x - 8} ${k === 'sunk' ? 8 : 0}h16V34h-16z"/><path class="heads__key" d="M${x - hex} ${-h * S - 0.3}h${2 * hex}v${k === 'socket' ? 8 : 5}h${-2 * hex}z"/><text class="sk-text" x="${x}" y="46">${this.t[k]}</text><text class="sk-text" x="${x}" y="56">${this.say('mm', { n: this.num(h, 1) })}</text>`; }).join('')}`;
    this.status(ok.length === 3 ? this.t.all! : ok.length ? this.say('some', { list: ok.join(this.t.and) }) : this.t.none!, ok.length === 3 ? 'good' : ok.length ? 'plain' : 'bad');
  }
}
customElements.define('three-heads', ThreeHeads);
