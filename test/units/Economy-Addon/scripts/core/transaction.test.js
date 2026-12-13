import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeContainer, makeDimension, makeItem, makePlayer, world } from '../../../mock/minecraft-server.js';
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
import { cancelSnapshot, commitSnapshot, createTransaction, executeTransaction, prepareSnapshot } from '../../../../../behavior_packs/Economy-Addon/scripts/core/transaction.js';
import { hasActiveSnapshot } from '../../../../../behavior_packs/Economy-Addon/scripts/core/state.js';
function seedShop(_t) {
  const dim = makeDimension('minecraft:overworld');
  const { inv: chestInv } = chestAt(dim, 10, 64, 10, [makeItem('minecraft:iron_ingot', { amount: 64 }), makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k1', { name: { player: 'Owner', playId: 'o1' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 10, y: 64, z: 10 } });
  return { dim, chestInv };
}
test('createTransaction validates own shop, stock, cost cap, diamonds and space', () => {
  setup({ mock: { method: () => {} } });
  seedShop();
  const buyer = makePlayer({ id: 'b1', name: 'Buyer', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  const ok = createTransaction(buyer, 'k1', 1);
  assert.equal(ok.status, 'success');
  assert.equal(ok.detail.totalItems, 64);
  assert.equal(ok.detail.totalCost, 2);
  assert.equal(createTransaction(makePlayer({ id: 'b2', name: 'Owner', inventory: [makeItem('minecraft:diamond', { amount: 99 })] }), 'k1', 1).status, 'error');
  assert.match(createTransaction(buyer, 'k1', 4).msg, /ไม่เกิน/);
  const poor = makePlayer({ id: 'b3', name: 'Poor', inventory: [] });
  assert.match(createTransaction(poor, 'k1', 1).msg, /เพชรไม่พอ/);
  assert.equal(createTransaction(buyer, 'missing', 1).status, 'error');
});
test('executeTransaction moves diamonds to chest and items to buyer; snapshot blocks double buy', () => {
  setup({ mock: { method: () => {} } });
  seedShop();
  const buyer = makePlayer({ id: 'b1', name: 'Buyer', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  const created = createTransaction(buyer, 'k1', 1);
  assert.equal(prepareSnapshot(buyer, created.detail).status, 'success');
  assert.equal(prepareSnapshot(buyer, created.detail).status, 'error');
  assert.equal(commitSnapshot(buyer).status, 'success');
  assert.equal(hasActiveSnapshot('b1'), false);
  const buyerInv = buyer._inventory;
  const gotIron = Array.from({ length: buyerInv.size }, (_, i) => buyerInv.getItem(i)).filter((s) => s?.typeId === 'minecraft:iron_ingot');
  assert.equal(gotIron.reduce((n, s) => n + s.amount, 0), 64);
  const diamondsLeft = Array.from({ length: buyerInv.size }, (_, i) => buyerInv.getItem(i)).filter((s) => s?.typeId === 'minecraft:diamond').reduce((n, s) => n + s.amount, 0);
  assert.equal(diamondsLeft, 8);
  // Diamonds land in the chest the game actually sees (world dimension).
  const liveBlock = world.getDimension('minecraft:overworld').getBlock({ x: 10, y: 64, z: 10 });
  const liveInv = liveBlock.getComponent('minecraft:inventory')?.container;
  const chestDiamonds = Array.from({ length: liveInv.size }, (_, i) => liveInv.getItem(i)).filter((s) => s?.typeId === 'minecraft:diamond').reduce((n, s) => n + s.amount, 0);
  assert.equal(chestDiamonds, 2);
  assert.match(buyer.messages.join(''), /ซื้อ/);
  const again = createTransaction(buyer, 'k1', 1);
  prepareSnapshot(buyer, again.detail);
  cancelSnapshot(buyer);
  assert.equal(hasActiveSnapshot('b1'), false);
  assert.equal(commitSnapshot(buyer).status, 'error');
  assert.equal(executeTransaction(buyer, { chestKey: 'k1', itemId: 'minecraft:iron_ingot', totalItems: 64, totalCost: 999, owner: 'Owner', loc: { dim: 'minecraft:overworld', x: 10, y: 64, z: 10 } }).status, 'error');
});
test('commitSnapshot: status error does not restore intervening inventory changes', () => {
  setup({ mock: { method: () => {} } });
  const { chestInv } = seedShop();
  const buyer = makePlayer({ id: 'b1', name: 'Buyer', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  const created = createTransaction(buyer, 'k1', 1);
  assert.equal(created.status, 'success');
  assert.equal(prepareSnapshot(buyer, created.detail).status, 'success');
  // Legit changes after the snapshot: buyer picks up gold, someone stocks the chest.
  const buyerInv = buyer._inventory;
  const freeSlot = Array.from({ length: buyerInv.size }, (_, i) => i).find((i) => !buyerInv.getItem(i));
  buyerInv.setItem(freeSlot, makeItem('minecraft:gold_ingot', { amount: 5 }));
  chestInv.setItem(20, makeItem('minecraft:gold_ingot', { amount: 7 }));
  // Make execute fail its pre-checks: diamonds spent elsewhere meanwhile.
  for (let i = 0; i < buyerInv.size; i++) {
    if (buyerInv.getItem(i)?.typeId === 'minecraft:diamond') buyerInv.setItem(i, undefined);
  }
  const res = commitSnapshot(buyer);
  assert.equal(res.status, 'error');
  assert.equal(hasActiveSnapshot('b1'), false);
  const countGold = (inv) => Array.from({ length: inv.size }, (_, i) => inv.getItem(i)).filter((s) => s?.typeId === 'minecraft:gold_ingot').reduce((n, s) => n + s.amount, 0);
  assert.equal(countGold(buyerInv), 5);
  assert.equal(countGold(chestInv), 7);
});
test('commitSnapshot: execute throwing mid-way restores snapshot and clears it', () => {
  setup({ mock: { method: () => {} } });
  const { chestInv } = seedShop();
  const buyer = makePlayer({ id: 'b1', name: 'Buyer', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  const created = createTransaction(buyer, 'k1', 1);
  assert.equal(created.status, 'success');
  assert.equal(prepareSnapshot(buyer, created.detail).status, 'success');
  // Throw when diamonds are added to the chest, i.e. after items already moved.
  chestInv.addItem = () => { throw new Error('boom'); };
  const res = commitSnapshot(buyer);
  assert.equal(res.status, 'error');
  assert.match(res.msg, /ข้อผิดพลาด/);
  assert.equal(hasActiveSnapshot('b1'), false);
  const totalOf = (inv, typeId) => Array.from({ length: inv.size }, (_, i) => inv.getItem(i)).filter((s) => s?.typeId === typeId).reduce((n, s) => n + s.amount, 0);
  assert.equal(totalOf(buyer._inventory, 'minecraft:diamond'), 10);
  assert.equal(totalOf(chestInv, 'minecraft:iron_ingot'), 128);
});
test('createTransaction: space check uses the real stack cap (16), not 64', () => {
  setup({ mock: { method: () => {} } });
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 11, 64, 11, [makeItem('minecraft:ender_pearl', { amount: 64, maxAmount: 16 }), makeItem('minecraft:ender_pearl', { amount: 64, maxAmount: 16 })]);
  addChest('k2', { name: { player: 'Owner', playId: 'o1' }, itemId: 'minecraft:ender_pearl', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 11, y: 64, z: 11 } });
  const inv = [];
  for (let i = 0; i < 35; i++) inv.push(makeItem('minecraft:ender_pearl', { amount: 16, maxAmount: 16 }));
  inv.push(makeItem('minecraft:diamond', { amount: 10 }));
  const buyer = makePlayer({ id: 'b1', name: 'Buyer', inventory: inv });
  const res = createTransaction(buyer, 'k2', 1);
  assert.equal(res.status, 'error');
  assert.match(res.msg, /เนื้อที่/);
});
test('simulation: two buyers race one chest — the loser failing must not resurrect the winner goods', () => {
  setup({ mock: { method: () => {} } });
  const { chestInv } = seedShop();
  const totalOf = (inv, typeId) => Array.from({ length: inv.size }, (_, i) => inv.getItem(i)).filter((s) => s?.typeId === typeId).reduce((n, s) => n + s.amount, 0);
  const buyerA = makePlayer({ id: 'bA', name: 'BuyerA', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  const buyerB = makePlayer({ id: 'bB', name: 'BuyerB', inventory: [makeItem('minecraft:diamond', { amount: 10 })] });
  // A opens the confirmation (snapshot taken), B buys the same chest first.
  const createdA = createTransaction(buyerA, 'k1', 1);
  assert.equal(prepareSnapshot(buyerA, createdA.detail).status, 'success');
  const createdB = createTransaction(buyerB, 'k1', 1);
  assert.equal(prepareSnapshot(buyerB, createdB.detail).status, 'success');
  assert.equal(commitSnapshot(buyerB).status, 'success');
  assert.equal(totalOf(buyerB._inventory, 'minecraft:iron_ingot'), 64);
  assert.equal(totalOf(chestInv, 'minecraft:iron_ingot'), 64);
  assert.equal(totalOf(chestInv, 'minecraft:diamond'), 2);
  // A now fails (diamonds spent elsewhere while waiting).
  for (let i = 0; i < buyerA._inventory.size; i++) {
    if (buyerA._inventory.getItem(i)?.typeId === 'minecraft:diamond') buyerA._inventory.setItem(i, undefined);
  }
  assert.equal(commitSnapshot(buyerA).status, 'error');
  // No rollback: B keeps his goods, chest keeps B's purchase state (no dupe).
  assert.equal(totalOf(buyerB._inventory, 'minecraft:iron_ingot'), 64);
  assert.equal(totalOf(buyerB._inventory, 'minecraft:diamond'), 8);
  assert.equal(totalOf(chestInv, 'minecraft:iron_ingot'), 64);
  assert.equal(totalOf(chestInv, 'minecraft:diamond'), 2);
  assert.equal(hasActiveSnapshot('bA'), false);
});
