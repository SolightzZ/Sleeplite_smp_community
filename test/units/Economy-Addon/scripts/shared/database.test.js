import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { loadGlobal, loadPlayer, saveGlobal, savePlayer } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/database.js';
test('global/player JSON save+load round trip; corrupt and empty fall back', () => {
  setup({ mock: { method: () => {} } });
  const p = makePlayer({ id: 'db1', name: 'DbP' });
  saveGlobal('g1', { a: 1 });
  assert.deepEqual(loadGlobal('g1'), { a: 1 });
  world.setDynamicProperty('bad', '{nope');
  __test.advanceTicks(1);
  assert.deepEqual(loadGlobal('bad', { d: 9 }), { d: 9 });
  assert.deepEqual(loadGlobal('missing'), {});
  savePlayer(p, 'p1', [1, 2]);
  assert.deepEqual(loadPlayer(p, 'p1'), [1, 2]);
  assert.deepEqual(p.getDynamicProperty('p1'), '[1,2]');
});
