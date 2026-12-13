import test from 'node:test';
import assert from 'node:assert/strict';
import { HudVisibility, makePlayer } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import {
   HUD_ITEM_TEXT,
   getHudTag,
   hasHudTag,
   openHudSettings,
   setHudElement,
} from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting/hud.js';

async function flush(n = 30) {
   for (let i = 0; i < n; i++) await Promise.resolve();
}

test('getHudTag prefixes the element key', () => {
   assert.equal(getHudTag('item_text'), 'hud.item_text');
});

test('hiding an element sets Hide and adds the tag; reset removes it', () => {
   const player = makePlayer({ id: 'hd1' });

   setHudElement(player, HUD_ITEM_TEXT, true);
   assert.equal(hasHudTag(player, HUD_ITEM_TEXT), true);
   assert.equal(player.onScreenDisplay.calls[0].fn, 'setHudVisibility');
   assert.equal(player.onScreenDisplay.calls[0].args[0], HudVisibility.Hide);

   setHudElement(player, HUD_ITEM_TEXT, false);
   assert.equal(hasHudTag(player, HUD_ITEM_TEXT), false);
   assert.equal(player.onScreenDisplay.calls[1].args[0], HudVisibility.Reset);
});

test('an unknown element is ignored', () => {
   const player = makePlayer({ id: 'hd2' });
   setHudElement(player, 'no_such_hud', true);
   assert.equal(player.onScreenDisplay.calls.length, 0);
});

test('the HUD form has four toggles and a cancel is safe', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'hd3' });

   await openHudSettings(player);

   const form = uiMock.__test.shown[0];
   assert.equal(form.titleText, 'HUD Setting');
   assert.equal(form.fields.length, 4);
   assert.ok(form.fields.every((f) => f.type === 'toggle'));
   assert.ok(player.dimension.sounds.some((s) => s.sound === 'block.cartography_table.use'));
});

test('submitted toggles change the matching HUD elements', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: false, formValues: [true, false, true, false] });
   const player = makePlayer({ id: 'hd4' });

   await openHudSettings(player);
   await flush();

   assert.equal(hasHudTag(player, HUD_ITEM_TEXT), true);
   assert.equal(hasHudTag(player, 'status_effects'), false);
   assert.equal(hasHudTag(player, 'tooltips'), true);
   assert.equal(hasHudTag(player, 'touch_controls'), false);
});
