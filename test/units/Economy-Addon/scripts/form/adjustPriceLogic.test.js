import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest, getByKey } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { getAdjustPriceData, startAdjustPrice } from '../../../../../behavior_packs/Economy-Addon/scripts/form/adjustPriceLogic.js';
test('getAdjustPriceData defaults slots to 3; startAdjustPrice updates price through forms', async () => {
  setup({ mock: { method: () => {} } });
  addChest('k1', { name: { player: 'Seller' }, itemId: 'minecraft:apple', pricePerSlot: 4, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  assert.equal(getAdjustPriceData('k1').data.slotsPerDiamond, 3);
  assert.equal(getAdjustPriceData('nope').status, 'error');
  const p = makePlayer({ id: 'ap1', name: 'Seller' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, formValues: [9, 1] });
  startAdjustPrice(p);
  await flush(80);
  assert.equal(getByKey('k1').pricePerSlot, 9);
  assert.equal(getByKey('k1').slotsPerDiamond, 1);
  const lonely = makePlayer({ id: 'ap2', name: 'Nobody' });
  startAdjustPrice(lonely);
  assert.match(lonely.messages.join(''), /ยังไม่มีร้านค้า/);
});
