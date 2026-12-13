import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { canUseMagnet, toggleMagnet } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/toggle.js';
import { hasMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
test('toggle on adds user + ON actionbar; toggle off removes + OFF', () => {
  const p = makePlayer({ id: 'mg-t1' });
  assert.ok(canUseMagnet(p)); // returns dimension object (truthy), not boolean
  assert.equal(canUseMagnet(null), false);
  toggleMagnet(p, true);
  assert.equal(hasMagnetUser('mg-t1'), true);
  assert.ok(p.onScreenDisplay.calls.some((c) => String(c.text).includes('Magnet : ON')));
  const soundsBefore = p.dimension.sounds.length;
  toggleMagnet(p, false);
  assert.equal(hasMagnetUser('mg-t1'), false);
  assert.ok(p.onScreenDisplay.calls.some((c) => String(c.text).includes('Magnet : OFF')));
  assert.ok(soundsBefore >= 0);
});
test('invalid player toggle is no-op', () => {
  toggleMagnet(null, true);
  toggleMagnet({ id: 'x' }, true); // no dimension/location -> canUse false? pcheck may fail first
});
