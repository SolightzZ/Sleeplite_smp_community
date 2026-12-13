import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }

import '../../../../behavior_packs/FoodExpanded (Addon)/scripts/Foods.js';
test('foods: chocolate cleanses effects, lush salad gives night vision, honey sausage cleanses', () => {
  setup({ mock: { method: () => {} } });
  const comps = {};
  __test.emit('beforeEvents', 'worldInitialize', {
    itemComponentRegistry: { registerCustomComponent(id, c) { comps[id] = c; } },
    blockComponentRegistry: { registerCustomComponent(id, c) { comps[id] = c; } },
  });
  const removed = [];
  const p = makePlayer({ id: 'fd1', name: 'Foodie' });
  p.removeEffect = (e) => removed.push(e);
  comps['be_chocolate_bucket_mid:trigger'].onConsume({ source: p });
  assert.ok(removed.includes('minecraft:poison'));
  assert.ok(removed.includes('minecraft:slowness'));
  assert.ok(removed.length >= 10);
  comps['ber_lush_salad:trigger'].onConsume({ source: p });
  assert.deepEqual(p.effects.at(-1), { effectType: 'minecraft:night_vision', duration: 400, options: { amplifier: 1 } });
  const before = removed.length;
  comps['ber_honey_sausage:trigger'].onConsume({ source: p });
  assert.ok(removed.length > before);
  assert.ok(removed.slice(before).includes('minecraft:blindness'));
  for (const id of ['ber_bucket_chocolate_low:trigger', 'ber_chocolate_bucket_full:trigger']) {
    assert.ok(id in comps, id);
    comps[id].onConsume({ source: p });
  }
});
