import { loadFilm } from '../lib/film';
import { Toy, holdPage, still } from '../lib/toy';

const ENDS = [12, 34, 55, 74, 88, 101]; // where on the path each stop ends, in percent
class BallPath extends Toy {
  setup() {
    const ball = this.$('ball'), path = this.$<SVGPathElement>('path'), input = this.querySelector<HTMLInputElement>('input')!, svg = ball.closest('svg')!, length = path.getTotalLength();
    const spots = Array.from({ length: 201 }, (_, i) => { const p = path.getPointAtLength((length * i) / 200); return [p.x, p.y * 0.82875] as const; }); let on = false;
    const draw = () => {
      const v = Number(input.value), [x, y] = spots[Math.round(v * 2)]!, k = ENDS.findIndex((e) => v < e), [name, text] = (this.t.stops as unknown as [string, string][])[k]!;
      ball.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`); this.status(text); input.setAttribute('aria-valuetext', name); this.$$('stop').forEach((li, i) => { li.toggleAttribute('data-on', i === k); li.toggleAttribute('data-past', i < k); });
    };
    this.onChange(draw); holdPage(ball);
    ball.addEventListener('pointerdown', (e) => { on = true; ball.setPointerCapture((e as PointerEvent).pointerId); e.preventDefault(); });
    ball.addEventListener('pointermove', (e) => { // to the nearest place on the path, but never jumping far along it
      if (!on) return; const p = new DOMPoint((e as PointerEvent).clientX, (e as PointerEvent).clientY).matrixTransform(svg.getScreenCTM()!.inverse()), now = Math.round(Number(input.value) * 2); let best = now, near = Infinity;
      for (let i = Math.max(0, now - 24); i <= Math.min(200, now + 24); i++) { const d = Math.hypot(spots[i]![0] - p.x, spots[i]![1] - p.y); if (d < near) { near = d; best = i; } } input.value = String(best / 2); draw();
    });
    for (const k of ['pointerup', 'pointercancel']) ball.addEventListener(k, () => { on = false; });
    const video = this.querySelector('video')!; let seen = false;
    if (!still.matches) new IntersectionObserver(([e]) => { seen = e!.isIntersecting; if (!seen) return video.pause(); loadFilm(video, this.offsetWidth * devicePixelRatio < 1000 ? this.dataset.small! : this.dataset.src!).then(() => { if (seen) video.play().catch(() => {}); }); }).observe(this);
    draw();
  }
}
customElements.define('ball-path', BallPath);
