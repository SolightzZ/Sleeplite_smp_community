// Behavioral test for module/banPlayers/ui/menu.js. Run with: node test/unit.js menu.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { openBanMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/ui/menu.js';
import { BanDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import * as uiMock from '../../../../../../../test/units/mock/minecraft-server-ui.js';
import * as adminMock from '../../../../../../../test/units/mock/minecraft-server-admin.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

function setup(t) {
   captureConsole(t);
   __test.resetWorldState();
   uiMock.__test.reset();
   adminMock.__test.reset();
}
function cleanup(p) { if (p) Registry.remove(p.id); }

test('non-admin menu has only the banlist button and opens the banlist form', async (t) => {
   setup(t);
   const user = makePlayer({ id: 'm-u1', name: 'User1' });
   cleanup(user);
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // main -> banlist (only button)
   uiMock.__test.queueResponse({ canceled: true });                 // banlist form close
   await openBanMenu({ source: user });
   const shown = uiMock.__test.shown;
   assert.equal(shown[0].buttons.length, 1);
   assert.ok(shown[0].buttons[0].text.includes('รายชื่อ'));
   assert.equal(shown.length, 2, 'banlist sub-form opened');
   assert.ok(shown[1].bodyText.includes('ไม่มีรายชื่อ'));
});

test('admin ban flow: dropdown online target, manual name fallback, reason preset + extra', async (t) => {
   setup(t);
   const admin = makePlayer({ id: 'm-a1', name: 'Admin1', tags: ['admin'] });
   const victim = makePlayer({ id: 'm-v1', name: 'Victim1' });
   Registry.add(admin); Registry.add(victim);
   __test.worldPlayers.push(admin, victim);
   // main menu -> ban form. Online dropdown exists (Victim1), so values are:
   // [onlineIndex, manualName, duration, reasonIndex, extra]
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0, '', '1h', 0, 'custom note'] });
   await openBanMenu({ source: admin });
   const entry = BanDatabase.get('Victim1');
   assert.ok(entry, 'ban stored');
   assert.equal(entry.duration, 3600);
   assert.match(entry.reason, /custom note/);
   assert.match(entry.reason, /:/);
   assert.ok(admin.messages.some((m) => String(m).includes('Victim1')));
   __test.advanceTicks(1);
   assert.ok(adminMock.__test.getCalls().some((c) => c.player === victim));
   Registry.remove(admin.id); Registry.remove(victim.id);
   __test.worldPlayers.length = 0;
});

test('admin ban flow rejects an invalid name and a bad duration', async (t) => {
   setup(t);
   const admin = makePlayer({ id: 'm-a2', name: 'Admin2', tags: ['admin'] });
   Registry.add(admin);
   __test.worldPlayers.push(admin);
   // no online non-admin targets -> no dropdown, values are [manualName, duration, reasonIndex, extra]
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: false, formValues: ['x', '1h', 0, ''] });
   await openBanMenu({ source: admin });
   assert.equal(BanDatabase.get('x'), null);
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: false, formValues: ['Victim2', 'nope', 0, ''] });
   await openBanMenu({ source: admin });
   assert.equal(BanDatabase.get('Victim2'), null);
   Registry.remove(admin.id);
   __test.worldPlayers.length = 0;
});

test('unban flow needs dropdown index + confirm; canceled confirm keeps the ban', async (t) => {
   setup(t);
   const admin = makePlayer({ id: 'm-a3', name: 'Admin3', tags: ['admin'] });
   BanDatabase.add('Victim3', 'r', 0, 'Admin3');
   // cancel at confirm
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0] });
   uiMock.__test.queueResponse({ canceled: true });
   await openBanMenu({ source: admin });
   assert.ok(BanDatabase.get('Victim3'), 'still banned after cancel');
   // confirm with selection 0
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0] });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   await openBanMenu({ source: admin });
   assert.equal(BanDatabase.get('Victim3'), null);
});

test('kick flow kicks the selected online player with preset+extra reason', async (t) => {
   setup(t);
   const admin = makePlayer({ id: 'm-a4', name: 'Admin4', tags: ['admin'] });
   const victim = makePlayer({ id: 'm-v4', name: 'Victim4' });
   Registry.add(admin); Registry.add(victim);
   __test.worldPlayers.push(admin, victim);
   uiMock.__test.queueResponse({ canceled: false, selection: 2 });
   uiMock.__test.queueResponse({ canceled: false, formValues: [0, 0, ''] });
   await openBanMenu({ source: admin });
   assert.ok(victim.messages.some((m) => String(m).includes('เชิญออกจาก')));
   __test.advanceTicks(1);
   assert.ok(adminMock.__test.getCalls().some((c) => c.player === victim));
   Registry.remove(admin.id); Registry.remove(victim.id);
   __test.worldPlayers.length = 0;
});

test('invalid/canceled flows are ignored without throwing', async (t) => {
   setup(t);
   assert.doesNotThrow(() => openBanMenu({ source: null }));
   const ghost = { isValid: false, name: 'Ghost', sendMessage() {} };
   await openBanMenu({ source: ghost });
   const user = makePlayer({ id: 'm-u9', name: 'User9' });
   uiMock.__test.queueResponse({ canceled: true });
   await openBanMenu({ source: user });
   assert.equal(uiMock.__test.shown.length, 1, 'only the main menu opened');
});
