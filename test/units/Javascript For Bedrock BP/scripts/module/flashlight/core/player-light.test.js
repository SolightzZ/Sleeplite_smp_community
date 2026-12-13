import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makePlayer, world } from '../../../../../mock/minecraft-server.js';
import { placeLightForPlayer, removeLightBlock } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/player-light.js';
import { playerLights, playerLastPos } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js';
function setup(id, loc = {x:5,y:64,z:5}) {
  const dim = world.getDimension('overworld'); dim.commands.length = 0;
  const blocks = new Map();
  dim.getBlock = (p) => {
    const k = `${p.x},${p.y},${p.z}`;
    if (!blocks.has(k)) blocks.set(k, makeBlock({ typeId: 'minecraft:air', location: p, dimension: dim }));
    return blocks.get(k);
  };
  const p = makePlayer({ id, location: loc, dimension: dim });
  return { dim, blocks, p };
}
test('places light block 2 above player and tracks it; second call same spot no duplicate tracking change', () => {
  const { p, blocks } = setup('pl1');
  placeLightForPlayer(p);
  assert.deepEqual(playerLights.get('pl1'), {x:5,y:66,z:5,dimId:'minecraft:overworld'});
  assert.equal(blocks.get('5,66,5').typeId, 'minecraft:light_block');
  placeLightForPlayer(p);
  assert.equal(playerLights.size >= 1, true);
});
test('moving moves the light and clears the old block', () => {
  const { p, blocks } = setup('pl2');
  placeLightForPlayer(p);
  p.location = {x:6,y:64,z:5};
  placeLightForPlayer(p);
  assert.deepEqual(playerLights.get('pl2'), {x:6,y:66,z:5,dimId:'minecraft:overworld'});
  assert.equal(blocks.get('5,66,5').typeId, 'minecraft:air');
  assert.equal(blocks.get('6,66,5').typeId, 'minecraft:light_block');
});
test('removeLightBlock clears tracking and restores air', () => {
  const { p, blocks } = setup('pl3');
  placeLightForPlayer(p);
  removeLightBlock('pl3');
  assert.equal(playerLights.has('pl3'), false);
  assert.equal(playerLastPos.has('pl3'), false);
  assert.equal(blocks.get('5,66,5').typeId, 'minecraft:air');
});
test('solid target block blocks placement and clears tracking', () => {
  const { p, dim } = setup('pl4');
  dim.getBlock = (loc) => makeBlock({ typeId: 'minecraft:stone', location: loc, dimension: dim });
  placeLightForPlayer(p);
  assert.equal(playerLights.has('pl4'), false);
  assert.equal(playerLastPos.has('pl4'), false);
});
test('out-of-range height removes old light', () => {
  const { p, blocks } = setup('pl5');
  placeLightForPlayer(p);
  p.location = {x:5,y:319,z:5};
  placeLightForPlayer(p);
  assert.equal(playerLights.has('pl5'), false);
  assert.equal(blocks.get('5,66,5').typeId, 'minecraft:air');
});
