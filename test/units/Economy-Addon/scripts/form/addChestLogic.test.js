import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeContainer, makeDimension, makeItem, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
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

import { getByKey } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { getAddChestFormData, startAddChest } from '../../../../../behavior_packs/Economy-Addon/scripts/form/addChestLogic.js';
test('getAddChestFormData shape; startAddChest guards view/duplicate/sellable and registers shop', async () => {
  setup({ mock: { method: () => {} } });
  assert.equal(getAddChestFormData(null).status, 'error');
  const d = getAddChestFormData({ typeId: 'minecraft:iron_ingot', amount: 64 });
  assert.equal(d.status, 'success');
  assert.equal(d.data.displayName, 'Iron Ingot');
  const dim = makeDimension('minecraft:overworld');
  const { block } = chestAt(dim, 3, 64, 3, [makeItem('minecraft:iron_ingot', { amount: 64 })]);
  const blind = makePlayer({ id: 'ac0', name: 'Blind', blockFromView: { block: undefined } });
  startAddChest(blind);
  assert.match(blind.messages.join(''), /มองไปที่หีบ/);
  const p = makePlayer({ id: 'ac1', name: 'Seller', blockFromView: { block } });
  uiMock.__test.queueResponse({ canceled: false, formValues: [5, 2] });
  startAddChest(p);
  await flush(60);
  const key = 'minecraft:overworld|3|64|3';
  assert.equal(getByKey(key).pricePerSlot, 5);
  assert.equal(getByKey(key).slotsPerDiamond, 2);
  const p2 = makePlayer({ id: 'ac2', name: 'Seller2', blockFromView: { block } });
  startAddChest(p2);
  assert.match(p2.messages.join(''), /ลงทะเบียน/);
  const emptyDim = makeDimension('minecraft:overworld');
  const { block: emptyChest } = chestAt(emptyDim, 9, 64, 9, []);
  const p3 = makePlayer({ id: 'ac3', name: 'Seller3', blockFromView: { block: emptyChest } });
  startAddChest(p3);
  assert.match(p3.messages.join(''), /ไม่พบสินค้า/);
});
test('startAddChest cancel at form registers nothing', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  const { block } = chestAt(dim, 13, 64, 13, [makeItem('minecraft:iron_ingot', { amount: 64 })]);
  const p = makePlayer({ id: 'ac4', name: 'Canceler', blockFromView: { block } });
  uiMock.__test.queueResponse({ canceled: true });
  startAddChest(p);
  await flush(60);
  assert.equal(getByKey('minecraft:overworld|13|64|13'), null);
  assert.doesNotMatch(p.messages.join(''), /ลงทะเบียนร้านค้าสำเร็จ/);
});
