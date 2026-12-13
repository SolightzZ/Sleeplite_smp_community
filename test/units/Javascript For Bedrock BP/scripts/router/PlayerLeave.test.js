import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerLeave.js';

import { Registry } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { hasMagnetUser, addMagnetUser } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
import { JobQueue as treeJobQueue } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js';
import { JobQueue as veinJobQueue } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js';

test('leave: bright tag removed, play time accumulated, registry + magnet cleaned', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-leave', name: 'Leaver', tags: ['bright'] });
  p.addTag('bright');
  p.setEffect ?? null;
  if (p.addEffect) p.addEffect('night_vision', 100);
  const joinedAt = Date.now() - 5000;
  p.setDynamicProperty('sl:last_join', joinedAt);
  p.setDynamicProperty('sl:play_time', 1000);
  __test.worldPlayers.push(p);
  Registry.add(p);
  addMagnetUser(p);
  veinJobQueue.incrementPlayerJobCount(p.id);
  treeJobQueue.incrementPlayerJobCount(p.id);
  assert.equal(hasMagnetUser('rs-leave'), true);
  assert.ok(Registry.get('rs-leave'));

  // beforePlayerLeave: fullBright reset + protection clear + playtime accumulate; router then removes Registry entry
  __test.emit('beforeEvents', 'playerLeave', { player: p });
  assert.equal(p.hasTag('bright'), false, 'bright tag removed on leave');
  assert.equal(p.getEffect('night_vision'), undefined, 'night vision removed');
  const play = p.getDynamicProperty('sl:play_time');
  assert.ok(play >= 1000 + 4000, 'play time accumulated by >=4s: ' + play);
  assert.equal(Registry.get('rs-leave'), null, 'router removes Registry entry after before-handlers');

  // afterPlayerLeave receives playerId string: magnet cleanup keyed by id
  __test.emit('afterEvents', 'playerLeave', { playerId: p.id, player: p });
  assert.equal(hasMagnetUser('rs-leave'), false, 'magnet user removed by after-leave handler');
  assert.equal(veinJobQueue.getPlayerJobCount('rs-leave'), 0, 'vein queue cleared on leave');
  assert.equal(treeJobQueue.getPlayerJobCount('rs-leave'), 0, 'tree queue cleared on leave');
});
