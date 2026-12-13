import test from 'node:test';
import assert from 'node:assert/strict';
import { touch } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/index.js';

test('index re-exports the touch handler', () => {
   assert.equal(index.touch, touch);
});
