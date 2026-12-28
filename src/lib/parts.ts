/** Real parts, rendered from CAD by tools/parts, drawn on a canvas that lies under a toy's SVG and shares its viewBox. */
import info from '../assets/parts/parts.json';
export type PartName = keyof typeof info;
const files = import.meta.glob<string>('../assets/parts/*.webp', { eager: true, query: '?url', import: 'default' });
interface Part { mm: number; high: number; teeth?: number; tooth?: number }
export const part = (name: PartName): Part => info[name];

const cache = new Map<string, Promise<HTMLImageElement>>();
function load(name: PartName) {
  if (!cache.has(name)) { const img = new Image(); img.src = files[`../assets/parts/${name}.webp`]; cache.set(name, img.decode().then(() => img)); }
  return cache.get(name)!;
}

/** The light on a turned metal face. It stays put while the part turns under it, as on a real gear. */
function shine(size: number) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d')!, m = size / 2;
  if (g.createConicGradient) {
    const cone = g.createConicGradient(-0.95, m, m);
    for (const [at, light] of [[0, 0.62], [0.07, 0.12], [0.2, -0.34], [0.36, -0.05], [0.44, 0.1], [0.5, 0.42], [0.56, 0.1], [0.66, -0.12], [0.8, -0.38], [0.93, 0.12], [1, 0.62]]) cone.addColorStop(at, light > 0 ? `rgb(255 255 255 / ${light})` : `rgb(0 0 0 / ${-light})`);
    g.fillStyle = cone; g.fillRect(0, 0, size, size);
  }
  const fall = g.createLinearGradient(0, 0, size, size);
  fall.addColorStop(0, 'rgb(255 255 255 / 0.12)'); fall.addColorStop(0.5, 'rgb(0 0 0 / 0)'); fall.addColorStop(1, 'rgb(0 0 0 / 0.36)');
  g.fillStyle = fall; g.fillRect(0, 0, size, size);
  return c;
}

export class Stage {
  private g: CanvasRenderingContext2D;
  private scratch = document.createElement('canvas');
  private shines = new Map<number, HTMLCanvasElement>();
  private images = new Map<PartName, HTMLImageElement>();
  private box = [0, 0, 1, 1];
  private k = 1;
  constructor(private canvas: HTMLCanvasElement, private paint: () => void) {
    this.g = canvas.getContext('2d')!;
    new ResizeObserver(() => { this.fit(); this.paint(); }).observe(canvas);
  }
  /** Fetch the images; paints again as soon as they are all there. */
  async load(names: PartName[]) {
    await Promise.all(names.map(async (n) => this.images.set(n, await load(n))));
    this.paint(); this.canvas.dataset.ready = '';
  }
  view(x: number, y: number, w: number, h: number) { this.box = [x, y, w, h]; this.fit(); }
  private fit() {
    const dpr = Math.min(2, devicePixelRatio), w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr), [, , bw, bh] = this.box;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.k = Math.min(w / bw, h / bh);
  }
  /** Start a new frame. Drawing on the returned context uses the viewBox's units. */
  clear() {
    const { g, canvas, k } = this, [x, y, w, h] = this.box;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, (canvas.width - w * k) / 2 - x * k, (canvas.height - h * k) / 2 - y * k);
    return g;
  }
  /** Draw a part centred on (x, y); `scale` is viewBox units per mm. */
  put(name: PartName, x: number, y: number, scale = 1) {
    const img = this.images.get(name), { mm, high } = part(name);
    if (img) this.g.drawImage(img, x - (mm * scale) / 2, y - (high * scale) / 2, mm * scale, high * scale);
  }
  /** Draw a turning part. `a` is where one of its teeth points, so gears can be meshed with meshAngle(). */
  turn(name: PartName, x: number, y: number, a: number, scale = 1) {
    const img = this.images.get(name), { mm, tooth = 0 } = part(name), size = Math.ceil(mm * scale * this.k);
    if (!img || size < 1) return;
    const s = this.scratch, c = s.getContext('2d')!;
    if (Math.min(s.width, s.height) < size) s.width = s.height = size;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, s.width, s.height);
    c.translate(size / 2, size / 2); c.rotate(a - tooth); c.drawImage(img, -size / 2, -size / 2, size, size);
    if (!this.shines.has(size)) { if (this.shines.size > 12) this.shines.clear(); this.shines.set(size, shine(size)); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.drawImage(this.shines.get(size)!, 0, 0);
    // a soft shadow on whatever is behind
    const r = (mm * scale) / 2, dark = this.g.createRadialGradient(x + r * 0.05, y + r * 0.09, r * 0.8, x + r * 0.05, y + r * 0.09, r * 1.08);
    dark.addColorStop(0, 'rgb(0 0 0 / 0.45)'); dark.addColorStop(1, 'rgb(0 0 0 / 0)');
    this.g.fillStyle = dark; this.g.beginPath(); this.g.arc(x + r * 0.05, y + r * 0.09, r * 1.08, 0, Math.PI * 2); this.g.fill();
    this.g.drawImage(s, 0, 0, size, size, x - r, y - r, mm * scale, mm * scale);
  }
}
