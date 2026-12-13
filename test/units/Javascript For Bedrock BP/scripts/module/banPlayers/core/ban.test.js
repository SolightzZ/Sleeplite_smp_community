// Behavioral test for module/banPlayers/core/ban.js. Run with: node test/unit.js ban.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { banPlayer, unbanPlayer, checkBanOnJoin, getBanList, kickAndNotify } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/ban.js';
import { BanDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import * as adminMock from '../../../../../../../test/units/mock/minecraft-server-admin.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

function resetDb(t) { captureConsole(t); __test.resetWorldState(); adminMock.__test.reset(); }

function setup(t) {
   resetDb(t);
   const admin = makePlayer({ id: 'b-admin', name: 'Admin1', tags: ['admin'] });
   Registry.add(admin);
   __test.worldPlayers.push(admin);
   return admin;
}
function cleanup(admin, extra = []) {
   adminMock.__test.reset();
   Registry.remove(admin.id);
   __test.worldPlayers.length = 0;
   for (const p of extra) Registry.remove(p.id);
}

test('banPlayer stores the ban, confirms to admin, and an online target is kicked next tick', (t) => {
   const admin = setup(t);
   const target = makePlayer({ id: 'b-t1', name: 'Griefer' });
   Registry.add(target);
   __test.worldPlayers.push(target);
   const res = banPlayer('Griefer', 'Griefing', 3600, admin);
   assert.equal(res.ok, true);
   assert.equal(BanDatabase.get('Griefer').reason, 'Griefing');
   assert.ok(admin.messages.some((m) => String(m).includes('แบนผู้เล่น Griefer')));
   assert.ok(target.messages.some((m) => String(m).includes('ถูกแบน')));
   __test.advanceTicks(1);
   const kicks = adminMock.__test.getCalls().filter((c) => c.fn === 'kickPlayer');
   assert.equal(kicks.length, 1);
   assert.equal(kicks[0].player, target);
   assert.equal(kicks[0].reason, 'Griefing');
   cleanup(admin, [target]);
});

test('banPlayer rejects self, admin target, duplicate and invalid admin', (t) => {
   const admin = setup(t);
   assert.equal(banPlayer('Admin1', 'x', 10, admin).ok, false);
   assert.match(banPlayer('Admin1', 'x', 10, admin).message, /ตัวเอง/);
   const otherAdmin = makePlayer({ id: 'b-admin2', name: 'Mod1', tags: ['admin'] });
   Registry.add(otherAdmin);
   assert.equal(banPlayer('Mod1', 'x', 10, admin).ok, false);
   assert.equal(BanDatabase.get('Mod1'), null);
   assert.equal(banPlayer('Griefer', 'r', 10, admin).ok, true);
   const dup = banPlayer('Griefer', 'r', 10, admin);
   assert.equal(dup.ok, false);
   assert.match(dup.message, /ถูกแบนอยู่แล้ว/);
   assert.deepEqual(banPlayer('X', 'r', 10, null), { ok: false, message: 'Invalid admin' });
   assert.deepEqual(banPlayer('X', 'r', 10, { isValid: false }), { ok: false, message: 'Invalid admin' });
   cleanup(admin, [otherAdmin]);
});

test('unbanPlayer removes a ban and reports a missing one', (t) => {
   const admin = setup(t);
   BanDatabase.add('Griefer', 'r', 100, 'Admin1');
   assert.equal(unbanPlayer('Griefer', admin).ok, true);
   assert.equal(BanDatabase.get('Griefer'), null);
   assert.ok(admin.messages.some((m) => String(m).includes('ปลดแบน')));
   assert.equal(unbanPlayer('Griefer', admin).ok, false);
   assert.match(unbanPlayer('Griefer', admin).message, /ไม่พบประวัติ/);
   cleanup(admin);
});

test('checkBanOnJoin: banned player gets the message and kick; clean/expired pass', (t) => {
   const admin = setup(t);
   const banned = makePlayer({ id: 'b-p1', name: 'Banned1' });
   BanDatabase.add('Banned1', 'Cheating / Hacking', 0, 'Admin1');
   assert.equal(checkBanOnJoin(banned), true);
   assert.ok(banned.messages.some((m) => String(m).includes('Cheating / Hacking')));
   __test.advanceTicks(1);
   assert.ok(adminMock.__test.getCalls().some((c) => c.fn === 'kickPlayer' && c.player === banned));
   const clean = makePlayer({ id: 'b-p2', name: 'Clean1' });
   assert.equal(checkBanOnJoin(clean), false);
   assert.equal(adminMock.__test.getCalls().filter((c) => c.player === clean).length, 0);
   cleanup(admin);
});

test('kickAndNotify messages the player then kicks on the next tick', (t) => {
   const admin = setup(t);
   const target = makePlayer({ id: 'b-p3', name: 'AfkGuy' });
   assert.equal(kickAndNotify(target, 'AFK Too Long', 'Admin1'), true);
   assert.ok(target.messages.some((m) => String(m).includes('AFK Too Long')));
   __test.advanceTicks(1);
   assert.ok(adminMock.__test.getCalls().some((c) => c.fn === 'kickPlayer' && c.player === target));
   assert.equal(kickAndNotify(null, 'r', 'a'), false);
   cleanup(admin);
});

test('getBanList mirrors the database cache', (t) => {
   const admin = setup(t);
   BanDatabase.add('One', 'r', 0, 'Admin1');
   BanDatabase.add('Two', 'r', 100, 'Admin1');
   assert.deepEqual(getBanList().map((b) => b.name).sort(), ['One', 'Two']);
   cleanup(admin);
});
