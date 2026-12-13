// Behavioral test for module/AFKCinematic/core/state.js. Run with: node test/unit.js state.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { playerStates, blockCache, framePool } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';

test('playerStates and blockCache are Maps the scheduler writes into', () => {
   assert.ok(playerStates instanceof Map);
   assert.ok(blockCache instanceof Map);
   playerStates.set('p1', { isAfk: true });
   assert.equal(playerStates.get('p1').isAfk, true);
   playerStates.delete('p1');
});

test('framePool vectors start at zero and are reused objects', () => {
   assert.deepEqual(framePool.rotation, { pitch: 0, yaw: 0 });
   assert.deepEqual(framePool.desired, { x: 0, y: 0, z: 0 });
   assert.equal(typeof framePool.safe.x, 'number');
});
