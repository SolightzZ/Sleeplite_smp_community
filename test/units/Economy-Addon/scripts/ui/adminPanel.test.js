import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest, getByKey } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { showAdminPanel } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/adminPanel.js';
test('admin panel: non-admin denied; admin lists shops, db info and deletes shop via confirms', async () => {
  setup({ mock: { method: () => {} } });
  const user = makePlayer({ id: 'a1', name: 'User' });
  showAdminPanel(user);
  assert.match(user.messages.join(''), /ไม่มีสิทธิ์/);
  addChest('k1', { name: { player: 'Seller' }, itemId: 'minecraft:apple', pricePerSlot: 3, loc: { dim: 'minecraft:overworld', x: 1, y: 64, z: 1 } });
  const admin = makePlayer({ id: 'a2', name: 'Boss', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  showAdminPanel(admin); await flush();
  assert.match(admin.messages.join(''), /Database Info/);
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // panel -> Shop List
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // list -> shop
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // Del shop -> confirm1
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // confirm2 (step two)
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // step-two confirm
  showAdminPanel(admin); await flush(200);
  assert.equal(getByKey('k1'), null);
  assert.match(admin.messages.join(''), /ลบร้านค้าแล้ว/);
});
