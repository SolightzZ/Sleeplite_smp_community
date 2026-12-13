// Behavioral test for module/nametag/core/tag-manager.js. Run with: node test/unit.js tag-manager.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getOwnedRanks, getActiveRank, setActiveRank, addRank, removeRanks, renameRank, getAllServerRanks } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/tag-manager.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer } from '../../../../../mock/minecraft-server.js';

test('owned/active read rank:/active: tags; invalid player -> []/null', () => {
   const p = makePlayer({ id: 'tm1', tags: ['rank:VIP', 'active:VIP', 'rank:GOLD', 'other'] });
   assert.deepEqual(getOwnedRanks(p), ['VIP', 'GOLD']);
   assert.equal(getActiveRank(p), 'VIP');
   assert.deepEqual(getOwnedRanks(null), []);
   assert.equal(getActiveRank(null), null);
   const none = makePlayer({ id: 'tm2' });
   assert.equal(getActiveRank(none), null);
});
test('setActiveRank replaces the old active tag; null clears it', () => {
   const p = makePlayer({ id: 'tm3', tags: ['active:VIP', 'misc'] });
   assert.equal(setActiveRank(p, 'GOLD'), true);
   assert.equal(p.hasTag('active:GOLD'), true);
   assert.equal(p.hasTag('active:VIP'), false);
   assert.equal(setActiveRank(p, null), true);
   assert.equal(getActiveRank(p), null);
   assert.equal(setActiveRank(null, 'X'), false);
});
test('addRank grants + activates, is idempotent, rejects bad input', () => {
   const p = makePlayer({ id: 'tm4' });
   assert.equal(addRank(p, 'VIP'), true);
   assert.equal(p.hasTag('rank:VIP'), true);
   assert.equal(getActiveRank(p), 'VIP');
   assert.equal(addRank(p, 'VIP'), true);
   assert.equal(getOwnedRanks(p).length, 1);
   assert.equal(addRank(p, ''), false);
   assert.equal(addRank(null, 'VIP'), false);
});
test('removeRanks removes tags and auto-activates the single remaining rank / clears at zero', () => {
   const p = makePlayer({ id: 'tm5', tags: ['rank:VIP', 'rank:GOLD', 'active:GOLD'] });
   assert.equal(removeRanks(p, ['GOLD']), true);
   assert.deepEqual(getOwnedRanks(p), ['VIP']);
   assert.equal(getActiveRank(p), 'VIP', 'sole remaining auto-activated');
   assert.equal(removeRanks(p, ['VIP']), true);
   assert.equal(getActiveRank(p), null);
   assert.equal(removeRanks(p, []), false);
   assert.equal(removeRanks(p, 'VIP'), false);
});
test('renameRank keeps active status; inactive rename does not steal active', () => {
   const p = makePlayer({ id: 'tm6', tags: ['rank:VIP', 'rank:GOLD', 'active:VIP'] });
   assert.equal(renameRank(p, 'VIP', 'HL'), true);
   assert.deepEqual(getOwnedRanks(p).sort(), ['GOLD', 'HL']);
   assert.equal(getActiveRank(p), 'HL');
   assert.equal(renameRank(p, 'GOLD', 'SILVER'), true);
   assert.equal(getActiveRank(p), 'HL', 'active untouched when renaming inactive');
   assert.equal(renameRank(p, 'X', 'X'), false);
   assert.equal(renameRank(p, '', 'Y'), false);
});
test('getAllServerRanks unions online players ranks, sorted', () => {
   const a = makePlayer({ id: 'tm7', tags: ['rank:VIP', 'rank:GOLD'] });
   const b = makePlayer({ id: 'tm8', tags: ['rank:GOLD', 'rank:ADMIN'] });
   Registry.add(a); Registry.add(b);
   assert.deepEqual(getAllServerRanks().filter((r) => ['VIP','GOLD','ADMIN'].includes(r)), ['ADMIN','GOLD','VIP']);
   Registry.remove(a.id); Registry.remove(b.id);
});
test('addRank/renameRank reject rank names over MAX_RANK_LENGTH', () => {
   const p = makePlayer({ id: 'tm9', tags: ['rank:VIP'] });
   assert.equal(addRank(p, 'x'.repeat(33)), false);
   assert.deepEqual(getOwnedRanks(p), ['VIP']);
   assert.equal(addRank(p, 'y'.repeat(32)), true);
   assert.equal(renameRank(p, 'VIP', 'z'.repeat(33)), false);
   assert.deepEqual(getOwnedRanks(p).sort(), ['VIP', 'y'.repeat(32)]);
});
