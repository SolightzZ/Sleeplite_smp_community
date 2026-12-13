// Unit test for the shop helpers of Economy-Addon.
// Run with: node test/unit.js economy

import test from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG } from '../../../../../behavior_packs/Economy-Addon/scripts/config.js';
import {
   countItemsInContainer,
   findItemInChest,
   findItemInContainer,
   formatItemName,
   getChestKey,
   removeItemsFromContainer,
} from '../../../../../behavior_packs/Economy-Addon/scripts/utils/helpers.js';
import { ItemComponentTypes } from '../../../mock/minecraft-server.js';

function makeContainer(items) {
   return {
      size: items.length,
      slots: items.slice(),
      getItem(index) {
         return this.slots[index];
      },
      setItem(index, item) {
         this.slots[index] = item;
      },
      addItem() {
         return undefined;
      },
   };
}

test('formatItemName drops the namespace and title-cases every word', () => {
   assert.equal(formatItemName('minecraft:golden_apple'), 'Golden Apple');
   assert.equal(formatItemName('minecraft:diamond'), 'Diamond');
   assert.equal(formatItemName('custom_thing'), 'Custom Thing');
});

test('getChestKey joins dimension and position, like the shop record', () => {
   const block = { dimension: { id: 'overworld' }, location: { x: 10, y: 64, z: -3 } };
   assert.equal(getChestKey(block), 'overworld|10|64|-3');
});

test('findItemInContainer returns the item that fills a slot', () => {
   const full = CONFIG.ITEMS_PER_SLOT;
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: full },
      { typeId: 'minecraft:bread', amount: full + 5 },
   ]);
   assert.equal(findItemInContainer(container), 'minecraft:bread');
});

test('findItemInContainer returns null below the slot amount', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: CONFIG.ITEMS_PER_SLOT - 1 },
      undefined,
   ]);
   assert.equal(findItemInContainer(container), null);
});

test('findItemInContainer adds up the same item in several slots', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: 40 },
      { typeId: 'minecraft:apple', amount: 24 },
   ]);
   assert.equal(findItemInContainer(container), 'minecraft:apple');
});

test('findItemInContainer skips diamonds, the payment item', () => {
   const container = makeContainer([
      { typeId: CONFIG.DIAMOND_ID, amount: CONFIG.ITEMS_PER_SLOT },
   ]);
   assert.equal(findItemInContainer(container), null);
});

function enchanted(typeId, amount, id, level) {
   return {
      typeId,
      amount,
      getComponent(componentType) {
         if (componentType !== ItemComponentTypes.Enchantable) return undefined;
         return { getEnchantments: () => [{ type: { id }, level }] };
      },
   };
}

function makeChestBlock(items) {
   const container = makeContainer(items);
   return {
      getComponent(typeId) {
         return typeId === 'inventory' ? { container } : undefined;
      },
   };
}

test('plain and enchanted items of one type are counted as two groups', () => {
   const half = CONFIG.ITEMS_PER_SLOT / 2;
   const container = makeContainer([
      { typeId: 'minecraft:iron_sword', amount: half },
      enchanted('minecraft:iron_sword', half, 'minecraft:sharpness', 3),
   ]);

   assert.equal(countItemsInContainer(container).size, 2);

   // Neither group fills a slot, so the chest must not count as ready to sell.
   const block = makeChestBlock([
      { typeId: 'minecraft:iron_sword', amount: half },
      enchanted('minecraft:iron_sword', half, 'minecraft:sharpness', 3),
   ]);
   assert.equal(findItemInChest(block), null);
});

test('removeItemsFromContainer takes items from the first slots first', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: 10 },
      { typeId: 'minecraft:apple', amount: 10 },
   ]);

   removeItemsFromContainer(container, 'minecraft:apple', 15);

   assert.equal(container.slots[0], undefined);
   assert.equal(container.slots[1].amount, 5);
});

test('removeItemsFromContainer leaves other items alone', () => {
   const container = makeContainer([
      { typeId: 'minecraft:bread', amount: 10 },
      { typeId: 'minecraft:apple', amount: 10 },
   ]);

   removeItemsFromContainer(container, 'minecraft:apple', 4);

   assert.equal(container.slots[0].amount, 10);
   assert.equal(container.slots[1].amount, 6);
});
