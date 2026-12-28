import { clamp, holdPage } from './toy';
import { spot } from './spin';
/** An on-screen stick at (x, y): drag it, or use the arrow keys. It springs back like a real one. `move` gets right and up, from -1 to 1. */
export function stick(g: SVGGElement, move: (right: number, up: number) => void, r = 16) {
  g.innerHTML = `<circle r="${r}" class="stick__base"/><g><circle r="${r * 0.56}" class="stick__top"/></g><circle r="${r * 1.5}" class="hit"/>`; g.classList.add('grab'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'application'); holdPage(g);
  const top = g.children[1]!, set = (x: number, y: number) => { const l = Math.max(1, Math.hypot(x, y)); top.setAttribute('transform', `translate(${(x / l) * r * 0.8} ${(y / l) * r * 0.8})`); move(x / l, -y / l); }; let id = -1; const held = new Set<string>();
  const from = (e: PointerEvent) => { const p = spot(e, g), m = g.transform.baseVal.consolidate()!.matrix; set(clamp((p.x - m.e) / r, -1, 1), clamp((p.y - m.f) / r, -1, 1)); };
  g.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; g.setPointerCapture(id); from(e); e.preventDefault(); }); g.addEventListener('pointermove', (e) => { if (e.pointerId === id) from(e); });
  for (const k of ['pointerup', 'pointercancel'] as const) g.addEventListener(k, (e) => { if (e.pointerId === id) { id = -1; set(0, 0); } });
  const keys = () => set(Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')), Number(held.has('ArrowDown')) - Number(held.has('ArrowUp')));
  g.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { e.preventDefault(); held.add(e.key); keys(); } }); g.addEventListener('keyup', (e) => { held.delete(e.key); keys(); }); g.addEventListener('blur', () => { held.clear(); set(0, 0); });
}
