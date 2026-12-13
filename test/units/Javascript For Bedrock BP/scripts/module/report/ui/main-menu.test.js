import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { showMenuReport } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/main-menu.js';
async function flush(n=40){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('menu buttons: 3 for player, +Admin for admin; selection 0 opens patch note', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'rm1' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: true });
  showMenuReport(p);
  await flush();
  assert.equal(uiMock.__test.shown[0].buttons.length, 3);
  assert.ok(uiMock.__test.shown.length >= 2);
  uiMock.__test.reset();
  const admin = makePlayer({ id: 'rm2', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: true });
  showMenuReport({ source: admin });
  await flush();
  assert.equal(uiMock.__test.shown[0].buttons.length, 4);
  uiMock.__test.reset();
  showMenuReport(null);
  await flush();
  assert.equal(uiMock.__test.shown.length, 0);
});
