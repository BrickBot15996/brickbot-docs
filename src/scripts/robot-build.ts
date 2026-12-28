import { still } from '../lib/toy';

const FPS = 30, SKETCH = 1.9, REST = 0.55; // seconds the sketch takes to draw, and how long the film rests at each step so its numbers can be read
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
/** `p` is where the build stands: -1 to 0 the sketch is drawn, then each whole number is a finished step. After the last one the film goes on for a moment: the robot wakes up. */
customElements.define('robot-build', class extends HTMLElement {
  connectedCallback() {
    const $ = <T extends Element>(q: string) => this.querySelector<T>(q)!, all = <T extends Element>(q: string) => [...this.querySelectorAll<T>(q)];
    const names: string[] = JSON.parse(this.dataset.steps!), LAST = names.length - 1, stops = this.dataset.stops!.split(',').map(Number), END = Number(this.dataset.frames) - 1;
    const film = $<HTMLVideoElement>('.build__film'), poster = $<HTMLElement>('.build__pic'), outline = $<SVGPathElement>('[data-outline]'), holes = $<SVGGElement>('[data-holes]'), dims = all<SVGGElement>('[data-dim]'), count = all<SVGTextElement>('[data-dim="0"] [data-n]').map((o) => [o, Number(o.dataset.n)] as const), items = all<HTMLButtonElement>('[data-step]'), bar = $<HTMLElement>('[role=slider]'), list = $<HTMLElement>('.build__list'), view = $<HTMLElement>('.build__view'), now = $('.build__now b');
    const wide = matchMedia('(min-width: 901px)');
    let p = still.matches ? LAST : -1, to = LAST, mode: 'wait' | 'build' | 'wake' | 'free' = still.matches ? 'free' : 'wait', rest = 0, raf = 0, last = 0, held = false, seen = false, loaded = false, woke = false;
    const frame = (x: number) => { x = clamp(x, 0, LAST); const i = Math.min(LAST - 1, Math.floor(x)); return stops[i]! + (stops[i + 1]! - stops[i]!) * (x - i); };
    const step = (f: number) => { const i = Math.min(LAST - 1, stops.findLastIndex((s) => s <= f)); return clamp(i + (f - stops[i]!) / (stops[i + 1]! - stops[i]!), 0, LAST); };
    const play = () => { if (film.paused) film.play().catch(() => { mode = 'free'; }); }; // where a film may not start by itself, the steps still work
    const seek = () => { if (loaded && !film.seeking) { const t = (Math.round(frame(p)) + 0.5) / FPS; if (Math.abs(film.currentTime - t) > 0.4 / FPS) film.currentTime = t; } };
    const draw = () => {
      film.style.opacity = loaded && p > 0.001 ? '1' : '0'; poster.style.opacity = !loaded && p >= LAST ? '1' : '0';
      outline.style.strokeDashoffset = String(1 - ease((p + 1) / 0.7)); const line = String(1 - ease((p - 0.02) / 0.06)); outline.style.opacity = line; holes.style.opacity = String(Math.min(Number(line), ease((p + 0.45) * 5)));
      // the camera starts to move a tenth into each step, so the numbers have to be gone by then
      for (const g of dims) { const k = Number(g.dataset.dim), d = p - k; g.style.opacity = String(d < 0 ? ease(1 + d / (k ? 0.05 : 0.4)) : 1 - ease(d / 0.09)); }
      if (p <= 0.1) for (const [o, n] of count) o.textContent = `${o.dataset.sign}${Math.round(n * ease((p + 0.4) / 0.36))}${o.dataset.unit}`;
      const at = clamp(Math.round(p), 0, LAST); this.style.setProperty('--p', p.toFixed(3));
      items.forEach((b, i) => { b.toggleAttribute('data-off', i > Math.max(p, -0.5) + 0.5); if (i === at && p > -0.5) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (bar.getAttribute('aria-valuenow') !== String(at + 1)) { bar.setAttribute('aria-valuenow', String(at + 1)); bar.setAttribute('aria-valuetext', names[at]!); } if (now.textContent !== names[at]) now.textContent = names[at]!;
    };
    const tick = (ms: number) => {
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms; raf = 0;
      if (mode === 'build') {
        if (document.activeElement?.closest('.search--big')) film.pause(); // waits while you search
        else if (p < 0) { p = Math.min(0, p + dt / SKETCH); if (p === 0) rest = REST * 2; }
        else if (rest > 0) { if ((rest -= dt) <= 0) { if (p >= LAST) awaken(); else if (loaded) play(); else rest = 0.1; } }
        else if (film.paused) play();
        else { const was = Math.floor(p + 1e-4), f = film.currentTime * FPS; p = Math.max(p, step(f)); if (p >= was + 1 - 1e-4) { film.pause(); p = was + 1; rest = REST; seek(); } }
      } else if (mode === 'wake') { if (film.ended || film.currentTime * FPS >= END - 0.5) { film.pause(); mode = 'free'; } }
      else { p = Math.abs(to - p) < 0.002 ? to : p + (to - p) * (1 - Math.exp(-dt * (held ? 22 : 5))); if (p <= 0 || !woke || p < LAST) seek(); if (p === to && p === LAST && !held && !woke && !still.matches && loaded) awaken(); }
      draw(); if (seen && (mode !== 'free' || p !== to || film.seeking)) wake();
    };
    /** The robot comes to life for three seconds, once each time it gets finished. */
    const awaken = () => { woke = true; mode = 'wake'; p = to = LAST; play(); };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); }, go = (x: number) => { if (mode !== 'free') film.pause(); mode = 'free'; to = clamp(x, 0, LAST); if (to < LAST) woke = false; if (still.matches && !held) p = to; if (!raf) last = performance.now(); draw(); wake(); };
    /** Drags with `x` the step under the pointer; a press that doesn't move stays a click. */
    const drag = (el: HTMLElement, x: (e: PointerEvent) => number, slack: number, ok = (_: PointerEvent) => true) => {
      let id = -1, from = [0, 0], on = false;
      el.addEventListener('pointerdown', (e) => { if (e.button || !ok(e)) return; id = e.pointerId; from = [e.clientX, e.clientY]; on = false; base = p; if (!slack) { e.preventDefault(); el.setPointerCapture(id); on = held = true; el.focus({ preventScroll: true }); } });
      el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (!on && Math.hypot(e.clientX - from[0]!, e.clientY - from[1]!) > slack) { on = held = true; el.setPointerCapture(id); start = from[0]!; } if (on) go(x(e)); });
      const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (on) { held = false; go(Math.round(to)); const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; el.addEventListener('click', stop, true); setTimeout(() => el.removeEventListener('click', stop, true), 0); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    };
    let base = 0, start = 0;
    const along = (e: PointerEvent) => { const r = list.getBoundingClientRect(); return wide.matches ? ((e.clientY - r.top) / r.height) * names.length - 1 : ((e.clientX - r.left) / r.width) * names.length - 0.5; };
    drag(bar, along, 0); drag(list, along, 6, (e) => !bar.contains(e.target as Node)); drag(view, (e) => base + ((e.clientX - start) / view.offsetWidth) * LAST, 8);
    items.forEach((b, i) => b.addEventListener('click', () => go(i)));
    bar.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (d) { e.preventDefault(); go(Math.round(mode === 'free' ? to : p) + d); } });
    draw();
    // the whole film is fetched first, so that jumping around in it never waits for the network
    const load = () => fetch(film.dataset[this.offsetWidth * devicePixelRatio < 1000 ? 'small' : 'src']!).then((r) => r.blob()).then((b) => new Promise<void>((ok, no) => { film.addEventListener('loadeddata', () => ok(), { once: true }); film.addEventListener('error', () => no(), { once: true }); film.preload = 'auto'; film.src = URL.createObjectURL(b); film.load(); }))
      .then(() => { loaded = true; film.addEventListener('seeked', () => wake()); last = performance.now(); seek(); draw(); wake(); }, () => { mode = 'free'; p = to = LAST; draw(); }); // no film: the finished robot
    let asked = false;
    new IntersectionObserver(([e]) => {
      seen = e!.isIntersecting; if (!seen) return film.pause(); last = performance.now(); if (!asked) { asked = true; load(); }
      if (mode === 'wait' && e!.intersectionRatio > 0.55) mode = 'build'; if (mode === 'wake') play(); if (mode !== 'wait') wake();
    }, { threshold: [0, 0.6] }).observe(view);
  }
});
