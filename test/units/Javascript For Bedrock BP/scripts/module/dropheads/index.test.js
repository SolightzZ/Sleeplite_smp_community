import test from 'node:test';
import assert from 'node:assert/strict';
import { DeathCounter } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/index.js';

test('index re-exports the death counter handler', () => {
   assert.equal(index.DeathCounter, DeathCounter);
});
