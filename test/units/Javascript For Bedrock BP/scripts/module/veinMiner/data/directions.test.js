import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTIONS } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/data/directions.js';
test('6 face directions', () => {
  assert.equal(DIRECTIONS.length, 6);
  const keys = DIRECTIONS.map((d) => `${d.x},${d.y},${d.z}`).sort();
  assert.deepEqual(keys, ['-1,0,0','0,-1,0','0,0,-1','0,0,1','0,1,0','1,0,0']);
});
