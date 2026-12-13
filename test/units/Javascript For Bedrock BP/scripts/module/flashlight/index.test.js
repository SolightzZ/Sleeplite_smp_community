import test from 'node:test';
import assert from 'node:assert/strict';
import { flashLeave, flashSpawn } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/events.js';
import { FlashlightRunInterval } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/runner.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/index.js';

test('index re-exports the flashlight events and runner', () => {
   assert.equal(index.flashLeave, flashLeave);
   assert.equal(index.flashSpawn, flashSpawn);
   assert.equal(index.FlashlightRunInterval, FlashlightRunInterval);
});
