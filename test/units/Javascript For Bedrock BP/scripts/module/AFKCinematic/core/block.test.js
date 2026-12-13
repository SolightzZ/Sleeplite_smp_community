// Behavioral test for module/AFKCinematic/core/block.js. Run with: node test/unit.js block.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { pullCamera, tickBlockCache } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/block.js';
import { blockCache } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { makeDimension, makeBlock } from '../../../../../../../test/units/mock/minecraft-server.js';

test('pullCamera returns the desired point when the path is clear', () => {
   blockCache.clear();
   const dim = makeDimension('minecraft:overworld');
   dim.getBlock = (loc) => makeBlock({ typeId: 'minecraft:air', location: loc });
   const pos = pullCamera(dim, {x:0,y:64,z:0}, {x:0,y:64,z:4});
   assert.equal(pos.z, 4);
});

test('pullCamera stops before a solid block on the path', () => {
   blockCache.clear();
   const dim = makeDimension('minecraft:overworld');
   dim.getBlock = (loc) => makeBlock({ typeId: loc.z >= 2 ? 'minecraft:stone' : 'minecraft:air', location: loc });
   const pos = pullCamera(dim, {x:0,y:64,z:0}, {x:0,y:64,z:4});
   assert.ok(pos.z < 4, 'stopped before the wall, z=' + pos.z);
});

test('tickBlockCache clears the cache only at the TTL (400 ticks)', () => {
   blockCache.clear();
   blockCache.set('k', 'v');
   for (let i = 0; i < 399; i++) tickBlockCache();
   assert.equal(blockCache.get('k'), 'v');
   tickBlockCache();
   assert.equal(blockCache.size, 0);
});
