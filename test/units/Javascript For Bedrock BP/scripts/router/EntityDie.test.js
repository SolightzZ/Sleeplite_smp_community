import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeEntity, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/EntityDie.js';

import { addMagnetUser, hasMagnetUser } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
import { scoreboard } from '../../../mock/minecraft-server.js';

test('player death: death message + Deaths score +1 next tick, magnet removed; zombie ignored', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  // afterEvents.entityDie -> addDeath() lazily initBoards() on first death
  const deaths = scoreboard.getObjective('Deaths') || scoreboard.addObjective('Deaths', 'Deaths');
  assert.ok(deaths, 'Deaths objective exists');

  const p = makePlayer({ id: 'rs-die', name: 'DeadP' });
  __test.worldPlayers.push(p);
  addMagnetUser(p);
  assert.equal(hasMagnetUser('rs-die'), true);

  const before = deaths.getScore(p) ?? 0;
  __test.emit('afterEvents', 'entityDie', { deadEntity: p, damageSource: { cause: 'entityAttack' } });
  assert.equal(hasMagnetUser('rs-die'), false, 'magnet removed synchronously on death');
  assert.equal(p.messages.length, 0, 'drophead death message deferred via system.run');
  __test.advanceTicks(1);
  assert.ok(p.messages.some((m) => String(m).includes('DeadP died at')), JSON.stringify(p.messages));
  assert.equal(deaths.getScore(p), before + 1, 'Deaths score increments by 1');

  const z = makeEntity({ id: 'rs-z', typeId: 'minecraft:zombie' });
  addMagnetUser({ id: 'rs-z' });
  __test.emit('afterEvents', 'entityDie', { deadEntity: z, damageSource: { cause: 'entityAttack' } });
  __test.advanceTicks(1);
  assert.equal(hasMagnetUser('rs-z'), true, 'zombie death filtered by type: magnet untouched');
  assert.equal(deaths.getScore(z) ?? 0, 0);
});
