// Unit test for the grave position helpers of the main pack.
// Run with: node test/unit.js gravestones-location

import test from 'node:test';
import assert from 'node:assert/strict';

import { floorPosition, getGraveY } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/utils/location.js';

test('floorPosition rounds the position down', () => {
   assert.deepEqual(floorPosition({ x: 1.9, y: -0.5, z: -2.1 }), { x: 1, y: -1, z: -3 });
});

test('getGraveY puts the grave one block above the death point', () => {
   assert.equal(getGraveY('minecraft:overworld', 64, {}), 65);
});

test('getGraveY uses the base height below the minimum of a dimension', () => {
   const rules = { 'minecraft:nether': { minY: 32, baseY: 64 } };
   assert.equal(getGraveY('minecraft:nether', 10, rules), 64);
   assert.equal(getGraveY('minecraft:nether', 80, rules), 81);
});
