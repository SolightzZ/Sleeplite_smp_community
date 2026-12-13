import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import { registerBanCommands } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/commands/ban-command.js';
import { BanDatabase } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js';
import { onPlayerJoinCheckBan, openBanMenu } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/index.js';

async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }

test('index re-exports the ban API (menu opener is the lazy core wrapper)', () => {
   assert.equal(index.registerBanCommands, registerBanCommands);
   assert.equal(index.BanDatabase, BanDatabase);
   assert.equal(index.onPlayerJoinCheckBan, onPlayerJoinCheckBan);
   assert.equal(index.openBanMenu, openBanMenu);
});

test('index openBanMenu lazily loads the menu and shows its form', async () => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const p = makePlayer({ id: 'ban-idx' });
   index.openBanMenu({ source: p });
   for (let i = 0; i < 3; i++) { __test.advanceTicks(1); await flush(); }
   assert.equal(uiMock.__test.shown.length, 1);
   assert.ok(uiMock.__test.shown[0].titleText.includes('Ban'));
});
