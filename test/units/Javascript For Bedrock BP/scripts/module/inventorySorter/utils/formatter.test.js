// Unit test for the item text of the inventory sorter.
// Run with: node test/unit.js sorter-formatter

import test from 'node:test';
import assert from 'node:assert/strict';

import { formatBlockName, getItemDisplayName, getItemDurability } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/formatter.js';
import { ItemComponentTypes } from '../../../../../mock/minecraft-server.js';

test('formatBlockName title-cases each part of the id', () => {
   assert.equal(formatBlockName('minecraft:oak_planks'), 'Oak Planks');
   assert.equal(formatBlockName('stone'), 'Stone');
   assert.equal(formatBlockName(undefined), 'Unknown');
});

test('getItemDisplayName prefers the name tag, then the id', () => {
   assert.equal(getItemDisplayName({ typeId: 'minecraft:iron_sword' }), 'iron sword');
   assert.equal(getItemDisplayName({ typeId: 'minecraft:iron_sword', nameTag: 'My Sword' }), 'my sword');
   assert.equal(getItemDisplayName(undefined), 'zzz');
});

test('getItemDurability gives a percentage of the max durability', () => {
   assert.equal(getItemDurability(undefined), 0);
   assert.equal(getItemDurability({ typeId: 'minecraft:apple', getComponent: () => undefined }), 100);

   const half = {
      typeId: 'minecraft:iron_pickaxe',
      getComponent(typeId) {
         return typeId === ItemComponentTypes.Durability ? { damage: 50, maxDurability: 100 } : undefined;
      },
   };
   assert.equal(getItemDurability(half), 50);
});
