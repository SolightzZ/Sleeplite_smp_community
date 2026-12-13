import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { showMainMenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ui/menu.js';
async function flush(n = 50) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive() { __test.advanceTicks(1); await flush(); }
test('main menu shows 5 buttons; selection 3 opens the view-jobs form', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-menu1', name: 'MenuP' });
  uiMock.__test.queueResponse({ canceled: false, selection: 3 });
  uiMock.__test.queueResponse({ canceled: true });
  showMainMenu(p); await flush(); await drive(); await drive();
  assert.equal(uiMock.__test.shown[0].buttons.length, 5);
  assert.equal(uiMock.__test.shown[0].titleText.includes('Job'), true);
  assert.equal(uiMock.__test.shown.length, 2, 'view form opened after selection 3');
  assert.equal(uiMock.__test.shown[1].titleText, 'งานจัดส่งที่พร้อมรับ');
  assert.ok(String(uiMock.__test.shown[1].bodyText).includes('ไม่มีงานจัดส่ง'), 'empty state body');
});
test('canceled menu opens nothing else; invalid player shows no form', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  showMainMenu(null); await flush();
  assert.equal(uiMock.__test.shown.length, 0);
  const p = makePlayer({ id: 'jb-menu2', name: 'CancelP' });
  uiMock.__test.queueResponse({ canceled: true });
  showMainMenu(p); await flush(); await drive();
  assert.equal(uiMock.__test.shown.length, 1, 'only the main menu');
});
