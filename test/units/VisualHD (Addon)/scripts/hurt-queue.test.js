import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../mock/minecraft-server.js';
import * as uiMock from '../../mock/minecraft-server-ui.js';
function setup(t) { t.mock.method(console, 'warn', () => {}); t.mock.method(console, 'error', () => {}); __test.resetWorldState(); uiMock.__test.reset(); }

import { XHurtQueue } from '../../../../behavior_packs/VisualHD (Addon)/scripts/hurt-queue.js';
test('hurt queue: drains with particle/sound/message, per-tick cap 24, cooldown 10 ticks', () => {
  setup({ mock: { method: () => {} } });
  __test.advanceTicks(15);
  const q = new XHurtQueue();
  const p = makePlayer({ id: 'hq1', name: 'HurtP', dimension: world.getDimension('minecraft:overworld') });
  const particles = [];
  p.dimension.spawnParticle = (id, _loc) => particles.push(id);
  const sounds = [];
  p.playSound = (id, _opts) => sounds.push(id);
  q.push(p, 3, 'entityAttack');
  q.drain();
  assert.equal(particles.length, 1);
  assert.ok(String(particles[0]).startsWith('xvisuals:blood_drop'));
  assert.ok(p.messages.length >= 1);
  q.push(p, 3, 'entityAttack');
  q.drain(); // cooldown
  assert.equal(particles.length, 1);
  __test.advanceTicks(15);
  const q2 = new XHurtQueue();
  const many = [];
  for (let i = 0; i < 30; i++) { const pl = makePlayer({ id: 'hqm' + i, name: 'M' + i }); pl.dimension.spawnParticle = () => {}; q2.push(pl, 5, 'entityAttack'); many.push(pl); }
  q2.drain();
  const sent = many.filter((pl) => pl.messages.length > 0).length;
  assert.equal(sent, 24);
  q2.drain();
  assert.equal(many.filter((pl) => pl.messages.length > 0).length, 30);
});
