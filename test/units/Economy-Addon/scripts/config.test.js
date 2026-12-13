import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../mock/minecraft-server.js';

import { CONFIG } from '../../../../behavior_packs/Economy-Addon/scripts/config.js';
test('CONFIG is frozen with exact shop limits', () => {
  assert.ok(Object.isFrozen(CONFIG));
  assert.equal(CONFIG.MAX_CHEST_PER_PLAYER, 10);
  assert.equal(CONFIG.SNAPSHOT_TIMEOUT_TICKS, 600);
  assert.equal(CONFIG.DIAMOND_ID, 'minecraft:diamond');
  assert.equal(CONFIG.CHEST_ID, 'minecraft:chest');
  assert.equal(CONFIG.ITEMS_PER_SLOT, 64);
  assert.equal(CONFIG.MAX_DIAMOND_PAYMENT, 64);
  assert.equal(CONFIG.SLIDER_SLOTS_MAX, 9);
  assert.equal(CONFIG.ADMIN_PAGE_SIZE, 100);
  assert.throws(() => { CONFIG.MAX_CHEST_PER_PLAYER = 999; }, TypeError);
});
