import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock } from '../../../../mock/minecraft-server.js';
import { createScan } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/connectedScan/create-scan.js';

const DIRECTIONS = [
   { x: 1, y: 0, z: 0 },
   { x: -1, y: 0, z: 0 },
   { x: 0, y: 1, z: 0 },
   { x: 0, y: -1, z: 0 },
   { x: 0, y: 0, z: 1 },
   { x: 0, y: 0, z: -1 },
];

const matchStone = (block) => block.typeId === 'minecraft:stone';

test('scan state starts on the origin block with one queued position', () => {
   const start = makeBlock({ typeId: 'minecraft:stone', location: { x: 3, y: 64, z: 5 } });
   const state = createScan(start, { directions: DIRECTIONS, maxBlocks: 8, match: matchStone });

   assert.equal(state.done, false);
   assert.equal(state.maxBlocks, 8);
   assert.equal(state.half, 10);
   assert.equal(state.stride, 20);
   assert.deepEqual(state.queue, [{ x: 3, y: 64, z: 5 }]);
   assert.deepEqual(state.locations, []);
   assert.equal(state.head, 0);
   assert.equal(state.visited.size, 1);
});

test('a start block that does not match closes the scan at once', () => {
   const start = makeBlock({ typeId: 'minecraft:dirt' });
   const state = createScan(start, { directions: DIRECTIONS, maxBlocks: 8, match: matchStone });

   assert.equal(state.done, true);
   assert.equal(state.queue.length, 0);
});

test('default onVisit is null and a supplied one is kept', () => {
   const start = makeBlock({ typeId: 'minecraft:stone' });
   assert.equal(createScan(start, { directions: DIRECTIONS, maxBlocks: 4, match: matchStone }).onVisit, null);

   const visit = () => {};
   assert.equal(createScan(start, { directions: DIRECTIONS, maxBlocks: 4, match: matchStone, onVisit: visit }).onVisit, visit);
});
