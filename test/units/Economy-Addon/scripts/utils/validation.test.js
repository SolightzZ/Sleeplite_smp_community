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

import { validateChestBlock } from '../../../../../behavior_packs/Economy-Addon/scripts/utils/validation.js';
import { requireShopRecord } from '../../../../../behavior_packs/Economy-Addon/scripts/utils/validation.js';
import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
test('validateChestBlock: missing / wrong block / no inventory / ok; requireShopRecord', () => {
  setup({ mock: { method: () => {} } });
  assert.equal(validateChestBlock(null).status, 'error');
  const dim = makeDimension('minecraft:overworld');
  const stone = dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
  assert.match(validateChestBlock(stone).msg, /ไม่ใช่หีบ/);
  const { block } = chestAt(dim, 1, 64, 1, []);
  assert.equal(validateChestBlock(block).status, 'success');
  assert.equal(requireShopRecord('nope').status, 'error');
  addChest('k1', { name: { player: 'Owner' }, itemId: 'minecraft:apple', pricePerSlot: 1, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  assert.equal(requireShopRecord('k1').status, 'success');
});
