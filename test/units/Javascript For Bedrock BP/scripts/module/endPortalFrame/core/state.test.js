// Behavioral test for module/endPortalFrame/core/state.js. Run with: node test/unit.js state.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { ask, forget } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/core/state.js';
import { shop } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/config.js';
import { makeBlock } from '../../../../../mock/minecraft-server.js';

function frame(x, y, z) {
   return makeBlock({ typeId: 'minecraft:end_portal_frame', location: {x,y,z} });
}
test('ask cycles shop gifts in order per block and memoizes the gift', () => {
   forget(frame(0,0,0));
   const a = ask(frame(1,64,1));
   assert.deepEqual(a, { id: shop[0].id, hp: shop[0].hp });
   assert.equal(ask(frame(1,64,1)), a, 'same cached object');
   const b = ask(frame(2,64,2));
   assert.equal(b.id, shop[1].id);
   assert.equal(b.hp, shop[1].hp);
});
test('forget removes the memo; next ask rotates to the following gift', () => {
   const blk = frame(9,64,9);
   ask(blk);
   forget(blk);
   const second = ask(blk);
   assert.notEqual(second.id, shop[0].id);
   assert.ok(shop.some((s) => s.id === second.id));
   assert.equal(ask(blk), second);
   forget(blk);
});
test('ask on invalid/missing block returns the first gift without memoizing/crashing', () => {
   assert.equal(ask(null).id, shop[0].id);
   assert.equal(ask(undefined).id, shop[0].id);
   assert.equal(ask({ isValid: false }).id, shop[0].id);
   assert.doesNotThrow(() => forget(null));
});
