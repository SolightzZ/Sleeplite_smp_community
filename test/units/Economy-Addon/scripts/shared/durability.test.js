import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { applyDurabilityDamage } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/durability.js';
test('durability damage accumulates; breaks item at max and clears mainhand', () => {
  setup({ mock: { method: () => {} } });
  const sword = makeItem('minecraft:diamond_sword', { maxDurability: 10, damage: 0 });
  const p = makePlayer({ id: 'd1', name: 'DurP', equipment: { Mainhand: sword } });
  applyDurabilityDamage(p, sword, 0);
  assert.equal(sword.getComponent('minecraft:durability').damage, 0);
  applyDurabilityDamage(p, null, 5);
  const origRandom = Math.random;
  Math.random = () => 0; // always damage (0 <= 100/(level+1))
  try {
    applyDurabilityDamage(p, sword, 3);
    assert.equal(sword.getComponent('minecraft:durability').damage, 3);
    applyDurabilityDamage(p, sword, 100);
  } finally { Math.random = origRandom; }
  assert.equal(sword.getComponent('minecraft:durability').damage, 10);
  assert.equal(p._equippable.getEquipment('Mainhand'), undefined);
  assert.ok(p.dimension.sounds.some((s) => s.sound === 'random.break'));
});
