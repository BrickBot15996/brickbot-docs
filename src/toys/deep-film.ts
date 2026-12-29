import { long, stopAt, type Film } from '../lib/deep';
import { loadFilm } from '../lib/film';
import { Toy } from '../lib/toy';

/** A film you can drag through, with a line of text for each stop. */
class DeepFilm extends Toy {
  at = 0; which!: Film; end = 0; slider!: HTMLInputElement; film!: HTMLVideoElement;
  setup() {
    this.which = this.dataset.film as Film; this.end = long(this.which); this.slider = this.querySelector('input')!; this.film = this.$<HTMLVideoElement>('film');
    this.$('go').addEventListener('click', () => { if (!this.film.paused) return this.film.pause(); if (this.at >= this.end) this.at = 0; const go = this.$('go'); go.setAttribute('aria-busy', 'true'); this.near().then(() => this.film.play()).catch(() => {}).finally(() => go.removeAttribute('aria-busy')); });
    for (const e of ['play', 'pause', 'ended']) this.film.addEventListener(e, () => { if (e === 'ended') this.at = this.end; this.draw(); this.wake(); });
    for (const e of ['loadeddata', 'seeked']) this.film.addEventListener(e, () => { if (this.film.paused) this.seek(); }); // the slider may have moved on while the film was still loading or looking
    this.onChange(() => { this.film.pause(); this.at = Number(this.slider.value); this.near(); this.draw(); });
    new IntersectionObserver(([e]) => { if (!e!.isIntersecting) this.film.pause(); }).observe(this.film);
    this.draw();
  }
  near() { const w = this.film.offsetWidth; return loadFilm(this.film, w < 500 || w * devicePixelRatio < 800 ? this.dataset.small! : this.dataset.src!).then(() => { if (this.film.paused) this.seek(); }); }
  seek() { if (!this.film.seeking && Math.abs(this.film.currentTime - this.at) > 0.02) this.film.currentTime = this.at; }
  tick() { if (this.film.paused) return false; if (!this.film.seeking) this.at = Math.min(this.end, this.film.currentTime); this.draw(); return true; }
  draw() {
    const k = stopAt(this.which, this.at), [name, text] = (this.t.stops as unknown as [string, string][])[k]!;
    this.slider.value = String(this.at); this.slider.setAttribute('aria-valuetext', name); this.status(text);
    this.$$('stop').forEach((li, i) => { li.toggleAttribute('data-on', i === k); li.toggleAttribute('data-past', i < k); });
    this.text('go', this.t[!this.film.paused && this.at < this.end ? 'stop' : this.at >= this.end ? 'again' : 'go']!);
  }
}
customElements.define('deep-film', DeepFilm);
