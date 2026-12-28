import { Toy, still } from '../lib/toy';

/** The pieces are drawn at build time (lib/solid.ts); pulling them apart only slides them along one axis. */
class TakeApart extends Toy {
  pieces: { el: SVGGElement; key: number; go: number }[] = [];
  open = 0; to = 0; order = '';

  setup() {
    this.pieces = this.$$<SVGGElement>('piece').map((el) => ({ el, key: Number(el.dataset.key), go: Number(el.dataset.go) }));
    this.$<HTMLInputElement>('openIn').addEventListener('input', (e) => { this.open = this.to = Number((e.target as HTMLInputElement).value) / 100; this.draw(); });
    this.addEventListener('click', (e) => { const part = (e.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part; if (part) this.pick(part); });
    this.draw();
    // opens a little by itself the first time, so it's clear that it can
    if (!still.matches) { this.to = 0.45; } else { this.open = this.to = 0.45; this.sync(); this.draw(); }
  }
  pick(part: string) {
    for (const el of this.querySelectorAll<HTMLElement | SVGElement>('[data-part]')) {
      el.toggleAttribute('data-on', el.dataset.part === part);
      if (el instanceof HTMLButtonElement) el.setAttribute('aria-pressed', String(el.dataset.part === part));
    }
    this.toggleAttribute('data-picked', true);
    this.status(this.say(part));
  }
  sync() { this.$<HTMLInputElement>('openIn').value = String(Math.round(this.open * 100)); }
  draw() {
    const zx = Number(this.dataset.zx), zy = Number(this.dataset.zy);
    for (const p of this.pieces) { const z = p.go * this.open; p.el.setAttribute('transform', `translate(${(z * zx).toFixed(1)} ${(z * zy).toFixed(1)})`); }
    // nearest piece last
    const sorted = this.pieces.toSorted((a, b) => a.key + a.go * this.open - b.key - b.go * this.open), order = sorted.map((p) => p.key).join();
    if (order !== this.order) { this.order = order; this.$('pieces').append(...sorted.map((p) => p.el)); }
  }
  tick(dt: number) {
    if (this.open === this.to) return false;
    this.open += (this.to - this.open) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(this.to - this.open) < 0.004) this.open = this.to;
    this.sync(); this.draw();
    return true;
  }
}
customElements.define('take-apart', TakeApart);
