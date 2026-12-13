import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { load, reset, save } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/database.js';
test('load defaults, save persists JSON to dynamic prop, reset clears', () => {
  const p = makePlayer({ id: 'rw-db1' });
  assert.deepEqual(load(p), { last: null, count: 0 });
  assert.equal(save(p, { last: '01/01/2026', count: 3 }), true);
  assert.deepEqual(load(p), { last: '01/01/2026', count: 3 });
  assert.equal(p.getDynamicProperty('daily_reward_30day'), JSON.stringify({ last: '01/01/2026', count: 3 }));
  reset(p);
  assert.equal(p.getDynamicProperty('daily_reward_30day'), undefined);
  assert.deepEqual(load(p), { last: null, count: 0 });
});
test('corrupt stored JSON falls back to defaults (fresh player prop seeded raw)', () => {
  const p = makePlayer({ id: 'rw-db2', dynamicProperties: { daily_reward_30day: '{broken' } });
  assert.deepEqual(load(p), { last: null, count: 0 });
});
