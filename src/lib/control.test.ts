import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRICTION, TOP, WEIGHT, fly, plan, respond } from './control.ts';

const only = (p: number, d = 0, f = 0, s = 0) => ({ p, d, f, s });
test('more P is quicker, then goes too far, then shakes', () => { assert.deepEqual([0.004, 0.012, 0.06, 0.4].map((p) => respond(only(p)).kind), ['slow', 'good', 'bounce', 'shake']); });
test('D takes the bounce away, and too much of it shakes', () => { assert.equal(respond(only(0.06, 0.012)).kind, 'good'); assert.equal(respond(only(0.06, 0.1)).kind, 'shake'); });
test('without F the slide hangs too low by weight / P, and S closes the last gap', () => {
  const low = respond(only(0.015, 0.004), true); assert.equal(low.kind, 'short'); assert(low.end > (WEIGHT - FRICTION) / 0.015 - 1 && low.end < (WEIGHT + FRICTION) / 0.015 + 1, String(low.end));
  const f = respond(only(0.015, 0.004, WEIGHT), true), s = respond(only(0.015, 0.004, WEIGHT, FRICTION), true); assert(Math.abs(s.end) < Math.abs(f.end), `${s.end} ${f.end}`); assert(Math.abs(s.end) < 1);
});
test('the flywheel only comes back in time with P, or with full power', () => { assert(fly(1 / TOP, 0).good < 4); assert.equal(fly(1 / TOP, 0.005).good, 4); assert(fly(1 / TOP, 0.0008).good < 4); assert.equal(fly(1 / TOP, 0.0008, 40).good, 4); });
test('a planned move arrives exactly, and never breaks its limits', () => { for (const [v, a] of [[60, 200], [500, 100]] as const) { const m = plan(100, v, a); assert(Math.abs(m.at(m.end - 1e-9)[0] - 100) < 1e-3); for (let t = 0; t < m.end; t += 0.01) assert(m.at(t)[1] <= v + 1e-6); } });
