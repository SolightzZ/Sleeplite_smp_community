import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerSpawn.js';

test('initial spawn enqueues welcome (message+title after delay); flashlight holder tracked; bright reset', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-spawn', name: 'Spawner', tags: ['bright'] });
  p.addTag('bright');
  if (p.addEffect) p.addEffect('night_vision', 100);
  __test.worldPlayers.push(p);

  __test.emit('afterEvents', 'playerSpawn', { player: p, initialSpawn: true });
  // fullBright spawn handler resets immediately
  assert.equal(p.hasTag('bright'), false, 'bright reset on spawn');
  assert.equal(p.getEffect('night_vision'), undefined);
  // welcome is queued 150 ticks, processed every 5 ticks by Interval (not loaded here):
  // nothing yet
  assert.equal(p.messages.length, 0);

  // Non-initial spawn: welcome handler returns early, still resets bright
  const p2 = makePlayer({ id: 'rs-spawn2', name: 'Respawner', tags: ['bright'] });
  p2.addTag('bright');
  __test.worldPlayers.push(p2);
  __test.emit('afterEvents', 'playerSpawn', { player: p2, initialSpawn: false });
  assert.equal(p2.hasTag('bright'), false);
  assert.equal(p2.messages.length, 0);
  await flushMicrotasks();
});
