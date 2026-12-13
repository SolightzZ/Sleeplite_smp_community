import test from 'node:test';
import assert from 'node:assert/strict';
import { gravestone_main } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/events.js';
import { onGravestoneInteract } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/interact.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/index.js';

test('index re-exports the grave events and interaction handler', () => {
   assert.equal(index.gravestone_main, gravestone_main);
   assert.equal(index.onGravestoneInteract, onGravestoneInteract);
});
