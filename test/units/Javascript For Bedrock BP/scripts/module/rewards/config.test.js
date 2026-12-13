import test from 'node:test';
import assert from 'node:assert/strict';
import { config, list } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/config.js';
test('30-day list sequential day 1..30 with ids/counts; config exact', () => {
  assert.equal(list.length, 30);
  list.forEach((item, i) => {
    assert.equal(item.day, i + 1);
    assert.match(item.id, /^minecraft:/);
    assert.ok(item.count > 0);
  });
  assert.deepEqual(list[0], { day: 1, id: 'minecraft:apple', count: 8 });
  assert.deepEqual(list[29], { day: 30, id: 'minecraft:enchanted_golden_apple', count: 7 });
  assert.equal(config.vipMul, 2);
  assert.equal(config.dbKey, 'daily_reward_30day');
});
