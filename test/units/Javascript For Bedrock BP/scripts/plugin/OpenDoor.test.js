import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock } from '../../../mock/minecraft-server.js';
import { openDoor } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/OpenDoor.js';
function door(direction, openBit) {
  return makeBlock({ typeId: 'minecraft:oak_door', states: { open_bit: openBit, 'minecraft:cardinal_direction': direction } });
}
function withNeighbors(block, neighbors) {
  const dirs = ['east', 'west', 'north', 'south'];
  dirs.forEach((d, i) => { block[d] = () => neighbors[i]; });
  return block;
}
test('double door: partner with same direction synced to open_bit; wrong direction untouched', () => {
  const partner = door('north', false);
  const other = door('south', false);
  const trap = makeBlock({ typeId: 'minecraft:oak_trapdoor', states: { open_bit: false, 'minecraft:cardinal_direction': 'north' } });
  const stone = makeBlock({ typeId: 'minecraft:stone' });
  const src = withNeighbors(door('north', true), [partner, other, trap, stone]);
  openDoor({ block: src });
  assert.equal(partner.permutation.getState('open_bit'), true);
  assert.equal(other.permutation.getState('open_bit'), false);
  openDoor({ block: src });
  openDoor({});
  openDoor(null);
  openDoor({ block: makeBlock({ typeId: 'minecraft:stone' }) });
});
