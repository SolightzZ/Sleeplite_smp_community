import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { showDeleteChestForm } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/deleteChest.js';
test('delete form errors with no shops; two confirms delete the shop', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'd1', name: 'SellerUI' });
  showDeleteChestForm(p, () => { throw new Error('must not call'); });
  assert.match(p.messages.join(''), /ยังไม่มีร้านค้า/);
  addChest('k1', { name: { player: 'SellerUI' }, itemId: 'minecraft:apple', pricePerSlot: 1, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  let deleted = null;
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  showDeleteChestForm(p, (player, key) => { deleted = key; });
  await flush(100);
  assert.equal(deleted, 'k1');
});
