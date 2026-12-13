import test from 'node:test';
import assert from 'node:assert/strict';
import { addMagnetUser, countMagnetUsers, getMagnetUserIds, hasMagnetUser, removeMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
test('set add/remove/count', () => {
  const before = countMagnetUsers();
  addMagnetUser({ id: 'mg-state-1' });
  assert.equal(hasMagnetUser('mg-state-1'), true);
  assert.equal(countMagnetUsers(), before + 1);
  assert.ok(getMagnetUserIds().has('mg-state-1'));
  removeMagnetUser('mg-state-1');
  assert.equal(hasMagnetUser('mg-state-1'), false);
});
