import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import { enqueuePlayerWelcome, processWelcomeQueue } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/processor.js';
test('enqueue schedules at +150 ticks; processing empty queue is harmless', () => {
  processWelcomeQueue();
  const p = makePlayer({ id: 'wp1', name: 'Proc' });
  enqueuePlayerWelcome(p);
  __test.advanceTicks(149);
  processWelcomeQueue();
  assert.equal(p.messages.length, 0);
  __test.advanceTicks(1);
  processWelcomeQueue();
  assert.ok(p.messages.length >= 1);
});
