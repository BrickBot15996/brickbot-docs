import { loadFilm } from '../lib/film';
import { Toy, still } from '../lib/toy';

class SeasonLine extends Toy {
  now = 0; goal = 0; ready = false; asked = false; shown = false; film!: HTMLVideoElement;
  setup() {
    this.film = this.$<HTMLVideoElement>('film'); const input = this.querySelector('input')!, at = this.dataset.at!.split(',').map(Number), steps = this.t.steps as unknown as [string, string, string, string][];
    const draw = () => {
      const i = Number(input.value), [name, when, text, path] = steps[i]!, k = at[i]!; if (k !== -2) this.goal = Math.max(0, k); // the robot stays whole behind the drive
      this.text('name', name); this.text('when', when); this.status(text); input.setAttribute('aria-valuetext', name); this.$<HTMLAnchorElement>('link').href = `/${this.t.lang}/${path}`;
      this.dataset.show = k === -1 ? 'field' : k === -2 ? 'top' : k === 0 ? 'sketch' : 'film'; if (still.matches) this.now = this.goal; this.wake(); this.drive();
    };
    this.onChange(draw); draw(); this.film.addEventListener('seeked', () => this.wake());
    new IntersectionObserver(([e]) => { this.shown = e!.isIntersecting; this.drive(); }).observe(this);
  }
  /** The driving film runs only while its step is on screen. */
  drive() {
    const video = this.$<HTMLVideoElement>('top'), on = () => this.shown && this.dataset.show === 'top' && !still.matches; if (!on()) return video.pause();
    loadFilm(video, this.offsetWidth * devicePixelRatio < 800 ? this.dataset.driveSmall! : this.dataset.drive!).then(() => { if (on()) video.play().catch(() => {}); });
  }
  near() { if (this.asked) return; this.asked = true; fetch(this.offsetWidth * devicePixelRatio < 1000 ? this.dataset.small! : this.dataset.src!).then((r) => r.blob()).then((b) => { this.film.addEventListener('loadeddata', () => { this.ready = true; this.wake(); }, { once: true }); this.film.preload = 'auto'; this.film.src = URL.createObjectURL(b); this.film.load(); }).catch(() => {}); }
  /** The film runs to its new place instead of jumping there. */
  tick(dt: number) {
    if (!this.ready) return false; const d = this.goal - this.now; this.now = Math.abs(d) < 0.6 ? this.goal : this.now + d * (1 - Math.exp(-dt * 4));
    const t = (Math.round(this.now) + 0.5) / 30; if (!this.film.seeking && Math.abs(this.film.currentTime - t) > 0.013) this.film.currentTime = t; return this.now !== this.goal || this.film.seeking;
  }
}
customElements.define('season-line', SeasonLine);
