import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/config.js';
test('exact CFG values', () => {
  assert.deepEqual({ ...CFG }, { maxBlocksPerTree: 32, blocksPerTickBase: 8, maxGlobalJobs: 16, maxJobsPerPlayer: 1, jobTimeoutTicks: 200, playerCooldownMs: 500, tickBudgetMs: 2 });
});
