import test from 'node:test';
import assert from 'node:assert/strict';
import { DisplaySlotId, makePlayer, world } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import { openServerSettings } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting/server.js';

async function flush(n = 30) {
   for (let i = 0; i < n; i++) await Promise.resolve();
}

test('a non-admin is refused before any form opens', async (_t) => {
   uiMock.__test.reset();
   const player = makePlayer({ id: 'sv1' });

   await openServerSettings(player);

   assert.equal(uiMock.__test.shown.length, 0);
   assert.ok(player.messages.some((m) => String(m).includes('แอดมิน')));
});

test('an admin sees the server form with four toggles', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'sv2', tags: ['owner'] });

   await openServerSettings(player);

   const form = uiMock.__test.shown[0];
   assert.equal(form.titleText, 'Server Setting');
   assert.equal(form.fields.length, 4);
   assert.ok(form.fields.every((f) => f.type === 'toggle'));
   assert.ok(player.dimension.sounds.some((s) => s.sound === 'block.smithing_table.use'));
});

test('submitted values update game rules and sidebar/below-name slots', async (_t) => {
   uiMock.__test.reset();
   world.gameRules.showCoordinates = false;
   world.gameRules.showDaysPlayed = false;
   uiMock.__test.queueResponse({ canceled: false, formValues: [true, true, true, false] });
   const player = makePlayer({ id: 'sv3', tags: ['admin'] });

   await openServerSettings(player);
   await flush();

   assert.equal(world.gameRules.showCoordinates, true);
   assert.equal(world.gameRules.showDaysPlayed, true);
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.Sidebar).objective.id, 'Deaths');
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.BelowName), undefined);
});

test('losing admin while the form is open blocks the commit', async (_t) => {
   uiMock.__test.reset();
   world.gameRules.showCoordinates = false;
   uiMock.__test.queueResponse({ canceled: false, formValues: [true, true, true, true] });
   const player = makePlayer({ id: 'sv4', tags: ['admin'] });

   const pending = openServerSettings(player);
   player.removeTag('admin');
   await pending;
   await flush();

   assert.equal(world.gameRules.showCoordinates, false);
   assert.ok(player.messages.some((m) => String(m).includes('แอดมิน')));
});
