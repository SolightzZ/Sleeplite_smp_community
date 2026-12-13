import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { enqueueWelcome, popDueWelcomes } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/state.js';
test('due entries popped in reverse order, future entries stay queued', () => {
  const a = makePlayer({ id: 'ws-a' }), b = makePlayer({ id: 'ws-b' }), c = makePlayer({ id: 'ws-c' });
  enqueueWelcome(a, 100);
  enqueueWelcome(b, 50);
  enqueueWelcome(c, 500);
  assert.deepEqual(popDueWelcomes(49), []);
  const due = popDueWelcomes(100);
  assert.equal(due.length, 2);
  assert.ok(due.includes(a) && due.includes(b));
  assert.deepEqual(popDueWelcomes(500), [c]);
});
