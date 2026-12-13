import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension } from '../../../mock/minecraft-server.js';
import { createScan, stepScan } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/connectedScan.js';

const DIRS = [
   { x: 1, y: 0, z: 0 },
   { x: -1, y: 0, z: 0 },
];

const oreMatch = (block) => block.typeId === 'minecraft:coal_ore';

function line(len) {
   const dim = makeDimension('minecraft:overworld');
   for (let x = 0; x < len; x++) dim.setBlock({ x, y: 64, z: 0 }, 'minecraft:coal_ore');
   return dim;
}

test('a full walk collects only connected blocks of the same kind, start first', () => {
   const dim = line(3);
   dim.setBlock({ x: 9, y: 64, z: 0 }, 'minecraft:coal_ore');
   const state = createScan(dim.getBlock({ x: 0, y: 64, z: 0 }), { directions: DIRS, maxBlocks: 32, match: oreMatch });
   const res = stepScan(state, Infinity);
   assert.equal(res.done, true);
   assert.equal(state.locations.length, 3);
   assert.deepEqual(state.locations[0], { x: 0, y: 64, z: 0 });
});

test('a step with no time budget does nothing; the next step continues the walk', () => {
   const dim = line(20);
   const state = createScan(dim.getBlock({ x: 0, y: 64, z: 0 }), { directions: DIRS, maxBlocks: 32, match: oreMatch });

   const first = stepScan(state, 0);
   assert.equal(first.added, 0, 'no time means no work');
   assert.equal(first.done, false, 'the walk is not finished');
   assert.equal(state.locations.length, 0);

   const second = stepScan(state, Infinity);
   assert.equal(second.done, true);
   assert.equal(state.locations.length, 20, 'continued walk finds the whole vein');
});

test('start block of another kind yields nothing and is marked done', () => {
   const dim = line(2);
   const state = createScan(dim.getBlock({ x: 0, y: 64, z: 0 }), {
      directions: DIRS,
      maxBlocks: 32,
      match: (block) => block.typeId === 'minecraft:iron_ore',
   });
   assert.equal(state.done, true);
   assert.equal(stepScan(state, 0).added, 0);
   assert.equal(state.locations.length, 0);
});

test('max blocks caps the walk', () => {
   const dim = line(30);
   const state = createScan(dim.getBlock({ x: 0, y: 64, z: 0 }), { directions: DIRS, maxBlocks: 5, match: oreMatch });
   stepScan(state, Infinity);
   assert.equal(state.locations.length, 5);
});
