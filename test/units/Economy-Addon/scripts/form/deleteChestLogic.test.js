import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest, getByKey } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { getDeleteChestData, startDeleteChest } from '../../../../../behavior_packs/Economy-Addon/scripts/form/deleteChestLogic.js';
test('getDeleteChestData error when no shops; full delete flow removes shop', async () => {
  setup({ mock: { method: () => {} } });
  assert.equal(getDeleteChestData('Nobody').status, 'error');
  addChest('k1', { name: { player: 'Seller' }, itemId: 'minecraft:apple', pricePerSlot: 1, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  assert.equal(getDeleteChestData('Seller').status, 'success');
  const p = makePlayer({ id: 'dc1', name: 'Seller' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  startDeleteChest(p);
  await flush(100);
  assert.equal(getByKey('k1'), null);
  assert.match(p.messages.join(''), /ลบร้านค้าเรียบร้อย/);
});
