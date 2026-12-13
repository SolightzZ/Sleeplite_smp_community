import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlayerDimensionChange } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/index.js';

test('index re-exports the dimension change handler', () => {
   assert.equal(index.handlePlayerDimensionChange, handlePlayerDimensionChange);
});
