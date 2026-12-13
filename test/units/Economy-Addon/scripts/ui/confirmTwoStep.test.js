import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { showConfirmTwoStep, showStepTwo } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/confirmTwoStep.js';
test('step two: confirm calls onConfirm, cancel calls onCancel; confirm-two-step cancels snapshot on cancel', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'ct1', name: 'ConfirmP' });
  let confirmed = null, cancelled = null;
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showStepTwo(p, 'T', 'B', (pl) => { confirmed = pl; }, (pl) => { cancelled = pl; });
  await flush();
  assert.equal(confirmed, p);
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  showStepTwo(p, 'T', 'B', (_pl) => { confirmed = 'again'; }, (pl) => { cancelled = pl; });
  await flush();
  assert.equal(cancelled, p);
  assert.match(p.messages.join(''), /ยกเลิก/);
  // full buy confirm: cancel at first step sends cancel message, no confirm
  let bought = false;
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  showConfirmTwoStep(p, { itemId: 'minecraft:apple', totalItems: 64, totalCost: 2 }, () => { bought = true; });
  await flush();
  assert.equal(bought, false);
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showConfirmTwoStep(p, { itemId: 'minecraft:apple', totalItems: 64, totalCost: 2 }, () => { bought = true; });
  await flush(80);
  assert.equal(bought, true);
});
