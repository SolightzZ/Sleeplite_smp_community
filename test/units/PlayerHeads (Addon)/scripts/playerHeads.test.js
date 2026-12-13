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

import '../../../../behavior_packs/PlayerHeads (Addon)/scripts/playerHeads.js';
function permWith(face) {
  const calls = [];
  return {
    calls,
    getState(name) { return name === 'minecraft:block_face' ? face : undefined; },
    withState(name, value) { calls.push([name, value]); return { face, rotation: value }; },
  };
}
test('player heads: rotation snapped to 22.5 steps on up face only; wraps 16 -> 0; non-up/no-player ignored', () => {
  setup({ mock: { method: () => {} } });
  const comps = fireStartup();
  const head = comps['bluefirefroggy:rotation_comp'];
  const mk = (y) => makePlayer({ id: 'ph1', name: 'HeadP', rotation: { x: 0, y } });
  let perm = permWith('up');
  let ev = { player: mk(90), permutationToPlace: perm };
  head.beforeOnPlayerPlace(ev);
  assert.deepEqual(perm.calls, [['bluefirefroggy:head_rotation', 4]]);
  assert.equal(ev.permutationToPlace.rotation, 4);
  perm = permWith('up');
  ev = { player: mk(-10), permutationToPlace: perm };
  head.beforeOnPlayerPlace(ev);
  assert.deepEqual(perm.calls, [['bluefirefroggy:head_rotation', 0]]); // 350/22.5 rounds to 16 -> wraps to 0
  perm = permWith('north');
  ev = { player: mk(90), permutationToPlace: perm };
  head.beforeOnPlayerPlace(ev);
  assert.deepEqual(perm.calls, []);
  head.beforeOnPlayerPlace({ player: null, permutationToPlace: permWith('up') });
});
