// Behavioral test for module/customCommands/ui/server-menu.js. Run with: node test/unit.js server-menu.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { showServerMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/ui/server-menu.js';
import { SERVER_LIST } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/data/server-list.js';
import { makePlayer, __test } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import * as adminMock from '../../../../../mock/minecraft-server-admin.js';
import { captureConsole } from '../../../../support.js';

async function flush(n = 6) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { captureConsole(t); __test.resetWorldState(); uiMock.__test.reset(); adminMock.__test.reset(); }

test('menu lists every server + custom button; picking a server asks to confirm', async (t) => {
   setup(t);
   const p = makePlayer({ id: 'tr1' });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   showServerMenu(p);
   await flush();
   assert.ok(uiMock.__test.shown[0].buttons.length === SERVER_LIST.length + 1);
   assert.equal(uiMock.__test.shown[0].buttons[0].text, SERVER_LIST[0].displayName);
   __test.advanceTicks(1);
   await flush();
   assert.equal(uiMock.__test.shown.length, 2, 'confirmation form opened');
   assert.ok(uiMock.__test.shown[1].bodyText.includes(SERVER_LIST[0].ipAddress));
});

test('confirming transfers the player to that server and messages them', async (t) => {
   setup(t);
   const p = makePlayer({ id: 'tr2' });
   uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // Zeqa
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // confirm
   showServerMenu(p);
   await flush();
   __test.advanceTicks(1);
   await flush();
   const calls = adminMock.__test.getCalls().filter((c) => c.fn === 'transferPlayer');
   assert.equal(calls.length, 1);
   assert.equal(calls[0].player, p);
   assert.equal(calls[0].host.hostname, SERVER_LIST[1].ipAddress);
   assert.equal(calls[0].host.port, SERVER_LIST[1].portNumber);
   assert.ok(p.messages.some((m) => String(m).includes(SERVER_LIST[1].ipAddress)));
});

test('back at confirmation returns to the server menu without transferring', async (t) => {
   setup(t);
   const p = makePlayer({ id: 'tr3' });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // back
   uiMock.__test.queueResponse({ canceled: true });                 // reopened menu, closed
   showServerMenu(p);
   await flush();
   __test.advanceTicks(1);
   await flush();
   __test.advanceTicks(1);
   await flush();
   assert.equal(adminMock.__test.getCalls().filter((c) => c.fn === 'transferPlayer').length, 0);
   assert.ok(uiMock.__test.shown.length >= 3, 'menu shown again: ' + uiMock.__test.shown.length);
});

test('custom IP flow: valid input transfers; invalid input is rejected with a message', async (t) => {
   setup(t);
   const p = makePlayer({ id: 'tr4' });
   uiMock.__test.queueResponse({ canceled: false, selection: SERVER_LIST.length }); // custom button
   uiMock.__test.queueResponse({ canceled: false, formValues: ['192.168.1.50', '19133'] });
   uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // confirm
   showServerMenu(p);
   await flush();
   __test.advanceTicks(1);
   await flush();
   __test.advanceTicks(1);
   await flush();
   const calls = adminMock.__test.getCalls().filter((c) => c.fn === 'transferPlayer');
   assert.equal(calls.length, 1);
   assert.equal(calls[0].host.hostname, '192.168.1.50');
   assert.equal(calls[0].host.port, 19133);
   // invalid port
   const p2 = makePlayer({ id: 'tr5' });
   uiMock.__test.queueResponse({ canceled: false, selection: SERVER_LIST.length });
   uiMock.__test.queueResponse({ canceled: false, formValues: ['bad.host', 'notaport'] });
   showServerMenu(p2);
   await flush();
   __test.advanceTicks(1);
   await flush();
   assert.ok(p2.messages.some((m) => String(m).includes('IP')));
   assert.equal(adminMock.__test.getCalls().filter((c) => c.player === p2).length, 0);
});

test('canceled menu and invalid player are no-ops', async (t) => {
   setup(t);
   const p = makePlayer({ id: 'tr6' });
   uiMock.__test.queueResponse({ canceled: true });
   showServerMenu(p);
   await flush();
   assert.equal(uiMock.__test.shown.length, 1);
   assert.doesNotThrow(() => showServerMenu(null));
});
