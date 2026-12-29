import { AUTO, DRIVE, FLOWERS_OPEN, LAST, SCORES, SPEED, total } from '../lib/match';
import { loadFilm } from '../lib/film';
import { Toy } from '../lib/toy';

class MatchPlay extends Toy {
  at = 0; slider!: HTMLInputElement; film!: HTMLVideoElement;
  setup() {
    this.slider = this.querySelector('input[type=range]')!; this.film = this.$<HTMLVideoElement>('film');
    this.$('go').addEventListener('click', () => { if (!this.film.paused) return this.film.pause(); if (this.at >= LAST) this.at = 0; const go = this.$('go'); go.setAttribute('aria-busy', 'true'); this.near().then(() => this.film.play()).catch(() => {}).finally(() => go.removeAttribute('aria-busy')); });
    for (const e of ['play', 'pause', 'ended']) this.film.addEventListener(e, () => { if (e === 'ended') this.at = LAST; this.draw(); this.wake(); });
    this.film.addEventListener('seeked', () => { if (this.film.paused) this.seek(); }); // the line may have moved on while the film was still looking
    this.onChange(() => { this.film.pause(); this.at = Number(this.slider.value); this.near(); this.draw(); });
    new IntersectionObserver(([e]) => { if (!e!.isIntersecting) this.film.pause(); }).observe(this.film);
    this.draw();
  }
  near() { const w = this.film.offsetWidth; return loadFilm(this.film, w < 500 || w * devicePixelRatio < 800 ? this.dataset.small! : this.dataset.src!).then(() => { if (this.film.paused) this.seek(); }); }
  seek() { const to = this.at / SPEED; if (!this.film.seeking && Math.abs(this.film.currentTime - to) > 0.02) this.film.currentTime = to; }
  tick() { if (this.film.paused) return false; if (!this.film.seeking) this.at = Math.min(LAST, this.film.currentTime * SPEED); this.draw(); return true; }
  draw() {
    const at = this.at, left = at < AUTO ? AUTO - at : at < DRIVE ? DRIVE - at : LAST - at, s = Math.ceil(left), phase = at < AUTO ? 'auto' : at < DRIVE ? 'pause' : at < FLOWERS_OPEN ? 'drive' : at < LAST ? 'flowers' : 'over', clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    this.slider.value = String(at); this.slider.setAttribute('aria-valuetext', `${this.t[`p_${phase}`]}, ${clock}`);
    this.text('time', clock); this.text('phase', this.t[`p_${phase}`]!);
    this.text('red', String(total('red', at))); this.text('blue', String(total('blue', at)));
    this.text('go', this.t[!this.film.paused && at < LAST ? 'stop' : at >= LAST ? 'again' : 'go']!);
    // each part of the match gets its first ten seconds to be explained; after that the newest points are shown
    const since = at - { auto: 0, pause: AUTO, drive: DRIVE, flowers: FLOWERS_OPEN, over: LAST }[phase], now = SCORES.findLast((x) => x.at <= at && at - x.at < 9);
    if (at >= LAST) this.status(this.say('over', { red: total('red', LAST), blue: total('blue', LAST) }), 'good');
    else if (now && (phase === 'auto' || since > 10)) this.status(this.say(now.text, { who: this.t[now.side]!, n: now.points }), 'good'); else this.status(this.t[`s_${phase}`]!);
  }
}
customElements.define('match-play', MatchPlay);
