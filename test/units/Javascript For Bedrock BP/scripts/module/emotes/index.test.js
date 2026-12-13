import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../mock/minecraft-server-ui.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/index.js';

async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function driveTicks(rounds = 3) {
   for (let i = 0; i < rounds; i++) { __test.advanceTicks(1); await flush(); }
}

test('index showMenuEmote shows its form (static import)', async () => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const p = makePlayer({ id: 'em-idx' });
   index.showMenuEmote({ source: p });
   await driveTicks();
   assert.equal(uiMock.__test.shown.length, 1);
   assert.ok(uiMock.__test.shown[0].titleText.includes('Emote'));
});

test('index showMenuEmote without a valid source shows nothing', async () => {
   uiMock.__test.reset();
   index.showMenuEmote({});
   await driveTicks();
   assert.equal(uiMock.__test.shown.length, 0);
});
