import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeContainer, makeDimension, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }
function chestAt(dim, x, y, z, items) {
  // Use the world dimension instance: Economy cache.getDimension() goes
  // through world.getDimension(), so blocks must live in that same object.
  const realDim = world.getDimension(dim.id);
  const block = realDim.setBlock({ x, y, z }, 'minecraft:chest');
  const inv = makeContainer(27);
  (items ?? []).forEach((it, i) => { if (it) inv.setItem(i, it); });
  block._container = inv;
  const orig = block.getComponent;
  block.getComponent = (typeId) => {
    if (typeId === 'inventory' || typeId === 'minecraft:inventory') return { container: inv };
    return orig?.(typeId);
  };
  return { block, inv, dim: realDim };
}

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { isOwner, isProtectedShopChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/protection.js';
test('isProtectedShopChest only for registered chest blocks; isOwner compares player name', () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  const { block } = chestAt(dim, 5, 64, 5, []);
  assert.equal(isProtectedShopChest(block), null);
  addChest('k1', { name: { player: 'Owner' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 1, loc: { dim: 'minecraft:overworld', x: 5, y: 64, z: 5 } });
  const found = isProtectedShopChest(block);
  assert.equal(found.key, 'k1');
  assert.equal(isOwner('Owner', found.record), true);
  assert.equal(isOwner('Stranger', found.record), false);
  const stone = dim.setBlock({ x: 6, y: 64, z: 5 }, 'minecraft:stone');
  assert.equal(isProtectedShopChest(stone), null);
});
