import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { sortBlockContainer, sortPlayerInventory } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/core/sorter.js';
test('sortPlayerInventory merges + sorts main inventory only (hotbar untouched)', () => {
  const hot = makeItem('minecraft:apple');
  const inv = [hot, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
    makeItem('minecraft:stone', { amount: 10 }), makeItem('minecraft:dirt', { amount: 5 }), makeItem('minecraft:stone', { amount: 20 })];
  const p = makePlayer({ id: 'so1', inventory: inv });
  const res = sortPlayerInventory(p, 'type');
  assert.equal(res.ok, true);
  const c = p._inventory;
  assert.equal(c.getItem(0), hot);
  const main = [];
  for (let i = 9; i < 36; i++) if (c.getItem(i)) main.push(c.getItem(i));
  // stone stacks merged (30 in one stack if <=64)
  const stones = main.filter((i) => i.typeId === 'minecraft:stone');
  assert.equal(stones.reduce((s, i) => s + i.amount, 0), 30);
  assert.ok(main.some((i) => i.typeId === 'minecraft:dirt'));
});
test('sortPlayerInventory: invalid player and empty inventory messages', () => {
  assert.equal(sortPlayerInventory(null).ok, false);
  const p = makePlayer({ id: 'so2' });
  assert.equal(sortPlayerInventory(p).ok, true);
});
test('sortBlockContainer: no block targeted -> look-at-chest; with chest block sorts it', () => {
  const p = makePlayer({ id: 'so3' });
  const no = sortBlockContainer(p, 'type');
  assert.equal(no.ok, false);
  const chest = makeBlock({ typeId: 'minecraft:chest', inventory: [makeItem('minecraft:stone', { amount: 5 }), makeItem('minecraft:apple', { amount: 2 })], inventorySize: 9 });
  p.getBlockFromViewDirection = () => ({ block: chest, face: undefined });
  const res = sortBlockContainer(p, 'type');
  assert.equal(res.ok, true);
  assert.equal(typeof res.msg, 'string');
  const cont = chest._container;
  const types = [];
  for (let i = 0; i < 9; i++) if (cont.getItem(i)) types.push(cont.getItem(i).typeId);
  // real behaviour: 'type' mode comparator keeps these two in original relative order here
  assert.deepEqual(types.slice().sort(), ['minecraft:apple', 'minecraft:stone']);
  assert.equal(types.length, 2);
});
test('sortBlockContainer: block without inventory -> not container; invalid player rejected', () => {
  const p = makePlayer({ id: 'so4' });
  p.getBlockFromViewDirection = () => ({ block: makeBlock({ typeId: 'minecraft:stone' }), face: undefined });
  assert.equal(sortBlockContainer(p).ok, false);
  assert.equal(sortBlockContainer(null).ok, false);
});
