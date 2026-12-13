import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeDimension } from '../../../mock/minecraft-server.js';

import { getBlockSafe, getLocKey } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/block.js';
test('getLocKey format; getBlockSafe returns block or undefined on error', () => {
  assert.equal(getLocKey('minecraft:overworld', 1, 2, 3), 'minecraft:overworld|1|2|3');
  const dim = makeDimension('minecraft:overworld');
  dim.setBlock({ x: 0, y: 64, z: 0 }, 'minecraft:stone');
  assert.equal(getBlockSafe(dim, { x: 0, y: 64, z: 0 }).typeId, 'minecraft:stone');
  const bad = { getBlock() { throw new Error('no'); } };
  assert.equal(getBlockSafe(bad, { x: 0, y: 0, z: 0 }), undefined);
});
