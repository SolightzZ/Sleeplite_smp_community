import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { tag, effect, refreshTicks } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/config.js';
import { hasBright, resetBright, toggleBright } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/core/state.js';
test('toggle on adds bright tag + night_vision effect (amplifier 0, no particles); toggle off removes both', () => {
  const p = makePlayer({ id: 'fb1' });
  assert.equal(hasBright(p), false);
  assert.equal(toggleBright(p), true);
  assert.equal(p.hasTag(tag), true);
  assert.equal(p.hasEffect(effect), true);
  const eff = p.effects.find((e) => e.effectType === effect);
  assert.equal(eff.duration, refreshTicks + 200);
  assert.equal(eff.options.amplifier, 0);
  assert.equal(eff.options.showParticles, false);
  assert.equal(toggleBright(p), false); // turning off: toggle returns !remove(player) === false, UI uses this for soundOff/msgOff
  assert.equal(p.hasTag(tag), false);
  assert.equal(p.hasEffect(effect), false);
});
test('invalid player no-ops; resetBright clears tag+effect', () => {
  assert.equal(toggleBright(null), false);
  assert.equal(hasBright(null), false);
  resetBright(null);
  const p = makePlayer({ id: 'fb2' });
  toggleBright(p);
  resetBright(p);
  assert.equal(p.hasTag(tag), false);
  assert.equal(p.hasEffect(effect), false);
});
