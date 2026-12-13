import test from 'node:test';
import assert from 'node:assert/strict';
import * as cfg from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/config.js';
test('exact constants', () => {
  assert.equal(cfg.FLASHLIGHT_ITEM, 'gao:flashlight');
  assert.equal(cfg.LIGHT_BLOCK, 'minecraft:light_block');
  assert.equal(cfg.LIGHT_LEVEL, 15);
  assert.equal(cfg.BLOCK_AIR, 'minecraft:air');
  assert.equal(cfg.TICK_RECONCILE, 80);
  assert.equal(cfg.TICK_TARGET_LATENCY, 5);
  assert.equal(cfg.BATCH_MIN_SIZE, 1);
  assert.equal(cfg.BATCH_MAX_SIZE, 12);
  assert.equal(cfg.THRESHOLD_MOVE, 0.5);
  assert.equal(cfg.WORLD_Y_MIN, -64);
  assert.equal(cfg.WORLD_Y_MAX, 320);
});
