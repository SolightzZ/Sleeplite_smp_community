import test from 'node:test';
import assert from 'node:assert/strict';
import { onJobItemUse, onJobPlayerLeave } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/events.js';
import { processTimers } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/job.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/index.js';

test('index re-exports the job event handlers and the timer processor', () => {
   assert.equal(index.onJobItemUse, onJobItemUse);
   assert.equal(index.onJobPlayerLeave, onJobPlayerLeave);
   assert.equal(index.processTimers, processTimers);
});
