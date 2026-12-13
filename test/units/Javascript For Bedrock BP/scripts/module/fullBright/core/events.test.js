import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { FullBrightUseItem, onLeaveFullBright, onPlayerSpawnFullBright } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/core/events.js';
async function flush(n=20) { for (let i=0;i<n;i++) await Promise.resolve(); }
async function drive(rounds=3) { for (let i=0;i<rounds;i++) { __test.advanceTicks(1); await flush(); } }
test('use item opens menu for valid player only', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'fbe1' });
  uiMock.__test.queueResponse({ canceled: true });
  FullBrightUseItem({ source: p });
  await drive();
  assert.equal(uiMock.__test.shown.length, 1);
  uiMock.__test.reset();
  FullBrightUseItem({ source: null });
  FullBrightUseItem({});
  await flush();
  assert.equal(uiMock.__test.shown.length, 0);
});
test('leave/spawn reset bright state', () => {
  const p = makePlayer({ id: 'fbe2' });
  p.addTag('bright'); p.addEffect('night_vision', 100);
  onPlayerSpawnFullBright({ player: p });
  assert.equal(p.hasTag('bright'), false);
  p.addTag('bright'); p.addEffect('night_vision', 100);
  onLeaveFullBright({ player: p });
  assert.equal(p.hasTag('bright'), false);
  assert.equal(p.hasEffect('night_vision'), false);
});
