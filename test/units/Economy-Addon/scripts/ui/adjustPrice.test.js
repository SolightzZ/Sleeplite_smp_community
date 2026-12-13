import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { showAdjustPriceForm } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/adjustPrice.js';
test('adjust price form: error on missing shop; callback gets new price/slots', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'ap1', name: 'SellerUI' });
  showAdjustPriceForm(p, 'missing', () => { throw new Error('must not call'); });
  assert.match(p.messages.join(''), /ไม่พบร้านค้า/);
  addChest('k1', { name: { player: 'SellerUI' }, itemId: 'minecraft:apple', pricePerSlot: 4, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  let got = null;
  uiMock.__test.queueResponse({ canceled: false, formValues: [8, 1] });
  showAdjustPriceForm(p, 'k1', (player, key, price, slots) => { got = { key, price, slots }; });
  await flush();
  assert.deepEqual(got, { key: 'k1', price: 8, slots: 1 });
});
