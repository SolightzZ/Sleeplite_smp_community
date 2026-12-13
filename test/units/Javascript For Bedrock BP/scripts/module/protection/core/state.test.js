import test from 'node:test';
import assert from 'node:assert/strict';
import { uiLockSet } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/state.js';

test('uiLockSet tracks locked player names', () => {
   uiLockSet.clear();
   assert.equal(uiLockSet.has('Steve'), false);
   uiLockSet.add('Steve');
   assert.equal(uiLockSet.has('Steve'), true);
   uiLockSet.delete('Steve');
   assert.equal(uiLockSet.has('Steve'), false);
});
