import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension } from '../../../../mock/minecraft-server.js';
import { createScan } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/connectedScan/create-scan.js';
import { stepScan } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/connectedScan/step-scan.js';

const DIRECTIONS = [
   { x: 1, y: 0, z: 0 },
   { x: -1, y: 0, z: 0 },
   { x: 0, y: 1, z: 0 },
   { x: 0, y: -1, z: 0 },
   { x: 0, y: 0, z: 1 },
   { x: 0, y: 0, z: -1 },
];

const matchStone = (block) => block.typeId === 'minecraft:stone';

function start(dimension, maxBlocks = 10) {
   return createScan(dimension.getBlock({ x: 0, y: 64, z: 0 }), {
      directions: DIRECTIONS,
      maxBlocks,
      match: matchStone,
   });
}

test('walks a connected line of blocks and finishes', () => {
   const dimension = makeDimension('minecraft:overworld');
   dimension.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 2, y: 64, z: 0 }, 'minecraft:stone');

   const state = start(dimension);
   const result = stepScan(state, Infinity);

   assert.deepEqual(result, { added: 3, done: true });
   assert.deepEqual(state.locations.map((l) => l.x), [0, 1, 2]);
});

test('stops at maxBlocks and reports done', () => {
   const dimension = makeDimension('minecraft:overworld');
   for (let x = 0; x < 5; x++) dimension.setBlock({ x, y: 64, z: 0 }, 'minecraft:stone');

   const state = start(dimension, 2);
   const result = stepScan(state, Infinity);

   assert.equal(result.added, 2);
   assert.equal(result.done, true);
   assert.equal(state.locations.length, 2);
});

test('does not visit the same position twice', () => {
   const dimension = makeDimension('minecraft:overworld');
   dimension.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 1, y: 65, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 2, y: 64, z: 0 }, 'minecraft:stone');

   const state = start(dimension);
   stepScan(state, Infinity);

   const unique = new Set(state.locations.map((l) => `${l.x},${l.y},${l.z}`));
   assert.equal(unique.size, state.locations.length);
   assert.equal(state.locations.length, 4);
});

test('onVisit runs for every accepted position', () => {
   const dimension = makeDimension('minecraft:overworld');
   dimension.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:stone');

   const seen = [];
   const state = createScan(dimension.getBlock({ x: 0, y: 64, z: 0 }), {
      directions: DIRECTIONS,
      maxBlocks: 10,
      match: matchStone,
      onVisit: (loc) => seen.push(`${loc.x},${loc.y},${loc.z}`),
   });
   stepScan(state, Infinity);

   assert.deepEqual(seen, ['0,64,0', '1,64,0']);
});

test('a spent budget returns without finishing; the next call continues', () => {
   const dimension = makeDimension('minecraft:overworld');
   dimension.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
   dimension.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:stone');

   const state = start(dimension);
   const first = stepScan(state, 0);
   assert.deepEqual(first, { added: 0, done: false });

   const second = stepScan(state, Infinity);
   assert.equal(second.done, true);
   assert.ok(second.added > 0);
});

test('a finished scan returns at once', () => {
   const dimension = makeDimension('minecraft:overworld');
   dimension.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
   const state = start(dimension);
   stepScan(state, Infinity);

   assert.deepEqual(stepScan(state, Infinity), { added: 0, done: true });
});
