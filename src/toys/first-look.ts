import { Toy, still } from '../lib/toy';
import { draw, lying, plate, ring, type Slab } from '../lib/turntable';
import { spin } from '../lib/spin';
import { cube } from '../lib/cad';

// yaw and pitch of each view; the last one looks at a corner
const VIEWS = [[0, 0], [90, 0], [0, 90], [35, 28]] as const, CLOSE = 9;
const PART: Slab[] = [
  { outline: [[-40, -26], [40, -26], [40, -8], [4, -8], [-14, 26], [-40, 26]], holes: [ring(7, -26, 10), ring(4, 26, -17)], z0: -16, z1: 6, color: '#93b4cc' },
  { outline: plate(26, 14, 0, -27, -19), z0: 6, z1: 18, color: '#93b4cc' },
];
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
class ViewMatch extends Toy {
  view = { yaw: -38, pitch: 24 }; goal = 0; done = new Set<number>(); snap = false;
  setup() {
    const svg = this.querySelector<SVGSVGElement>('svg[role="img"]')!; spin(svg, this.view, () => { this.snap = false; this.draw(); }, true); svg.tabIndex = 0;
    svg.addEventListener('keydown', (e) => { const d = ({ ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] } as Record<string, [number, number]>)[e.key]; if (!d) return; e.preventDefault(); this.view.yaw += d[0]; this.view.pitch = Math.max(-90, Math.min(90, this.view.pitch + d[1])); this.draw(); });
    for (const e of ['pointerup', 'keyup']) svg.addEventListener(e, () => this.check());
    this.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-view]'); if (!b) return; this.goal = Number(b.dataset.view); this.done.delete(this.goal); this.snap = false; this.draw(); });
    this.draw();
  }
  get off() { const [y, p] = VIEWS[this.goal]!; return Math.hypot(wrap(this.view.yaw - y) * Math.cos((p * Math.PI) / 180 * 0.999) || 0, this.view.pitch - p) + (p === 90 ? Math.abs(wrap(this.view.yaw)) * 0.7 : 0); }
  check() { if (this.off > CLOSE) return; this.done.add(this.goal); this.snap = true; const [y, p] = VIEWS[this.goal]!; this.view.yaw = y + wrap(this.view.yaw - y); if (still.matches) Object.assign(this.view, { yaw: y, pitch: p }); this.draw(); this.wake(); }
  tick(dt: number) { if (!this.snap) return false; const [y, p] = VIEWS[this.goal]!, k = 1 - Math.exp(-dt * 12); this.view.yaw += (y - this.view.yaw) * k; this.view.pitch += (p - this.view.pitch) * k; const more = Math.abs(y - this.view.yaw) + Math.abs(p - this.view.pitch) > 0.05; if (!more) Object.assign(this.view, { yaw: y, pitch: p }); this.draw(); return more; }
  draw() {
    const [y, p] = VIEWS[this.goal]!, names = this.t.names as unknown as string[];
    this.$('scene').innerHTML = `${draw(PART, y, p, '#7d5424')}<g>${draw(PART, this.view.yaw, this.view.pitch)}</g>`;
    this.$('cube').innerHTML = cube(this.view.yaw, this.view.pitch);
    this.querySelectorAll('[data-view]').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === this.goal)); b.toggleAttribute('data-done', this.done.has(i)); });
    if (this.done.has(this.goal)) this.status(this.done.size === 4 ? this.t.all! : (this.t.found as unknown as string[])[this.goal]!, 'good'); else this.status(this.say(this.off < 25 ? 'warm' : 'find', { view: names[this.goal]!.toLowerCase() }));
  }
}
customElements.define('view-match', ViewMatch);

const HOLES = [[-40, -20], [40, -20], [40, 20], [-40, 20]] as const, POCKETS = [plate(24, 34, 4, -18, 0), plate(24, 34, 4, 18, 0)];
const flat = lying(45, 35);
class UndoHistory extends Toy {
  steps = [0, 1, 2, 3]; now = 3;
  setup() {
    this.$('ruin').addEventListener('click', () => { if (this.steps[this.now] === 4) return; this.steps = [...this.steps.slice(0, this.now + 1), 4]; this.now = this.steps.length - 1; this.draw(); });
    this.$<HTMLElement>('list').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('button'); if (b) { this.now = Number(b.dataset.i); this.draw(); } }); this.draw();
  }
  draw() {
    const s = this.steps[this.now]!, names = this.t.steps as unknown as string[], holes = [...(s >= 1 ? HOLES.map(([x, y]) => ring(3, x, y)) : []), ...(s >= 2 ? POCKETS : [])], list = this.$<HTMLElement>('list');
    this.$('scene').innerHTML = s === 4 ? `<g opacity=".9">${flat.draw([{ outline: [[-52, -30], [-20, -30], [-26, -6], [-12, 8], [-22, 30], [-52, 30]], holes: [ring(3, -40, -20), ring(3, -40, 20)], z0: -3, z1: 3, color: '#ff7b8e' }])}</g>` : flat.draw([{ outline: plate(104, 60, s >= 3 ? 9 : 0), holes, z0: -3, z1: 3, color: '#93b4cc' }]);
    list.replaceChildren(...this.steps.map((k, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.i = String(i); b.textContent = names[k]!; b.setAttribute('aria-current', String(i === this.now)); li.toggleAttribute('data-later', i > this.now); li.append(b); return li; }).reverse());
    this.status(this.t[s === 4 ? 'ruined' : this.steps.includes(4) ? 'saved' : 'ready']!, s === 4 ? 'bad' : this.steps.includes(4) ? 'good' : 'plain');
  }
}
customElements.define('undo-history', UndoHistory);

/** The Onshape window, with a name and a sentence for each area. */
class WindowMap extends Toy {
  setup() {
    this.$('scene').innerHTML = lying(45, 35).draw([{ outline: plate(78, 46), z0: 0, z1: 7, color: '#93b4cc' }]);
    this.addEventListener('click', (e) => { const el = e.target as Element, k = el.closest<HTMLElement>('[data-find]')?.dataset.find ?? el.closest<HTMLElement>('[data-zone]')?.dataset.zone; if (k) this.show(k); }); this.status(this.t.ask!);
  }
  show(k: string) { this.querySelectorAll('[data-zone]').forEach((z) => z.toggleAttribute('data-lit', (z as HTMLElement).dataset.zone === k)); this.querySelectorAll<HTMLElement>('[data-find]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.find === k))); this.status(this.t[`z_${k}`]!); }
}
customElements.define('window-map', WindowMap);
