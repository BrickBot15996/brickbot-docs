import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean, cycles, practised, rebuilt, trip, weeks } from './better.ts';
test('make it better: the sums', () => {
  assert.equal(cycles([4, 5, 4, 3]).n, 7); assert.equal(cycles([3, 3, 3, 3]).n, 10); assert.ok(Math.abs(cycles([4, 5, 4, 3]).more - 1) < 1e-9);
  assert.equal(clean(10, 95), 60); assert.equal(clean(5, 100), 100);
  assert.ok(trip(18, 3).s > trip(10, 3).s + 0.15); assert.ok(trip(10, 3).s < 3);
  assert.ok(rebuilt(30) > practised(30) && rebuilt(40) < practised(40));
  assert.ok(weeks(5).score > weeks(0).score && weeks(21).score < weeks(0).score / 2 + 0.05);
});
