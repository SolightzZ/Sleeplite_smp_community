import test from 'node:test';
import assert from 'node:assert/strict';
import { makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { give, name, time } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/rewards.js';
test('name title-cases segments; time format dd/mm/yyyy', () => {
  assert.equal(name('minecraft:golden_carrot'), 'Golden Carrot');
  assert.equal(name('minecraft:apple'), 'Apple');
  assert.match(time(), /^\d{2}\/\d{2}\/\d{4}$/);
});
test('give fills stacks then empty slots; VIP doubles; invalid/full returns false-ish', () => {
  const p = makePlayer({ id: 'rw-f1', inventory: [makeItem('minecraft:apple', { amount: 60 })] });
  assert.equal(give(p, 'minecraft:apple', 8), true);
  const total = p._inventory._slots.reduce((s, i) => s + (i?.typeId === 'minecraft:apple' ? i.amount : 0), 0);
  assert.equal(total, 68);
  const vip = makePlayer({ id: 'rw-f2', tags: ['vip'] });
  assert.equal(give(vip, 'minecraft:bread', 12), true);
  const vipTotal = vip._inventory._slots.reduce((s, i) => s + (i?.typeId === 'minecraft:bread' ? i.amount : 0), 0);
  assert.equal(vipTotal, 24);
  assert.equal(give(null, 'minecraft:apple', 1), false);
});
