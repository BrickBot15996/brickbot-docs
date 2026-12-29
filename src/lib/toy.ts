/** Base for the interactive blocks: element lookup, number formatting, and an animation loop that only runs while on screen. */
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export abstract class Toy extends HTMLElement {
  t: Record<string, string> = {};
  private frame = 0;
  private last = 0;
  private seen = false;
  private watcher?: IntersectionObserver;
  private soon?: IntersectionObserver;

  connectedCallback() {
    this.t = JSON.parse(this.dataset.t ?? '{}');
    if ((this.constructor as typeof Toy).lazy) { this.soon = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; this.soon!.disconnect(); this.boot(); this.dataset.ready = ''; }, { rootMargin: '900px' }); this.soon.observe(this); }
    else this.boot();
  }
  /** For toys full of pictures: set up only when the reader gets near, so a long lesson doesn't load them all at once. */
  static lazy = false;
  private boot() {
    this.setup();
    this.watcher = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.wake(); }, { rootMargin: '80px' });
    this.watcher.observe(this);
    this.soon = new IntersectionObserver(([e]) => { if (e.isIntersecting) { this.soon!.disconnect(); this.near(); } }, { rootMargin: '900px' });
    this.soon.observe(this);
  }
  disconnectedCallback() { this.watcher?.disconnect(); this.soon?.disconnect(); cancelAnimationFrame(this.frame); this.frame = 0; }

  abstract setup(): void;
  /** Called once, a screen or so before the toy scrolls into view: the moment to fetch its images. */
  near() {}
  /** One animation step. Return false when there is nothing left to animate; wake() starts it again. */
  tick(_dt: number, _now: number): boolean { return false; }
  wake() {
    if (this.frame || !this.seen) return;
    this.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      const more = this.seen && this.tick(dt, now / 1000);
      this.toggleAttribute('data-moving', more); this.frame = more ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }

  $<T extends Element = SVGElement>(ref: string) { return this.querySelector<T>(`[data-ref="${ref}"]`)!; }
  $$<T extends Element = SVGElement>(ref: string) { return [...this.querySelectorAll<T>(`[data-ref="${ref}"]`)]; }
  text(ref: string, value: string) { const el = this.$(ref); if (el.textContent !== value) el.textContent = value; }
  /** "Up in {s} seconds" → "Up in 2.1 seconds" */
  say(key: string, values: Record<string, string | number> = {}) { return (this.t[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? '')); }
  num(n: number, digits = 1) { return n.toLocaleString(document.documentElement.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
  /** Set the message under the scene. `mood` colours it. */
  status(text: string, mood: 'plain' | 'good' | 'bad' = 'plain') {
    const el = this.$<HTMLElement>('status');
    if (el.textContent !== text) el.textContent = text;
    el.dataset.mood = mood;
  }
  /** Value of a radio group or slider called `name`. */
  value(name: string) {
    const el = this.querySelector<HTMLInputElement>(`input[data-name="${name}"]:is([type="range"], :checked)`)!;
    return el.value;
  }
  /** Light these lines (from 1) of the toy's code. */
  lines(...on: number[]) { this.querySelectorAll('.java .line').forEach((l, i) => l.toggleAttribute('data-on', on.includes(i + 1))); }
  onChange(fn: () => void) { this.addEventListener('input', fn); }
}

export const turn = (el: Element, x: number, y: number, a: number) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((a * 180) / Math.PI).toFixed(2)})`);

/**
 * Keep the page still while a finger drags `el`. CSS touch-action alone is not reliable on shapes inside an SVG.
 * With `sideways`, a mostly vertical swipe still scrolls the page.
 */
export function holdPage(el: Element, sideways = false) {
  let x = 0, y = 0, mine = !sideways;
  el.addEventListener('touchstart', (e) => {
    const t = (e as TouchEvent).touches[0]; x = t.clientX; y = t.clientY; mine = !sideways;
    if (!sideways && e.cancelable) e.preventDefault();
  }, { passive: false });
  el.addEventListener('touchmove', (e) => {
    const t = (e as TouchEvent).touches[0];
    if (!mine) mine = Math.abs(t.clientX - x) > Math.abs(t.clientY - y);
    if (mine && e.cancelable) e.preventDefault();
  }, { passive: false });
}

/** Rotate something by dragging round its centre. Reports the change in angle; `end` gets the release speed (rad/s). */
export function dragTurn(el: SVGElement, centre: () => [number, number], move: (delta: number) => void, end: (speed: number) => void = () => {}) {
  const svg = el.closest('svg')!;
  let prev = 0, speed = 0, time = 0, id = -1;
  const angle = (e: PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()), [x, y] = centre();
    return Math.atan2(p.y - y, p.x - x);
  };
  holdPage(el);
  el.addEventListener('pointerdown', (e) => {
    if (id >= 0 || e.button) return;
    id = e.pointerId; el.setPointerCapture(id); prev = angle(e); speed = 0; time = e.timeStamp; move(0);
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const a = angle(e), d = Math.atan2(Math.sin(a - prev), Math.cos(a - prev)), dt = Math.max(1, e.timeStamp - time) / 1000;
    speed = speed * 0.6 + (d / dt) * 0.4; prev = a; time = e.timeStamp;
    move(d);
  });
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; end(e.timeStamp - time > 80 ? 0 : clamp(speed, -14, 14)); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
