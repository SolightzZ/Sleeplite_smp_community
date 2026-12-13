import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAF_OFFSETS } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/data/leaf-offsets.js';
test('6 face neighbours of a block', () => {
  assert.equal(LEAF_OFFSETS.length, 6);
  const keys = LEAF_OFFSETS.map((o) => `${o.x},${o.y},${o.z}`).sort();
  assert.deepEqual(keys, ['-1,0,0','0,-1,0','0,0,-1','0,0,1','0,1,0','1,0,0']);
});
