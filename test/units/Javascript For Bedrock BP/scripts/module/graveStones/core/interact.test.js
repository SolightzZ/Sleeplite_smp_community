import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import { onGravestoneInteract } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/interact.js';
function target(typeId, isValid = true) {
  return { typeId, isValid, killed: false, kill() { this.killed = true; this.isValid = false; } };
}
test('interact with gravestone kills it next tick', () => {
  const p = makePlayer({ id: 'gi1' });
  const t = target('addon:gravestone_storage');
  onGravestoneInteract({ target: t, player: p });
  assert.equal(t.killed, false);
  __test.advanceTicks(1);
  assert.equal(t.killed, true);
});
test('guards: wrong entity, invalid target, invalid/missing player do nothing', () => {
  const p = makePlayer({ id: 'gi2' });
  const wrong = target('minecraft:zombie');
  onGravestoneInteract({ target: wrong, player: p });
  const invalid = target('addon:gravestone_storage', false);
  onGravestoneInteract({ target: invalid, player: p });
  const ok = target('addon:gravestone_storage');
  onGravestoneInteract({ target: ok, player: null });
  onGravestoneInteract({ target: ok, player: makePlayer({ id: 'gi3', isValid: false }) });
  __test.advanceTicks(2);
  assert.equal(wrong.killed, false);
  assert.equal(invalid.killed, false);
  assert.equal(ok.killed, false);
});
