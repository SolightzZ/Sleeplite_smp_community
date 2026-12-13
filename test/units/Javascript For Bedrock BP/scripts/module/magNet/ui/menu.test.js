import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { showMagnetMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/ui/menu.js';
import { hasMagnetUser, removeMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
async function flush(n=30){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('menu button toggles magnet on/off with correct label', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'mg-m1' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showMagnetMenu(p);
  await flush();
  assert.equal(uiMock.__test.shown[0].buttons[0].text.includes('Magnet : OFF'), true);
  assert.equal(hasMagnetUser('mg-m1'), true);
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showMagnetMenu(p);
  await flush();
  assert.equal(hasMagnetUser('mg-m1'), false);
  uiMock.__test.queueResponse({ canceled: true });
  showMagnetMenu(p);
  await flush();
  assert.equal(hasMagnetUser('mg-m1'), false);
  showMagnetMenu(null);
  removeMagnetUser('mg-m1');
});
