import test from 'node:test';
import assert from 'node:assert/strict';
import * as cfg from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/config.js';
test('exact constants and helpers', () => {
  assert.equal(cfg.diamondId, 'minecraft:diamond');
  assert.equal(cfg.maxPlayerJobs, 5);
  assert.equal(cfg.maxJobItems, 5);
  assert.equal(cfg.maxItemAmount, 420);
  assert.equal(cfg.maxDiamondReward, 64);
  assert.equal(cfg.jobDurationTicks, 20 * 60 * 20);
  assert.equal(cfg.stripPrefix('minecraft:stone'), 'stone');
  assert.equal(cfg.stripPrefix('addon:thing'), 'addon:thing'.replace('minecraft:',''));
  assert.equal(cfg.getIconForItem('minecraft:apple'), 'textures/items/apple');
  assert.equal(cfg.getIconForItem('addon:gem'), 'textures/items/gem');
  assert.equal(cfg.storageKeys.JOBS, 'jobs_data_jobs');
});
