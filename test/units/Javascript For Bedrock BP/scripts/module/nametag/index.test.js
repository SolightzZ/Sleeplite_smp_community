import test from 'node:test';
import assert from 'node:assert/strict';
import { chatRankItemUse, chatRankPlayerJoin } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/index.js';

test('index re-exports the rank item and join handlers', () => {
   assert.equal(index.chatRankItemUse, chatRankItemUse);
   assert.equal(index.chatRankPlayerJoin, chatRankPlayerJoin);
});
