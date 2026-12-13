import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }

import { XEffectQueue } from '../../../../behavior_packs/VisualHD (Addon)/scripts/effect-queue.js';
test('effect queue: FIFO drain sends translate message, cooldown blocks immediate repeat, cap drops overflow', () => {
  setup({ mock: { method: () => {} } });
  __test.advanceTicks(25);
  const q = new XEffectQueue();
  const p = makePlayer({ id: 'eq1', name: 'EffP' });
  q.push(p, 'xVisPoison');
  q.drain();
  assert.equal(p.messages.length, 1);
  assert.equal(p.messages[0].translate, 'xVisPoison');
  q.push(p, 'xVisSpeed');
  q.drain(); // same tick: cooldown 20 active -> skipped
  assert.equal(p.messages.length, 1);
  __test.advanceTicks(20);
  q.push(p, 'xVisSpeed');
  q.drain();
  assert.equal(p.messages.length, 2);
  const q2 = new XEffectQueue();
  const filler = makePlayer({ id: 'eq2', name: 'Fill' });
  for (let i = 0; i < 260; i++) q2.push(filler, 'xVisSpeed');
  assert.equal(q2.size, 256);
});
