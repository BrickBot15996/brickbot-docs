/** A slide with our PDFS controller, a flywheel with a speed controller, and a planned movement. Lengths in cm, power from -1 to 1. */
export interface Gains { p: number; d: number; f: number; s: number }
const PUSH = 600, DRAG = 4.6, LOOP = 0.02, FINE = 0.002, NEAR = 5;
/** The power that holds the slide against gravity, and the power that friction eats. */
export const WEIGHT = 0.15, FRICTION = 0.04;
const clip = (n: number, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, n));

export class Slide {
  x = 0; v = 0; u = 0; private next = 0; private wait = 0; heavy: boolean; top: number;
  constructor(x = 0, heavy = true, top = 100) { this.x = x; this.heavy = heavy; this.top = top; }
  /** The controller looks once per loop, and its answer reaches the motor one loop later. */
  step(dt: number, target: number, g: Gains) {
    for (let t = 0; t < dt - 1e-9; t += FINE) {
      if ((this.wait -= FINE) <= 0) { this.wait += LOOP; const e = target - this.x; this.u = this.next; this.next = clip(g.p * e - g.d * this.v + (Math.abs(e) < NEAR && Math.abs(e) > 0.3 ? Math.sign(e) * g.s : 0) + g.f); }
      const push = this.u - (this.heavy ? WEIGHT : 0), rub = this.heavy ? FRICTION : 0;
      if (Math.abs(this.v) < 0.5 && Math.abs(push) <= rub) this.v = 0; else this.v += (PUSH * (push - Math.sign(this.v || push) * rub) - DRAG * this.v) * FINE;
      this.x += this.v * FINE; if (this.x < 0 || this.x > this.top) { this.x = clip(this.x, 0, this.top); this.v = 0; }
    }
  }
}
export type Kind = 'slow' | 'good' | 'bounce' | 'shake' | 'short';
/** What a jump from 20 to 60 cm looks like with these numbers. */
export function respond(g: Gains, heavy = false): { kind: Kind; over: number; time: number; end: number } {
  const s = new Slide(20, heavy); let most = 20, time = 0, way = 0, turns = 0;
  for (let t = 0; t < 6; t += 0.01) { s.step(0.01, 60, g); most = Math.max(most, s.x); if (Math.abs(s.x - 60) > 1.5) time = t; if (t > 4 && Math.abs(s.v) > 3 && Math.sign(s.v) !== way) { way = Math.sign(s.v); turns++; } }
  const over = most - 60, end = 60 - s.x; return { over, time, end, kind: turns > 3 ? 'shake' : Math.abs(end) > 1.5 ? (heavy ? 'short' : 'slow') : over > 2 ? 'bounce' : time > 1.6 ? 'slow' : 'good' };
}

export const TOP = 2800, WANT = 1550, OK = 50; // ticks per second: the motor's limit, the target, and how close is close enough
const SPIN = 0.9, LOSS = 0.08;
/** Four shots, 0.3 s apart, starting half a second in. `full` is how far below the target the motor gets full power. */
export function fly(f: number, p: number, full = Infinity) {
  let v = 0, u = 0, next = 0, wait = 0, n = 0; const speed: [number, number][] = [], before: number[] = [];
  for (let i = -3000; i <= 1100; i++) { // 2 ms steps; it spins up for six seconds before the drawing starts
    const t = i * FINE; if ((wait -= FINE) <= 1e-9) { wait += LOOP; u = next; next = WANT - v > full ? 1 : clip(f * WANT + p * (WANT - v), 0, 1); }
    if (n < 4 && t >= 0.5 + n * 0.3) { before.push(v); v *= 1 - LOSS; n++; }
    v += ((u * TOP - v) / SPIN) * FINE; if (i >= 0 && i % 5 === 0) speed.push([t, v]);
  }
  return { speed, before, good: before.filter((b) => Math.abs(b - WANT) <= OK).length };
}

/** Speed up, cruise, slow down: position, speed and push at time t, for a way of `far`. */
export function plan(far: number, top: number, push: number) {
  const v = Math.min(top, Math.sqrt(far * push)), up = v / push, cruise = far / v - up, end = 2 * up + cruise;
  return { end, at: (t: number): [x: number, v: number, a: number] => t <= 0 ? [0, 0, 0] : t < up ? [(push * t * t) / 2, push * t, push] : t < up + cruise ? [(v * up) / 2 + v * (t - up), v, 0] : t < end ? [far - (push * (end - t) ** 2) / 2, push * (end - t), -push] : [far, 0, 0] };
}
