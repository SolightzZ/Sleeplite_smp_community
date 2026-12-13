import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../../mock/minecraft-server.js';

import { JobQueue } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/jobQueue.js';
test('JobQueue FIFO, pending set, per-player counts and cleanup', () => {
  while (JobQueue.pop()) {}
  JobQueue.push('a'); JobQueue.push('b');
  assert.equal(JobQueue.length, 2);
  assert.equal(JobQueue.peek(), 'a');
  assert.equal(JobQueue.pop(), 'a');
  assert.equal(JobQueue.pop(), 'b');
  assert.equal(JobQueue.pop(), null);
  JobQueue.addPending('k');
  assert.ok(JobQueue.isPending('k'));
  JobQueue.removePending('k');
  assert.equal(JobQueue.isPending('k'), false);
  JobQueue.incrementPlayerJobCount('p1');
  JobQueue.incrementPlayerJobCount('p1');
  assert.equal(JobQueue.getPlayerJobCount('p1'), 2);
  JobQueue.decrementPlayerJobCount('p1');
  assert.equal(JobQueue.getPlayerJobCount('p1'), 1);
  JobQueue.decrementPlayerJobCount('p1');
  assert.equal(JobQueue.getPlayerJobCount('p1'), 0);
  JobQueue.setPlayerLastJobEnd('p1', 123);
  assert.equal(JobQueue.getPlayerLastJobEnd('p1'), 123);
  JobQueue.cleanupPlayerState('p1');
  assert.equal(JobQueue.getPlayerLastJobEnd('p1'), 0);
});
