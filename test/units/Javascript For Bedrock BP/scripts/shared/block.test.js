// Behavioral test for shared/block.js. Run with: node test/unit.js block.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getBlockSafe, getDimLocKey } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/block.js';
import { makeBlock } from '../../../../../test/units/mock/minecraft-server.js';

test('getDimLocKey joins dimension and coordinates', () => {
   assert.equal(getDimLocKey('minecraft:overworld', 1, 2, 3), 'minecraft:overworld 1,2,3');
   assert.equal(getDimLocKey('minecraft:nether', -5, 64, 10), 'minecraft:nether -5,64,10');
});

test('getBlockSafe returns the block the dimension gives', () => {
   const block = makeBlock({ typeId: 'minecraft:stone' });
   const dim = { getBlock: () => block };
   assert.equal(getBlockSafe(dim, { x: 0, y: 64, z: 0 }), block);
});

test('getBlockSafe returns undefined when getBlock throws', () => {
   const dim = { getBlock: () => { throw new Error('no chunk'); } };
   assert.equal(getBlockSafe(dim, { x: 0, y: 64, z: 0 }), undefined);
});
