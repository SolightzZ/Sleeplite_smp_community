import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension } from '../../../../../mock/minecraft-server.js';
import { createVeinScan, stepVeinScan } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/scanner.js';

function fullScan(block, targetId) {
  const state = createVeinScan(block, targetId);
  stepVeinScan(state, Infinity);
  return state;
}

test('connected cluster collected (BFS, incl. start); separated/different ores excluded', () => {
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 1, y: 64, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 1, y: 65, z: 0 }, 'minecraft:coal_ore');
  dim.setBlock({ x: 2, y: 64, z: 0 }, 'minecraft:iron_ore');
  dim.setBlock({ x: 5, y: 64, z: 0 }, 'minecraft:coal_ore');
  const state = fullScan(dim.getBlock({ x: 0, y: 64, z: 0 }), 'minecraft:coal_ore');
  assert.equal(state.done, true);
  assert.equal(state.locations.length, 3);
  assert.deepEqual(state.locations[0], { x: 0, y: 64, z: 0 });
});

test('single block vein returns just the start', () => {
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 3, y: 64, z: 3 }, 'minecraft:diamond_ore');
  const state = fullScan(dim.getBlock({ x: 3, y: 64, z: 3 }), 'minecraft:diamond_ore');
  assert.equal(state.locations.length, 1);
});
