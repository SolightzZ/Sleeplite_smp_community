// Behavioral test for module/cam/ui/menu.js. Run with: node test/unit.js menu.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { showCamMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/cam/ui/menu.js';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';

test('showCamMenu plays a click, shows the coming-soon form, ignores missing source', async () => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const p = makePlayer({ id: 'cam1' });
   showCamMenu({ source: p });
   assert.ok(p.dimension.sounds.some((s) => s.sound === 'ui.hardcore_enable'));
   await Promise.resolve();
   const shown = uiMock.__test.shown;
   assert.equal(shown.length, 1);
   assert.ok(shown[0].titleText.includes('FreeCam'));
   assert.ok(shown[0].fields.some((f) => f.type === 'header' && f.text.includes('Coming soon')));
   assert.equal(shown[0].buttons.length, 0);
   assert.doesNotThrow(() => showCamMenu({}));
   assert.doesNotThrow(() => showCamMenu({ source: null }));
});
