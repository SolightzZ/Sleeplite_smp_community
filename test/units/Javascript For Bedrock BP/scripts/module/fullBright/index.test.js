import test from 'node:test';
import assert from 'node:assert/strict';
import { FullBrightUseItem, onLeaveFullBright, onPlayerSpawnFullBright } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/index.js';

test('index re-exports the full-bright event handlers', () => {
   assert.equal(index.FullBrightUseItem, FullBrightUseItem);
   assert.equal(index.onLeaveFullBright, onLeaveFullBright);
   assert.equal(index.onPlayerSpawnFullBright, onPlayerSpawnFullBright);
});
