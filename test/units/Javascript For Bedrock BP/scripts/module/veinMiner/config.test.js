import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/config.js';
test('exact CFG', () => {
  assert.deepEqual({ ...CFG }, { maxBlocksPerVein: 128, blocksPerTickBase: 12, maxGlobalJobs: 16, maxJobsPerPlayer: 1, jobTimeoutTicks: 400, playerCooldownMs: 300, scanBudgetMs: 1, tickBudgetMs: 3, maxJobsPerTick: 4 });
});
