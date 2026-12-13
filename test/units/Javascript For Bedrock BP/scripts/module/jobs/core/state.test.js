import test from 'node:test';
import assert from 'node:assert/strict';
import {
   amountMap,
   jobs,
   ownerNotifyMap,
   pendingDelivery,
   playerJobMap,
   selectedMap,
   timerMap,
} from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';

test('jobs module state exposes one array and the per-player maps', () => {
   assert.ok(Array.isArray(jobs));
   assert.ok(amountMap instanceof Map);
   assert.ok(selectedMap instanceof Map);
   assert.ok(playerJobMap instanceof Map);
   assert.ok(timerMap instanceof Map);
   assert.ok(pendingDelivery instanceof Map);
   assert.ok(ownerNotifyMap instanceof Map);
});
