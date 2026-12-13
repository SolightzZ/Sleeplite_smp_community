import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeContainer, makeItem } from '../../../../mock/minecraft-server.js';
import { absorbWaterWithSponge } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/spongeAbsorption/absorb.js';

test('water becomes sponge and one sponge is used', () => {
   const water = makeBlock({ typeId: 'minecraft:water' });
   const container = makeContainer(2);
   container.setItem(0, makeItem('minecraft:sponge', { amount: 2 }));

   absorbWaterWithSponge(container, 0, water);

   assert.equal(water.permutation.type.id, 'minecraft:sponge');
   assert.equal(container.getItem(0).amount, 1);
});

test('does nothing when the slot has no sponge', () => {
   const water = makeBlock({ typeId: 'minecraft:water' });
   const container = makeContainer(2);
   container.setItem(0, makeItem('minecraft:stone'));

   absorbWaterWithSponge(container, 0, water);

   assert.equal(water.permutation.type.id, 'minecraft:water');
});

test('does nothing for an empty slot', () => {
   const water = makeBlock({ typeId: 'minecraft:water' });
   const container = makeContainer(2);

   absorbWaterWithSponge(container, 1, water);

   assert.equal(water.permutation.type.id, 'minecraft:water');
});
