import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { updateEquipmentLore, updateInventoryLore } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/durability/apply.js';

const HEAD = 'Head';

test('updateInventoryLore writes lore on armor and leaves other items alone', () => {
   const container = makeContainer(36);
   const helmet = makeItem('minecraft:iron_helmet', { maxDurability: 100, damage: 0 });
   const stone = makeItem('minecraft:stone');
   container.setItem(0, helmet);
   container.setItem(1, stone);

   updateInventoryLore(container, 'VIP', 4);

   const lore = container.getItem(0).getLore();
   assert.ok(lore.length > 0);
   assert.ok(lore.join('\n').includes('VIP'));
   assert.equal(container.getItem(1).getLore().length, 0);
});

test('updateInventoryLore skips empty slots', () => {
   const container = makeContainer(2);
   assert.doesNotThrow(() => updateInventoryLore(container, 'T', 4));
});

test('updateEquipmentLore writes lore into equipped armor slots', () => {
   const helmet = makeItem('minecraft:diamond_helmet', { maxDurability: 400, damage: 0 });
   const player = makePlayer({ id: 'ap1', equipment: { [HEAD]: helmet } });

   updateEquipmentLore(player._equippable, 'TAG', 4);

   assert.ok(helmet.getLore().join('\n').includes('TAG'));
});

test('updateEquipmentLore keeps lore that belongs to another player tag', () => {
   const helmet = makeItem('minecraft:diamond_helmet', { maxDurability: 400, damage: 0, lore: ['§8@OLD', 'old line'] });
   const player = makePlayer({ id: 'ap2', equipment: { [HEAD]: helmet } });

   updateEquipmentLore(player._equippable, 'NEW', 4);

   assert.deepEqual(helmet.getLore(), ['§8@OLD', 'old line']);
});
