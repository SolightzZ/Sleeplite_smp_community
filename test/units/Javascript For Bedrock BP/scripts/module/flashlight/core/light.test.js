import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeDimension } from '../../../../../mock/minecraft-server.js';
import { placeLightBlock, removeLightBlockAt } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/light.js';
test('placeLightBlock sets light_block permutation with level 15 state', () => {
  const b = makeBlock({ typeId: 'minecraft:air', location: {x:0,y:66,z:0} });
  placeLightBlock(b);
  assert.equal(b.typeId, 'minecraft:light_block');
  assert.equal(b.permutation.getState('block_light_level'), 15);
});
test('removeLightBlockAt turns light block back to air; non-light untouched; bad args no-op', () => {
  const dim = makeDimension('minecraft:overworld');
  const lb = makeBlock({ typeId: 'minecraft:light_block', location: {x:1,y:66,z:1} });
  const stone = makeBlock({ typeId: 'minecraft:stone', location: {x:2,y:66,z:2} });
  dim.getBlock = (loc) => (loc.x === 1 ? lb : stone);
  removeLightBlockAt({x:1,y:66,z:1}, dim);
  assert.equal(lb.typeId, 'minecraft:air');
  removeLightBlockAt({x:2,y:66,z:2}, dim);
  assert.equal(stone.typeId, 'minecraft:stone');
  removeLightBlockAt(null, dim);
  removeLightBlockAt({x:1,y:66,z:1}, null);
});
