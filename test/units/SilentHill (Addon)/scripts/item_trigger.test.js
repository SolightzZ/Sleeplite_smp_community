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

import '../../../../behavior_packs/SilentHill (Addon)/scripts/item_trigger.js';
test('item_trigger: consume effects and hit-entity commands; invalid attacker ignored', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  const p = makePlayer({ id: 'sh1', name: 'SilentP' });
  comps['jsart_arare:trigger'].onConsume({ source: p });
  assert.deepEqual(p.effects.map((e) => [e.effectType, e.duration, e.options.amplifier]), [['minecraft:instant_health', 100, 2]]);
  comps['jsart_divine_water:trigger'].onConsume({ source: p });
  assert.equal(p.effects.length, 3);
  assert.equal(p.effects[1].effectType, 'minecraft:health_boost');
  assert.equal(p.effects[1].duration, 2400);
  comps['jsart_yokan:trigger'].onConsume({ source: p });
  assert.equal(p.effects.length, 6);
  comps['jsart_steel_pipe:trigger'].onHitEntity({ attackingEntity: p });
  assert.deepEqual(p.commands, ['function cano_de_metal']);
  comps['jsart_sledgehammer:trigger'].onHitEntity({ attackingEntity: p });
  assert.deepEqual(p.commands, ['function cano_de_metal', 'function martelo_dano']);
  comps['jsart_steel_pipe:trigger'].onHitEntity({ attackingEntity: null });
  comps['jsart_steel_pipe:trigger'].onHitEntity({ attackingEntity: { isValid: false, runCommand() { throw new Error('must not run'); } } });
  assert.equal(p.commands.length, 2);
});
