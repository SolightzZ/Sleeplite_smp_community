// Behavioral test for module/banPlayers/core/database.js. Run with: node test/unit.js database.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { BanDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { world, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

function resetDb(t) { captureConsole(t); __test.resetWorldState(); __test.advanceTicks(1); }

test('empty world loads as empty; add/get/remove round-trip through BAN_DATA', (t) => {
   resetDb(t);
   BanDatabase.load();
   assert.deepEqual(BanDatabase.getAll(), []);
   assert.equal(BanDatabase.get('Steve'), null);
   BanDatabase.add('Steve', 'Griefing', 3600, 'Admin1');
   const entry = BanDatabase.get('Steve');
   assert.equal(entry.reason, 'Griefing');
   assert.equal(entry.duration, 3600);
   assert.equal(entry.bannedBy, 'Admin1');
   assert.ok(entry.expiresAt > entry.bannedAt);
   assert.ok(JSON.parse(world.getDynamicProperty('BAN_DATA')).Steve);
   assert.equal(BanDatabase.remove('Steve'), true);
   assert.equal(BanDatabase.get('Steve'), null);
   assert.equal(BanDatabase.remove('Steve'), false);
});
test('permanent ban stores expiresAt 0 and never expires', (t) => {
   resetDb(t);
   BanDatabase.add('Perma', 'Cheating', 0, 'Root');
   const e = BanDatabase.get('Perma');
   assert.equal(e.duration, 0);
   assert.equal(e.expiresAt, 0);
   assert.equal(BanDatabase.getAll().length, 1);
});
test('load drops expired entries and rewrites storage', (t) => {
   resetDb(t);
   const now = Math.floor(Date.now() / 1000);
   world.setDynamicProperty('BAN_DATA', JSON.stringify({
      Old: { reason: 'r', duration: 10, expiresAt: now - 100, bannedBy: 'A', bannedAt: now - 1000 },
      New: { reason: 'r', duration: 1000, expiresAt: now + 1000, bannedBy: 'A', bannedAt: now },
   }));
   const data = BanDatabase.load();
   assert.deepEqual(Object.keys(data), ['New']);
   assert.deepEqual(Object.keys(JSON.parse(world.getDynamicProperty('BAN_DATA'))), ['New']);
});
test('corrupt storage loads as empty instead of throwing', (t) => {
   resetDb(t);
   world.setDynamicProperty('BAN_DATA', 'not json{');
   assert.deepEqual(BanDatabase.load(), {});
   world.setDynamicProperty('BAN_DATA', '42');
   assert.deepEqual(BanDatabase.load(), {});
});
