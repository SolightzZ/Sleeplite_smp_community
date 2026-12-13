import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import { openSettingsMenu } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting/menu.js';

async function flush(n = 30) {
   for (let i = 0; i < n; i++) await Promise.resolve();
}

test('the main menu shows two buttons and a footer; cancel is safe', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'sm1' });

   await openSettingsMenu(player);

   const form = uiMock.__test.shown[0];
   assert.equal(form.titleText, 'Settings');
   assert.deepEqual(form.buttons.map((b) => b.text), ['Server Settings', 'HUD Settings']);
   assert.ok(form.fields.some((f) => f.type === 'label' && f.text.includes('Sleeplite')));
   assert.ok(player.dimension.sounds.some((s) => s.sound === 'block.loom.use'));
});

test('a non-admin who picks Server Settings gets a refusal message', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   const player = makePlayer({ id: 'sm2' });

   await openSettingsMenu(player);
   await flush();

   assert.equal(uiMock.__test.shown.length, 1);
   assert.ok(player.messages.some((m) => String(m).includes('แอดมิน')));
   assert.ok(player.dimension.sounds.some((s) => s.sound === 'block.false_permissions'));
});

test('an admin who picks Server Settings opens the server form', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: false, selection: 0 });
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'sm3', tags: ['admin'] });

   await openSettingsMenu(player);
   await flush();

   assert.equal(uiMock.__test.shown.length, 2);
   assert.equal(uiMock.__test.shown[1].titleText, 'Server Setting');
});

test('HUD Settings opens the HUD form', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: false, selection: 1 });
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'sm4' });

   await openSettingsMenu(player);
   await flush();

   assert.equal(uiMock.__test.shown.length, 2);
   assert.equal(uiMock.__test.shown[1].titleText, 'HUD Setting');
});
