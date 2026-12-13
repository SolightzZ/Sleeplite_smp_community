import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { showMainMenu } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/menu.js';
test('main menu shows 3 buttons; each selection opens its flow, cancel is safe', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'm1', name: 'MenuP' });
  uiMock.__test.queueResponse({ canceled: true });
  showMainMenu(p); await flush();
  assert.equal(uiMock.__test.shown.length, 1);
  assert.equal(uiMock.__test.shown[0].buttons.length, 3);
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  showMainMenu(p); await flush();
  assert.match(p.messages.join(''), /ยังไม่มีร้านค้า/); // adjust-price flow: no shops
  uiMock.__test.queueResponse({ canceled: false, selection: 2 });
  showMainMenu(p); await flush();
  assert.match(p.messages.join(''), /ยังไม่มีร้านค้า/); // delete flow: no shops
});
