import { still } from '../lib/toy';

const STAY = 3.4; // seconds at each mechanism
customElements.define('robot-lens', class extends HTMLElement {
  connectedCallback() {
    const links = [...this.querySelectorAll<HTMLAnchorElement>('a[data-part]')], spot = (a: HTMLElement) => [Number(a.dataset.x), Number(a.dataset.y)] as const;
    const view = this.querySelector('.lens__view')!, video = this.querySelector('video')!, lines = [...this.querySelectorAll<SVGLineElement>('[data-line]')], round = links.filter((a) => a.dataset.part !== 'turret'); // the turret stands still
    let [x, y] = spot(links[0]!), to: readonly [number, number] = [x, y], free = false, wait = STAY, turn = 0, seen = false, raf = 0, last = 0;
    const put = () => {
      this.style.setProperty('--x', `${(x * 100).toFixed(2)}%`); this.style.setProperty('--y', `${(y * 100).toFixed(2)}%`);
      const near = links.map((a) => { const [u, v] = spot(a); return Math.hypot(u - x, (v - y) * 0.83); }), best = Math.min(...near), on = best < 0.13 ? links[near.indexOf(best)]!.dataset.part : '';
      for (const a of links) a.toggleAttribute('data-on', a.dataset.part === on); for (const l of lines) l.toggleAttribute('data-on', l.dataset.line === on);
    };
    const tick = (ms: number) => {
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      if (!free && (wait -= dt) <= 0) { wait = STAY; turn = (turn + 1) % round.length; to = spot(round[turn]!); }
      const k = 1 - Math.exp(-dt * (free ? 16 : 3.6)), dx = to[0] - x, dy = to[1] - y;
      if (Math.abs(dx) + Math.abs(dy) > 0.0004) { x += dx * k; y += dy * k; put(); }
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    const go = (p: readonly [number, number]) => { to = p; if (still.matches) { [x, y] = p; put(); } };
    const follow = (e: PointerEvent) => { const r = view.getBoundingClientRect(); free = true; go([Math.max(0, Math.min(1, (e.clientX - r.x) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.y) / r.height))]); };
    const leave = () => { free = false; wait = 1.6; };
    this.addEventListener('pointermove', (e) => { if (!(e.target as Element).closest('.lens__labels')) follow(e); });
    this.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('.lens__labels')) follow(e); });
    this.addEventListener('pointerleave', leave); this.addEventListener('pointercancel', leave);
    for (const a of links) { const show = () => { free = true; go(spot(a)); }; a.addEventListener('pointerenter', show); a.addEventListener('focus', show); a.addEventListener('blur', leave); }
    put();
    new IntersectionObserver(([e]) => {
      seen = e!.isIntersecting; if (still.matches) return; if (!seen) return video.pause();
      if (!video.src) video.src = this.offsetWidth * devicePixelRatio < 1000 ? video.dataset.small! : video.dataset.src!;
      video.play().catch(() => {}); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }).observe(this);
  }
});
