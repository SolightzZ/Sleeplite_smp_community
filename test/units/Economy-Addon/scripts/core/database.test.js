import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest, countByPlayer, getAll, getByKey, getByLocation, getByPlayer, getDbSizeInfo, makeLocKey, removeChest, updateChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
test('add/get/remove/update chest + owner and location indexes stay in sync', () => {
  setup({ mock: { method: () => {} } });
  const rec = { name: { player: 'Owner', playId: 'o1' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 2 }, createdAt: 1 };
  addChest('k1', rec);
  assert.equal(getByKey('k1').pricePerSlot, 2);
  assert.deepEqual(getByLocation(makeLocKey('minecraft:overworld', 1, 64, 2)).key, 'k1');
  assert.equal(countByPlayer('Owner'), 1);
  assert.equal(getByPlayer('Owner').length, 1);
  assert.ok(world.getDynamicProperty('economy:shop:k1'));
  assert.equal(updateChest('k1', { pricePerSlot: 5 }), true);
  assert.equal(getByKey('k1').pricePerSlot, 5);
  assert.equal(updateChest('k1', { name: { player: 'NewOwner' } }), true);
  assert.equal(countByPlayer('Owner'), 0);
  assert.equal(countByPlayer('NewOwner'), 1);
  assert.equal(updateChest('ghost', { pricePerSlot: 1 }), false);
  assert.equal(getDbSizeInfo().shopsCount, 1);
  assert.ok(getDbSizeInfo().bytes > 0);
  assert.equal(removeChest('k1'), true);
  assert.equal(removeChest('k1'), false);
  assert.equal(getByKey('k1'), null);
  assert.equal(getByLocation(makeLocKey('minecraft:overworld', 1, 64, 2)), null);
  assert.equal(Object.keys(getAll()).length, 0);
});
