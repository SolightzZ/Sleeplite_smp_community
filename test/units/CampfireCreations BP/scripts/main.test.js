import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }
function fireStartup() {
  const comps = {};
  __test.emitStartup({
    itemComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    blockComponentRegistry: { registerCustomComponent(id, comp) { comps[id] = comp; } },
    customCommandRegistry: { registerCommand() {} },
  });
  return comps;
}

import '../../../../behavior_packs/CampfireCreations BP/scripts/main.js';
test('campfire: raw cactus damages, hearty/water effects, suspicious skewer chance branches', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  const p = makePlayer({ id: 'cf1', name: 'Camper' });
  p.isValid = () => true; // pack helpers call isValid() as a method
  comps['vf_campfire_creations:eat_raw_cactus_skewer'].onConsume({ source: p });
  assert.equal(p.damageTaken, 4);
  assert.equal(p.lastDamageOptions.cause, 'thorns');
  comps['vf_campfire_creations:give_water_breating'].onConsume({ source: p });
  assert.deepEqual(p.effects.at(-1), { effectType: 'water_breathing', duration: 240, options: { amplifier: 1 } });
  comps['vf_campfire_creations:eat_hearty_item'].onConsume({ source: p });
  assert.equal(p.effects.length, 3);
  const orig = Math.random;
  try {
    Math.random = () => 0.99; // chance(50) false
    comps['vf_campfire_creations:eat_raw_suspicious_skewer'].onConsume({ source: p });
    assert.equal(p.effects.at(-1).effectType, 'hunger');
    Math.random = () => 0.1; // both 50% true -> poison
    comps['vf_campfire_creations:eat_raw_suspicious_skewer'].onConsume({ source: p });
    assert.equal(p.effects.at(-1).effectType, 'poison');
    Math.random = () => 0.6; // first true (0.6*100=60>50 false) -> hunger only... use 0.4 then 0.9
    Math.random = () => 0.4;
    let seq = [0.4, 0.9]; let i = 0;
    Math.random = () => seq[Math.min(i++, seq.length - 1)];
    comps['vf_campfire_creations:eat_raw_suspicious_skewer'].onConsume({ source: p });
    assert.equal(p.effects.at(-1).effectType, 'nausea');
    Math.random = () => 0.1;
    comps['vf_campfire_creations:eat_cooked_suspicious_skewer'].onConsume({ source: p });
    assert.equal(p.effects.at(-1).effectType, 'hunger');
  } finally { Math.random = orig; }
  // invalid source ignored
  comps['vf_campfire_creations:give_water_breating'].onConsume({ source: { isValid: () => false, addEffect() { throw new Error('no'); } } });
  assert.equal(p.effects.length, 9);
});
