// Behavioral test for module/banPlayers/commands/ban-command.js. Run with: node test/unit.js ban-command.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerBanCommands } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/commands/ban-command.js';
import { BanDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, __test, CustomCommandStatus } from '../../../../../../../test/units/mock/minecraft-server.js';
import * as adminMock from '../../../../../../../test/units/mock/minecraft-server-admin.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

function registerAll() {
   const cmds = new Map();
   registerBanCommands({ customCommandRegistry: { registerCommand(def, cb) { cmds.set(def.name, cb); } } });
   return cmds;
}
function setup(t) {
   captureConsole(t);
   __test.resetWorldState();
   adminMock.__test.reset();
   const admin = makePlayer({ id: 'c-admin', name: 'Admin1', tags: ['admin'] });
   Registry.add(admin);
   __test.worldPlayers.push(admin);
   return admin;
}
const asAdmin = (p) => ({ sourceEntity: p });
const asUser = (p) => ({ sourceEntity: p });

test('registers 4 commands and refuses non-admins everywhere', (t) => {
   const admin = setup(t);
   const cmds = registerAll();
   assert.deepEqual([...cmds.keys()].sort(), ['addon:ban', 'addon:banlist', 'addon:kick', 'addon:unban']);
   const user = makePlayer({ id: 'c-u1', name: 'User1' });
   for (const cb of cmds.values()) {
      const res = cb(asUser(user));
      assert.equal(res.status, CustomCommandStatus.Failure);
      assert.match(res.message, /ไม่มีสิทธิ์/);
   }
   Registry.remove(admin.id);
});

test('addon:ban with default/parsed duration bans, rejects bad duration and admin target', (t) => {
   const admin = setup(t);
   const cmds = registerAll();
   const target = makePlayer({ id: 'c-t1', name: 'Target1' });
   Registry.add(target);
   __test.worldPlayers.push(target);
   assert.equal(BanDatabase.get('Target1'), null);
   // default duration + default reason (empty strings)
   let res = cmds.get('addon:ban')(asAdmin(admin), [target], '', '');
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.equal(BanDatabase.get('Target1').duration, 3 * 3600);
   cmds.get('addon:unban')(asAdmin(admin), 'Target1');
   res = cmds.get('addon:ban')(asAdmin(admin), [target], '7d', 'Griefing');
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.equal(BanDatabase.get('Target1').duration, 7 * 86400);
   assert.equal(BanDatabase.get('Target1').reason, 'Griefing');
   cmds.get('addon:unban')(asAdmin(admin), 'Target1');
   res = cmds.get('addon:ban')(asAdmin(admin), [target], 'nope', 'r');
   assert.equal(res.status, CustomCommandStatus.Failure);
   assert.equal(BanDatabase.get('Target1'), null);
   const otherAdmin = makePlayer({ id: 'c-a2', name: 'Mod1', tags: ['admin'] });
   res = cmds.get('addon:ban')(asAdmin(admin), [otherAdmin], '1h', 'r');
   assert.equal(res.status, CustomCommandStatus.Failure);
   assert.equal(BanDatabase.get('Mod1'), null);
   res = cmds.get('addon:ban')(asAdmin(admin), [], '1h', 'r');
   assert.equal(res.status, CustomCommandStatus.Failure);
   Registry.remove(admin.id); Registry.remove(target.id);
   __test.worldPlayers.length = 0;
});

test('addon:unban, addon:kick and addon:banlist behave end to end', (t) => {
   const admin = setup(t);
   const cmds = registerAll();
   const target = makePlayer({ id: 'c-t2', name: 'Target2' });
   Registry.add(target);
   __test.worldPlayers.push(target);
   // banlist empty
   let res = cmds.get('addon:banlist')(asAdmin(admin));
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.ok(admin.messages.some((m) => String(m).includes('ไม่พบข้อมูล')));
   // kick with explicit reason
   res = cmds.get('addon:kick')(asAdmin(admin), [target], 'Lag / Performance');
   assert.equal(res.status, CustomCommandStatus.Success);
   __test.advanceTicks(1);
   assert.ok(adminMock.__test.getCalls().some((c) => c.fn === 'kickPlayer' && c.player === target && c.reason === 'Lag / Performance'));
   // ban then banlist shows it, unban removes it
   cmds.get('addon:ban')(asAdmin(admin), [target], 'perm', 'Cheating');
   res = cmds.get('addon:banlist')(asAdmin(admin));
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.ok(admin.messages.some((m) => String(m).includes('Target2')));
   res = cmds.get('addon:unban')(asAdmin(admin), '');
   assert.equal(res.status, CustomCommandStatus.Failure);
   res = cmds.get('addon:unban')(asAdmin(admin), 'Target2');
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.equal(BanDatabase.get('Target2'), null);
   res = cmds.get('addon:banlist')(asAdmin(admin));
   assert.equal(res.status, CustomCommandStatus.Success);
   Registry.remove(admin.id); Registry.remove(target.id);
   __test.worldPlayers.length = 0;
});
