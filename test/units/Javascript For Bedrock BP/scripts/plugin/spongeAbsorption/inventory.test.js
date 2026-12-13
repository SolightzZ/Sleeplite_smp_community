import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeItem, makePlayer } from '../../../../mock/minecraft-server.js';
import { consumeSponge, getSpongeSlot } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/spongeAbsorption/inventory.js';

test('uses the selected sponge slot first', () => {
   const container = makeContainer(4);
   container.setItem(0, makeItem('minecraft:sponge'));
   container.setItem(2, makeItem('minecraft:sponge'));
   const player = makePlayer({ id: 'iv1' });
   player.selectedSlotIndex = 2;

   assert.equal(getSpongeSlot(player, container), 2);
});

test('falls back to the first sponge in the container', () => {
   const container = makeContainer(4);
   container.setItem(1, makeItem('minecraft:sponge'));
   const player = makePlayer({ id: 'iv2' });
   player.selectedSlotIndex = 3;

   assert.equal(getSpongeSlot(player, container), 1);
});

test('returns -1 when no sponge is held', () => {
   const container = makeContainer(4);
   container.setItem(0, makeItem('minecraft:stone'));
   const player = makePlayer({ id: 'iv3' });

   assert.equal(getSpongeSlot(player, container), -1);
});

test('consumes one item from a stack', () => {
   const container = makeContainer(2);
   container.setItem(0, makeItem('minecraft:sponge', { amount: 3 }));

   assert.equal(consumeSponge(container, 0), true);
   assert.equal(container.getItem(0).amount, 2);
});

test('consumes the last sponge and clears the slot', () => {
   const container = makeContainer(2);
   container.setItem(0, makeItem('minecraft:sponge', { amount: 1 }));

   assert.equal(consumeSponge(container, 0), true);
   assert.equal(container.getItem(0), undefined);
});

test('returns false for an empty slot or a non-sponge item', () => {
   const container = makeContainer(2);

   assert.equal(consumeSponge(container, 0), false);

   container.setItem(0, makeItem('minecraft:stone'));
   assert.equal(consumeSponge(container, 0), false);
   assert.equal(container.getItem(0).typeId, 'minecraft:stone');
});
