import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
import { setting_main } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting.js';
async function flush(n=50){ for(let i=0;i<n;i++) await Promise.resolve(); }
async function drive(rounds=3){ for(let i=0;i<rounds;i++){ __test.advanceTicks(1); await flush(); } }
test('setting_main opens Settings menu (2 buttons + label); cancel is safe', async () => {
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: true });
  const p = makePlayer({ id: 'set1' });
  setting_main({ source: p });
  await drive();
  assert.ok(uiMock.__test.shown.length >= 1);
  assert.equal(uiMock.__test.shown[0].buttons.length, 2);
});
test('server settings toggles apply gameRules + sidebar display slots; HUD path cancels safely', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'set2', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, formValues: [true, true, true, false] });
  uiMock.__test.queueResponse({ canceled: true });
  setting_main({ source: p });
  await drive();
  assert.equal(world.gameRules.showCoordinates, true);
  assert.equal(world.gameRules.showDaysPlayed, true);
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  uiMock.__test.queueResponse({ canceled: true });
  setting_main({ source: p });
  await drive();
  assert.ok(uiMock.__test.shown.length >= 1);
});
test('server settings blocked for non-admin', async () => {
  uiMock.__test.reset();
  world.gameRules.showCoordinates = false;
  world.gameRules.showDaysPlayed = false;
  const p = makePlayer({ id: 'set3' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  setting_main({ source: p });
  await drive();
  assert.equal(world.gameRules.showCoordinates, false);
  assert.equal(world.gameRules.showDaysPlayed, false);
  assert.ok(p.messages.some((m) => String(m).includes('แอดมิน')));
});
