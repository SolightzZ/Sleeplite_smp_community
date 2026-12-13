import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { adminDeleteShop, getAdminShopList, getDbInfoData } from '../../../../../behavior_packs/Economy-Addon/scripts/form/adminPanelLogic.js';
test('admin list pagination/clamp, db info, delete shop', () => {
  setup({ mock: { method: () => {} } });
  assert.equal(getAdminShopList(0).status, 'error');
  for (let i = 0; i < 3; i++) addChest('k' + i, { name: { player: 'Owner' + i }, itemId: 'minecraft:apple', pricePerSlot: i + 1, loc: { dim: 'minecraft:overworld', x: i, y: 64, z: 0 } });
  const r = getAdminShopList(0);
  assert.equal(r.status, 'success');
  assert.equal(r.data.totalShops, 3);
  assert.equal(r.data.shops.length, 3);
  assert.equal(getAdminShopList(-5).data.page, 0);
  assert.equal(getAdminShopList(99).data.page, 0); // only one page of 100
  assert.equal(getDbInfoData().data.shopsCount, 3);
  assert.equal(adminDeleteShop('k0').status, 'success');
  assert.equal(adminDeleteShop('k0').status, 'error');
});
