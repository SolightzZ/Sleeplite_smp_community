import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/cam/index.js';

async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive(rounds = 3) {
   for (let i = 0; i < rounds; i++) { __test.advanceTicks(1); await flush(); }
}

test('index showCamMenu lazily loads the menu and shows its form', async () => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const p = makePlayer({ id: 'cam-idx' });
   index.showCamMenu({ source: p });
   await drive();
   assert.equal(uiMock.__test.shown.length, 1);
});

test('index showCamMenu with no source shows nothing', async () => {
   uiMock.__test.reset();
   index.showCamMenu({});
   await drive();
   assert.equal(uiMock.__test.shown.length, 0);
});
