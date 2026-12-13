import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanupJobState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/lifecycle.js';
import { JobQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js';
test('cleanup removes pending, decrements count, stamps last end', () => {
  JobQueue.addPending('tree:lc1');
  JobQueue.incrementPlayerJobCount('lc-player');
  const before = Date.now();
  cleanupJobState({ treeKey: 'tree:lc1', playerId: 'lc-player' });
  assert.equal(JobQueue.isPending('tree:lc1'), false);
  assert.equal(JobQueue.getPlayerJobCount('lc-player'), 0);
  assert.ok(JobQueue.getPlayerLastJobEnd('lc-player') >= before);
});
