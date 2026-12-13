import test from 'node:test';
import assert from 'node:assert/strict';
import { makeItem } from '../../../../../mock/minecraft-server.js';
import { buildLore, getEnchants } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/durability/lore.js';

test('armor lore shows the tag, armor points, durability and damage reduction', () => {
   const helmet = makeItem('minecraft:iron_helmet', { maxDurability: 100, damage: 20 });
   const lore = buildLore(helmet, 'VIP', { armor: 2, toughness: 0 }, null, 4);

   assert.ok(lore.includes('§8[VIP§8]'));
   assert.ok(lore.includes('Armor: §a+2'));
   assert.ok(lore.includes('Armor Durability: 80/100'));
   assert.ok(lore.includes('Damage Reduction:'));
});

test('protection and breach enchants add a combo note', () => {
   const chest = makeItem('minecraft:diamond_chestplate', { maxDurability: 500 });
   const enchants = [
      { type: { id: 'protection' }, level: 2 },
      { type: { id: 'breach' }, level: 1 },
   ];

   const lore = buildLore(chest, 'T', { armor: 8, toughness: 2 }, enchants, 4);

   assert.ok(lore.includes('§8('), lore);
   assert.ok(lore.includes('+8.0%'));
   assert.ok(lore.includes('-15.0%'));
   assert.ok(lore.includes('Armor Toughness: §a+2'));
});

test('a non-armor item with durability shows only durability', () => {
   const sword = makeItem('minecraft:iron_sword', { maxDurability: 100, damage: 10 });
   const lore = buildLore(sword, 'T', undefined, null, 4);

   assert.equal(lore, '§8[T§8]\n§r§7Durability: 90/100');
});

test('an item with no armor stats and no durability shows no lore', () => {
   const stone = makeItem('minecraft:stone');
   assert.equal(buildLore(stone, 'T', undefined, null, 4), null);
});

test('getEnchants returns null when the item cannot be enchanted', () => {
   const stone = makeItem('minecraft:stone');
   assert.equal(getEnchants(stone), null);
});

test('getEnchants returns the enchantment list of an enchanted item', () => {
   const pick = makeItem('minecraft:diamond_pickaxe', { enchantments: { efficiency: 3 } });
   const enchants = getEnchants(pick);
   assert.equal(enchants.length, 1);
   assert.equal(enchants[0].type.id, 'efficiency');
   assert.equal(enchants[0].level, 3);
});
