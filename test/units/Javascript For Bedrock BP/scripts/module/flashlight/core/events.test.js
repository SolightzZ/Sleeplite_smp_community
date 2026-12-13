import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { flashLeave, flashSpawn } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/events.js';
import { activeHolders, playerLights } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js';
test('flashSpawn registers holder with flashlight; without flashlight or invalid ignored', () => {
  const p = makePlayer({ id: 'ev1' });
  p._equippable.setEquipment(EquipmentSlot.Mainhand, makeItem('gao:flashlight'));
  flashSpawn({ player: p });
  assert.equal(activeHolders.has('ev1'), true);
  const q = makePlayer({ id: 'ev2' });
  flashSpawn({ player: q });
  assert.equal(activeHolders.has('ev2'), false);
  flashSpawn({ player: null });
  flashLeave('ev1');
  assert.equal(activeHolders.has('ev1'), false);
  assert.equal(playerLights.has('ev1'), false);
});
