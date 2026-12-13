import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { showAddChestForm } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/addChest.js';
test('add chest form: error without item info; callback gets price and slots', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'ac1', name: 'SellerUI' });
  showAddChestForm(p, null, () => { throw new Error('must not call'); });
  assert.match(p.messages.join(''), /ไม่พบสินค้า/);
  let got = null;
  uiMock.__test.queueResponse({ canceled: false, formValues: [7, 2] });
  showAddChestForm(p, { typeId: 'minecraft:iron_ingot', amount: 64 }, (player, price, slots) => { got = { price, slots }; });
  await flush();
  assert.deepEqual(got, { price: 7, slots: 2 });
});
