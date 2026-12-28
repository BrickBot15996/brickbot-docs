import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aim, bearing, wrap } from './turret.ts';

test('the turret looks at the target, and waits at the nearer end when the intake is in the way', () => {
  assert.equal(aim(90, 270).angle, 0); // the target is right behind the robot
  assert.equal(aim(90, 0).angle, -90); assert.equal(aim(90, 180).angle, 90);
  assert.deepEqual([aim(90, 80), aim(90, 100)].map((a) => [a.angle, a.free]), [[-135, false], [135, false]]);
  assert.equal(wrap(540), 180); assert.equal(Math.round(bearing(0, 0, 0, 5)), 90);
});
