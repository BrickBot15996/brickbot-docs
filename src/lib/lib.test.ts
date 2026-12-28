import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAU, loop, meshAngle, pitchRadius, wheelAngles } from './geom.ts';
import { lift } from './motor.ts';
import { beltLength, shaftDistance } from './belt.ts';
import { LAST, PATHS, pose } from './match.ts';

const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≈ ${b}`);
const phase = (x: number) => ((x % 1) + 1) % 1;

test('meshed gears: a tooth always faces a gap, and they turn opposite ways', () => {
  for (const at of [0, 0.7, -1.2]) for (const a of [0, 0.3, 2]) {
    const b = meshAngle(a, 24, 36, at);
    near(phase(((at - a) * 24) / TAU + ((at + Math.PI - b) * 36) / TAU), 0.5, 1e-6);
  }
  assert.ok(meshAngle(0.1, 24, 36, 0) < meshAngle(0, 24, 36, 0));
});

test('loop: closed, continuous, right length', () => {
  const l = loop(0, 0, 40, 200, 30, 25, 0);
  let sum = 0, prev = l.at(0);
  for (let i = 1; i <= 4000; i++) { const p = l.at((i / 4000) * l.length * 0.999999); const step = Math.hypot(p.x - prev.x, p.y - prev.y); assert.ok(step < 0.3); sum += step; prev = p; }
  near(sum, l.length, 0.1);
});

test('loop: belt teeth sit in the grooves of both wheels', () => {
  const z1 = 24, z2 = 16, pitch = 12, r1 = pitchRadius(z1, pitch), r2 = pitchRadius(z2, pitch);
  // pick a distance that gives a whole number of teeth
  let d = 200; const count = Math.round(loop(0, 0, r1, d, 0, r2).length / pitch);
  for (let i = 0; i < 40; i++) d += (count * pitch - loop(0, 0, r1, d, 0, r2).length) / 2;
  const l = loop(0, 0, r1, d, 0, r2), [a, b] = wheelAngles(l, count, z1, z2, 0.4);
  const check = (x: number, z: number, turn: number, s: number) => { const p = l.at(s); near(phase(((Math.atan2(p.y, p.x - x) - turn) * z) / TAU + 0.5), 0.5, 1e-3); };
  check(0, z1, a, 1.4 * pitch);
  check(d, z2, b, (Math.ceil(l.s2 / pitch) + 0.4) * pitch);
});

test('lift: light loads want speed, heavy loads want ratio', () => {
  const best = (kg: number) => [20 / 48, 1, 90 / 48, 48 / 20, 90 / 20].toSorted((a, b) => lift(kg, a).seconds - lift(kg, b).seconds)[0];
  assert.equal(best(3), 20 / 48); assert.equal(best(9), 90 / 48); assert.equal(best(15), 48 / 20);
  assert.ok(lift(15, 1).stalled);
});

test('robots in the example match stay on the field and off each other', () => {
  for (let at = 0; at <= LAST; at += 0.25) {
    const all = PATHS.map((_, i) => pose(i, at));
    all.forEach((p, i) => { assert.ok(p.x >= 8.5 && p.x <= 135.5 && p.y >= 8.5 && p.y <= 135.5, `robot ${i} leaves the field at ${at}`); all.slice(i + 1).forEach((q, k) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 18, `robots ${i} and ${i + 1 + k} touch at ${at}`)); assert.ok(!(p.x > 38.5 && p.x < 105.5 && p.y > 41.5 && p.y < 102.5), `robot ${i} is under the hive at ${at}`); });
  }
});
test('belt lengths', () => {
  assert.ok(Math.abs(beltLength(20, 20, 5, 100) - 300) < 1e-9); // two straight runs and one pulley round
  for (const n of [60, 75, 91]) assert.ok(Math.abs(beltLength(20, 40, 5, shaftDistance(20, 40, 5, n)!) - n * 5) < 1e-6);
  assert.equal(shaftDistance(20, 40, 5, 20), undefined);
});
