import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, type Job } from './sequence.ts';

test('a list of commands gives the shot you would expect', () => {
  for (const [list, want] of [['open wait feed close', 'good'], ['open feed close', 'slow'], ['open wait feed', 'left'], ['feed open', 'jam'], ['open close wait feed', 'jam'], ['wait open feed close', 'slow'], ['open wait close', 'nofeed']] as const) assert.equal(judge(list.split(' ') as Job[], false), want, list);
  assert.equal(judge(['open', 'wait', 'feed', 'close'], true), 'together'); assert.equal(judge(['feed', 'close'], true), 'jam');
});
