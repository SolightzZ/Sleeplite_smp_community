import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import {
   buildInventoryMap,
   countItem,
   getPlayerById,
   totalDiamond,
} from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/utils/inventory.js';

test('countItem sums the amounts of one item type', () => {
   const inv = makeContainer(4);
   inv.setItem(0, makeItem('minecraft:stone', { amount: 3 }));
   inv.setItem(1, makeItem('minecraft:stone', { amount: 4 }));
   inv.setItem(2, makeItem('minecraft:apple'));
   assert.equal(countItem(inv, 'minecraft:stone'), 7);
   assert.equal(countItem(inv, 'minecraft:diamond'), 0);
});

test('buildInventoryMap groups every item by type id', () => {
   const inv = makeContainer(4);
   inv.setItem(0, makeItem('minecraft:stone', { amount: 3 }));
   inv.setItem(1, makeItem('minecraft:stone', { amount: 4 }));
   inv.setItem(2, makeItem('minecraft:apple', { amount: 2 }));

   const map = buildInventoryMap(inv);

   assert.equal(map.get('minecraft:stone'), 7);
   assert.equal(map.get('minecraft:apple'), 2);
   assert.equal(map.size, 2);
});

test('getPlayerById reads the registry and returns null for an unknown id', () => {
   const player = makePlayer({ id: 'jv1' });
   Registry.add(player);
   try {
      assert.equal(getPlayerById('jv1'), player);
      assert.equal(getPlayerById('missing'), null);
   } finally {
      Registry.remove('jv1');
   }
});

test('totalDiamond adds the diamond value of every job item', () => {
   assert.equal(totalDiamond({ items: [{ diamond: 3 }, { diamond: 4 }] }), 7);
   assert.equal(totalDiamond({ items: [] }), 0);
});
