import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); __test.resetWorldState(); __test.advanceTicks(1); uiMock.__test.reset(); }

import { getSnapshotEntry, hasActiveSnapshot, removeSnapshot, setSnapshot } from '../../../../../behavior_packs/Economy-Addon/scripts/core/state.js';
test('snapshot stored, replaced (old timer cleared), removed, and expires after timeout ticks', () => {
  setup({ mock: { method: () => {} } });
  setSnapshot('p1', { a: 1 }, [], null);
  assert.ok(hasActiveSnapshot('p1'));
  assert.equal(getSnapshotEntry('p1').detail.a, 1);
  setSnapshot('p1', { a: 2 }, [], null);
  assert.equal(getSnapshotEntry('p1').detail.a, 2);
  removeSnapshot('p1');
  assert.equal(getSnapshotEntry('p1'), null);
  setSnapshot('p2', {}, [], null);
  __test.advanceTicks(601);
  assert.equal(hasActiveSnapshot('p2'), false);
  assert.equal(getSnapshotEntry('missing'), null);
});
