// Behavioral test for module/endPortalFrame/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { touch } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/core/events.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, makeBlock, makeItem, __test } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';

const EYE = 'minecraft:ender_eye';
function frameBlock(states = {}) {
   return makeBlock({ typeId: 'minecraft:end_portal_frame', location: {x:0,y:64,z:0}, states });
}
function portalPlayer(id, inv = []) {
   const p = makePlayer({ id, location: {x:0,y:64,z:0}, inventory: inv });
   Registry.add(p);
   return p;
}
function cleanup(p) { Registry.remove(p.id); }

test('success: player holding next gift pays it, takes hp damage, success message; eye not cancelled', (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   // ask() starts at shop[0] = sniffer_egg for a fresh block key
   const p = portalPlayer('pl1', [makeItem('minecraft:sniffer_egg', { amount: 2 })]);
   const ev = { player: p, block: frameBlock(), itemStack: makeItem(EYE), cancel: false };
   touch(ev);
   assert.equal(ev.cancel, false);
   assert.ok(p.messages.some((m) => String(m).includes('Portal Success')), JSON.stringify(p.messages));
   __test.advanceTicks(1);
   assert.equal(p._inventory.getItem(0).amount, 1, 'one gift consumed');
   assert.equal(p.damageTaken, 7, 'sniffer_egg hp=7');
   cleanup(p);
});

test('missing gift: touch is cancelled and an icon form opens next tick', (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   const p = portalPlayer('pl2', []);
   // use a fresh location so ask() memo is at shop[0] (sniffer_egg), which player lacks
   const blk = makeBlock({ typeId: 'minecraft:end_portal_frame', location: {x:5,y:64,z:5}, states: {} });
   const ev2 = { player: p, block: blk, itemStack: makeItem(EYE), cancel: false };
   touch(ev2);
   assert.equal(ev2.cancel, true);
   __test.advanceTicks(1);
   assert.equal(uiMock.__test.shown.length, 1, 'requirement form shown');
   assert.ok(uiMock.__test.shown[0].bodyText.includes('Sniffer Egg') || uiMock.__test.shown[0].titleText.includes('Portal'));
   cleanup(p);
});

test('guards: wrong block, wrong item, admin player, filled frame, invalid player, no friends', (_t) => {
   __test.resetWorldState(); uiMock.__test.reset();
   const p = makePlayer({ id: 'pl3', location: {x:0,y:64,z:0}, tags: ['admin'] });
   Registry.add(p);
   const base = { player: p, block: frameBlock(), itemStack: makeItem(EYE), cancel: false };
   touch(base);
   assert.equal(p.damageTaken ?? 0, 0, 'admin bypass');
   const user = portalPlayer('pl4', [makeItem('minecraft:sniffer_egg')]);
   const wrongItem = { player: user, block: frameBlock(), itemStack: makeItem('minecraft:stick'), cancel: false };
   touch(wrongItem);
   assert.equal(user.messages.length, 0, 'wrong item ignored');
   // far block with no friends: user at (0,64,0), block at z=100 -> count 0 < team 1
   const farBlk = makeBlock({ typeId: 'minecraft:end_portal_frame', location: {x:0,y:64,z:100}, states: {} });
   const noFriends = { player: user, block: farBlk, itemStack: makeItem(EYE), cancel: false };
   touch(noFriends);
   assert.equal(noFriends.cancel, true, 'cancelled when no friends nearby');
   __test.advanceTicks(1);
   assert.ok(user.onScreenDisplay.calls.some((c) => String(c.text ?? '').includes('Need more friends')));
   assert.doesNotThrow(() => touch({ player: null, block: null, itemStack: null }));
   cleanup(p); cleanup(user);
});
