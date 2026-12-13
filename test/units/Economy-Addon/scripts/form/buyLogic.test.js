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

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { getBuyFormData, startBuy } from '../../../../../behavior_packs/Economy-Addon/scripts/form/buyLogic.js';
test('getBuyFormData computes stacks/prices; errors on empty chest or missing shop', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 10, 64, 10, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 10 })]);
  addChest('k1', { name: { player: 'Owner' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 10, y: 64, z: 10 } });
  const r = getBuyFormData('k1');
  assert.equal(r.status, 'success');
  assert.equal(r.data.available, 128); // partial stack of 10 not counted
  assert.equal(r.data.stacksAvail, 2);
  assert.equal(r.data.maxStacks, 2);
  assert.equal(r.data.defaultTotal, 4);
  assert.equal(getBuyFormData('missing').status, 'error');
  const buyer = makePlayer({ id: 'fb1', name: 'BuyerF', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  uiMock.__test.queueResponse({ canceled: false, formValues: [1] });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  startBuy(buyer, 'k1');
  await flush(80);
  assert.match(buyer.messages.join(''), /สำเร็จ/);
});
test('startBuy cancel at buy slider spends nothing and shows no success', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  const { inv } = chestAt(dim, 20, 64, 20, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k2', { name: { player: 'Owner2' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 20, y: 64, z: 20 } });
  const buyer = makePlayer({ id: 'fb2', name: 'CancelBuyer', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  uiMock.__test.queueResponse({ canceled: true });
  startBuy(buyer, 'k2');
  await flush(80);
  assert.doesNotMatch(buyer.messages.join(''), /สำเร็จ/);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = buyer._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 10);
  assert.equal(inv.getItem(0).amount, 64);
});
test('startBuy cancel at first confirm step spends nothing', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 30, 64, 30, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k3', { name: { player: 'Owner3' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 30, y: 64, z: 30 } });
  const buyer = makePlayer({ id: 'fb3', name: 'Cancel2', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  uiMock.__test.queueResponse({ canceled: false, formValues: [1] });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // cancel button
  startBuy(buyer, 'k3');
  await flush(80);
  assert.match(buyer.messages.join(''), /ยกเลิก/);
  assert.doesNotMatch(buyer.messages.join(''), /สำเร็จ/);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = buyer._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 10);
});
test('startBuy cancel at second confirm step spends nothing', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 40, 64, 40, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k4', { name: { player: 'Owner4' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 40, y: 64, z: 40 } });
  const buyer = makePlayer({ id: 'fb4', name: 'Cancel3', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  uiMock.__test.queueResponse({ canceled: false, formValues: [1] });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // confirm step 1
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // cancel step 2
  startBuy(buyer, 'k4');
  await flush(80);
  assert.doesNotMatch(buyer.messages.join(''), /สำเร็จ/);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = buyer._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 10);
});
test('startBuy with too few diamonds shows เพชรไม่พอ and spends nothing', async () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 50, 64, 50, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k5', { name: { player: 'Owner5' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 5, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 50, y: 64, z: 50 } });
  const buyer = makePlayer({ id: 'fb5', name: 'PoorBuyer', inventory: [makeItem('minecraft:diamond', { amount: 1 })] });
  uiMock.__test.queueResponse({ canceled: false, formValues: [2] }); // 2 stacks * 5 = 10 diamonds
  startBuy(buyer, 'k5');
  await flush(80);
  assert.match(buyer.messages.join(''), /เพชรไม่พอ/);
  assert.doesNotMatch(buyer.messages.join(''), /สำเร็จ/);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = buyer._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 1);
});
