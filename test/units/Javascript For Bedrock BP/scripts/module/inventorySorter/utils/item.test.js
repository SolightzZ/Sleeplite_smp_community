import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem } from '../../../../../mock/minecraft-server.js';
import { cloneWithAmountLike, compareItemsByMode, getItemMaterialGroup, isVanillaBlock } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/item.js';
test('isVanillaBlock follows BlockTypes registry; null/undefined false', () => {
  __test.advanceTicks(2);
  assert.equal(isVanillaBlock({ typeId: 'minecraft:stone' }), true);
  assert.equal(isVanillaBlock({ typeId: 'minecraft:apple' }), false);
  assert.equal(isVanillaBlock(null), false);
  assert.equal(isVanillaBlock({}), false);
});
test('material group stable per id; compare sorts by mode deterministically', () => {
  assert.equal(getItemMaterialGroup({ typeId: 'minecraft:iron_pickaxe' }), getItemMaterialGroup({ typeId: 'minecraft:iron_pickaxe' }));
  assert.ok(['string', 'number'].includes(typeof getItemMaterialGroup({ typeId: 'minecraft:iron_pickaxe' })));
  const a = makeItem('minecraft:apple', { amount: 2 });
  const b = makeItem('minecraft:bread', { amount: 5 });
  const cmp = compareItemsByMode(a, b, 'type');
  assert.equal(typeof cmp, 'number');
  assert.equal(compareItemsByMode(a, a, 'type'), 0);
  const cloned = cloneWithAmountLike(a, 9);
  assert.equal(cloned.typeId, 'minecraft:apple');
  assert.equal(cloned.amount, 9);
  assert.equal(a.amount, 2); // original untouched
});
test('material group: wood < stone < metal < unknown; null is 99', () => {
  assert.equal(getItemMaterialGroup({ typeId: 'minecraft:oak_planks' }), 0);
  assert.equal(getItemMaterialGroup({ typeId: 'minecraft:stone' }), 1);
  assert.equal(getItemMaterialGroup({ typeId: 'minecraft:iron_ingot' }), 2);
  assert.equal(getItemMaterialGroup({ typeId: 'minecraft:apple' }), 99);
  assert.equal(getItemMaterialGroup(null), 99);
  assert.equal(getItemMaterialGroup({}), 99);
});
test('compare null handling: both null 0, null sorts after present item', () => {
  const x = makeItem('minecraft:apple');
  assert.equal(compareItemsByMode(null, null, 'type'), 0);
  assert.equal(compareItemsByMode(null, x, 'type'), 1);
  assert.equal(compareItemsByMode(x, null, 'type'), -1);
  assert.equal(compareItemsByMode(undefined, undefined, 'name'), 0);
});
test('compare asc/desc orders by amount', () => {
  const small = makeItem('minecraft:apple', { amount: 2 });
  const big = makeItem('minecraft:apple', { amount: 9 });
  assert.ok(compareItemsByMode(small, big, 'asc') < 0);
  assert.ok(compareItemsByMode(big, small, 'asc') > 0);
  assert.ok(compareItemsByMode(small, big, 'desc') > 0);
  assert.equal(compareItemsByMode(small, makeItem('minecraft:apple', { amount: 2 }), 'asc'), 0);
});
test('compare rarity: enchanted beats plain; same id bigger stack first', () => {
  const plain = makeItem('minecraft:netherite_ingot', { amount: 1 });
  const ench = makeItem('minecraft:iron_sword', { amount: 1, enchantments: { sharpness: 3 } });
  assert.ok(compareItemsByMode(ench, plain, 'rarity') < 0, 'enchanted (rarity 4) sorts before unenchanted');
  const dia = makeItem('minecraft:diamond', { amount: 1 });
  const diaBig = makeItem('minecraft:diamond', { amount: 5 });
  assert.ok(compareItemsByMode(diaBig, dia, 'rarity') < 0);
});
test('compare stack: bigger maxAmount first, then bigger amount', () => {
  const stack64 = makeItem('minecraft:stone', { amount: 1, maxAmount: 64 });
  const stack16 = makeItem('minecraft:ender_pearl', { amount: 16, maxAmount: 16 });
  assert.ok(compareItemsByMode(stack64, stack16, 'stack') < 0);
  const a = makeItem('minecraft:stone', { amount: 5 });
  const b = makeItem('minecraft:stone', { amount: 2 });
  assert.ok(compareItemsByMode(a, b, 'stack') < 0);
});
test('compare name: alphabetical, nameTag wins, null typeId sorts last as zzz', () => {
  const apple = makeItem('minecraft:apple');
  const bread = makeItem('minecraft:bread');
  assert.ok(compareItemsByMode(apple, bread, 'name') < 0);
  const named = makeItem('minecraft:stone');
  named.nameTag = 'Aardvark';
  assert.ok(compareItemsByMode(named, bread, 'name') < 0, 'nameTag Aardvark before bread');
  const unnamed = { amount: 1 };
  assert.ok(compareItemsByMode(unnamed, apple, 'name') > 0, 'no typeId displays as zzz, sorts after apple');
});
test('compare enchant: more enchantments first', () => {
  const plain = makeItem('minecraft:iron_sword');
  const ench2 = makeItem('minecraft:iron_sword', { enchantments: { sharpness: 3, unbreaking: 2 } });
  const ench1 = makeItem('minecraft:iron_sword', { enchantments: { sharpness: 3 } });
  assert.ok(compareItemsByMode(ench2, ench1, 'enchant') < 0);
  assert.ok(compareItemsByMode(ench1, plain, 'enchant') < 0);
});
test('compare tool mode: weapon category before misc, same id bigger amount first', () => {
  const sword = makeItem('minecraft:iron_sword', { amount: 1 });
  const apple = makeItem('minecraft:apple', { amount: 64 });
  assert.ok(compareItemsByMode(sword, apple, 'tool') < 0);
  const a = makeItem('minecraft:iron_sword', { amount: 3 });
  const b = makeItem('minecraft:iron_sword', { amount: 1 });
  assert.ok(compareItemsByMode(a, b, 'tool') < 0);
});
test('compare default mode: lexicographic typeId, same id bigger amount first', () => {
  const apple = makeItem('minecraft:apple', { amount: 1 });
  const breadBig = makeItem('minecraft:bread', { amount: 64 });
  assert.ok(compareItemsByMode(apple, breadBig, 'unknown-mode') < 0);
  const a = makeItem('minecraft:apple', { amount: 5 });
  const b = makeItem('minecraft:apple', { amount: 1 });
  assert.ok(compareItemsByMode(a, b, 'unknown-mode') < 0);
});
test('cloneWithAmountLike clamps to [1, 255]', () => {
  const ref = makeItem('minecraft:apple', { amount: 4 });
  assert.equal(cloneWithAmountLike(ref, 0).amount, 1);
  assert.equal(cloneWithAmountLike(ref, -3).amount, 1);
  assert.equal(cloneWithAmountLike(ref, 999).amount, 255);
  assert.equal(cloneWithAmountLike(ref, 255).amount, 255);
  assert.equal(ref.amount, 4);
});
