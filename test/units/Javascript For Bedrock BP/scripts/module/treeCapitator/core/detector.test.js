import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDimension } from '../../../../../mock/minecraft-server.js';
import { detectTree } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/detector.js';
function treeDim() {
  const dim = makeDimension('minecraft:overworld');
  for (let y = 64; y <= 67; y++) dim.setBlock({ x: 0, y, z: 0 }, 'minecraft:oak_log');
  dim.setBlock({ x: 1, y: 67, z: 0 }, 'minecraft:oak_leaves');
  return dim;
}
test('vertical trunk + adjacent leaf: locations collected, foundLeaf true', () => {
  const dim = treeDim();
  const start = dim.getBlock({ x: 0, y: 64, z: 0 });
  const res = detectTree(start, 'minecraft:oak_log', 'minecraft:oak_leaves');
  assert.equal(res.foundLeaf, true);
  assert.equal(res.locations.length, 4);
  assert.deepEqual(res.locations[0], { x: 0, y: 64, z: 0 });
});
test('trunk without any leaf: foundLeaf false; wrong log id collects none', () => {
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 5, y: 64, z: 5 }, 'minecraft:oak_log');
  dim.setBlock({ x: 5, y: 65, z: 5 }, 'minecraft:oak_log');
  const res = detectTree(dim.getBlock({ x: 5, y: 64, z: 5 }), 'minecraft:oak_log', 'minecraft:oak_leaves');
  assert.equal(res.foundLeaf, false);
  assert.equal(res.locations.length, 2);
  const none = detectTree(dim.getBlock({ x: 9, y: 64, z: 9 }), 'minecraft:oak_log', 'minecraft:oak_leaves');
  assert.equal(none.locations.length, 0);
  assert.equal(none.foundLeaf, false);
});
test('cap: 40-high trunk stops at maxBlocksPerTree 32', () => {
  const dim = makeDimension('minecraft:overworld');
  for (let y = 64; y < 104; y++) dim.setBlock({ x: 0, y, z: 0 }, 'minecraft:oak_log');
  const res = detectTree(dim.getBlock({ x: 0, y: 64, z: 0 }), 'minecraft:oak_log', 'minecraft:oak_leaves');
  assert.equal(res.locations.length, 32);
});
