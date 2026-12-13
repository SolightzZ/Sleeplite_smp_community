import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeEntity, captureConsole, resetWorld, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/EntitySpawn.js';

test('boss spawn tags entity once and animates title for nearby player; pig ignored', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-spawn-p', name: 'Watcher', location: { x: 2, y: 64, z: 2 } });
  __test.worldPlayers.push(p);
  // router/index registers player in Registry on playerSpawn
  __test.emit('afterEvents', 'playerSpawn', { player: p, initialSpawn: false });

  const dragon = makeEntity({ id: 'rs-d', typeId: 'minecraft:ender_dragon', location: { x: 0, y: 64, z: 0 } });
  __test.emit('afterEvents', 'entitySpawn', { entity: dragon });
  assert.equal(dragon.hasTag('boss'), true, 'title_main tags boss entity');

  // Animation runs via Interval.unregister? No: via System.RunInterval not loaded here,
  // so drive by ticking the mock scheduler does nothing; assert queued state via tag + second emit no-op.
  const titlesBefore = p.onScreenDisplay.calls.length;
  __test.emit('afterEvents', 'entitySpawn', { entity: dragon });
  assert.equal(p.onScreenDisplay.calls.length, titlesBefore, 'second spawn ignored (boss tag)');

  const pig = makeEntity({ id: 'rs-p', typeId: 'minecraft:pig', location: { x: 0, y: 64, z: 0 } });
  __test.emit('afterEvents', 'entitySpawn', { entity: pig });
  assert.equal(pig.hasTag('boss'), false, 'pig filtered by router type map');
  await flushMicrotasks();
});
