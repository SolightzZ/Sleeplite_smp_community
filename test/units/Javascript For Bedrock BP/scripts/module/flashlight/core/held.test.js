import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeItem, makePlayer, __test } from '../../../../../mock/minecraft-server.js';
import { isFlashlightHeld } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/held.js';
function pWithMain(id, typeId) {
  const p = makePlayer({ id });
  if (typeId) p._equippable.setEquipment(EquipmentSlot.Mainhand, makeItem(typeId));
  return p;
}
test('true only when flashlight in mainhand or offhand; cached within TTL', () => {
  const p = pWithMain('h1', 'gao:flashlight');
  assert.equal(isFlashlightHeld(p), true);
  const off = makePlayer({ id: 'h2' });
  off._equippable.setEquipment(EquipmentSlot.Offhand, makeItem('gao:flashlight'));
  assert.equal(isFlashlightHeld(off), true);
  const none = makePlayer({ id: 'h3' });
  assert.equal(isFlashlightHeld(none), false);
  // cached false for h3 within TTL even if item added immediately
  none._equippable.setEquipment(EquipmentSlot.Mainhand, makeItem('gao:flashlight'));
  assert.equal(isFlashlightHeld(none), false);
  __test.advanceTicks(9);
  assert.equal(isFlashlightHeld(none), true);
});
test('invalid player returns false (no crash)', () => {
  assert.equal(isFlashlightHeld(null), false);
  assert.equal(isFlashlightHeld(undefined), false);
});
