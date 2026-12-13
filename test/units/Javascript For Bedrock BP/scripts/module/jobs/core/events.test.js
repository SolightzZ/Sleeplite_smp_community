import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { onJobItemUse, onJobPlayerLeave } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/events.js';
import {
   amountMap,
   ownerNotifyMap,
   playerJobMap,
   selectedMap,
} from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';

test('using the job item opens the main menu for a valid player', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const player = makePlayer({ id: 'je1' });

   onJobItemUse({ source: player });
   // showMainMenu runs immediately; showForm runs on the next tick(s)
   for (let i = 0; i < 3; i++) {
      __test.advanceTicks(1);
      for (let j = 0; j < 20; j++) await Promise.resolve();
   }

   assert.equal(uiMock.__test.shown.length, 1);
   assert.equal(uiMock.__test.shown[0].titleText, 'Job Delivery | ระบบจัดส่งงาน');
});

test('using the job item without a valid player does nothing', (_t) => {
   uiMock.__test.reset();
   onJobItemUse({});
   onJobItemUse({ source: null });
   onJobItemUse({ source: makePlayer({ id: 'je2', isValid: false }) });
   assert.equal(uiMock.__test.shown.length, 0);
});

test('a leaving player is cleared from every per-player map', () => {
   const id = 'je3';
   amountMap.set(id, 1);
   selectedMap.set(id, 'job-1');
   playerJobMap.set(id, 'job-1');
   ownerNotifyMap.set(id, new Set(['job-1']));

   onJobPlayerLeave(id);

   assert.equal(amountMap.has(id), false);
   assert.equal(selectedMap.has(id), false);
   assert.equal(playerJobMap.has(id), false);
   assert.equal(ownerNotifyMap.has(id), false);
});
