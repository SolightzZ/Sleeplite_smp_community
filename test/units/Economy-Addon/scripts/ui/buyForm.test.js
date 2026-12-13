import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeContainer, makeDimension, makeItem, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }
function chestAt(dim, x, y, z, items) {
  // Use the world dimension instance: Economy cache.getDimension() goes
  // through world.getDimension(), so blocks must live in that same object.
  const realDim = world.getDimension(dim.id);
  const block = realDim.setBlock({ x, y, z }, 'minecraft:chest');
  const inv = makeContainer(27);
  (items ?? []).forEach((it, i) => { if (it) inv.setItem(i, it); });
  block._container = inv;
  const orig = block.getComponent;
  block.getComponent = (typeId) => {
    if (typeId === 'inventory' || typeId === 'minecraft:inventory') return { container: inv };
    return orig?.(typeId);
  };
  return { block, inv, dim: realDim };
}

import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { showBuyForm } from '../../../../../behavior_packs/Economy-Addon/scripts/ui/buyForm.js';
test('buy form error when shop missing; slider callback delivers slots', async () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'bf1', name: 'BuyerUI' });
  showBuyForm(p, 'missing', () => { throw new Error('must not call'); });
  assert.match(p.messages.join(''), /ไม่พบร้านค้า/);
  const dim = makeDimension('minecraft:overworld');
  chestAt(dim, 10, 64, 10, [makeItem('minecraft:iron_ingot', { amount: 64 })]);
  addChest('k1', { name: { player: 'Owner' }, itemId: 'minecraft:iron_ingot', pricePerSlot: 2, slotsPerDiamond: 3, loc: { dim: 'minecraft:overworld', x: 10, y: 64, z: 10 } });
  let got = null;
  uiMock.__test.queueResponse({ canceled: false, formValues: [1] });
  showBuyForm(p, 'k1', (player, key, slots) => { got = { key, slots }; });
  await flush();
  assert.deepEqual(got, { key: 'k1', slots: 1 });
});
