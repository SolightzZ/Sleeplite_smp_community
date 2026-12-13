import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeEntity, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerInteractWithEntity.js';

import { zoneDatabase } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';

function seedZone(owner = 'ZoneOwner', flags = {}) {
   zoneDatabase.zones[owner] = {
      id: 'minecraft:overworld:5,64,5', dimension: 'minecraft:overworld',
      location: { x: 5, y: 64, z: 5 },
      start: { x: 0, y: 60, z: 0 }, end: { x: 10, y: 70, z: 10 },
      owner, members: [],
      flags: { break: true, place: true, interact: true, container: true, damage: false, ...flags },
   };
}

test('gravestone target is killed next tick; villager in zone cancels for stranger; null target guarded', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const p = makePlayer({ id: 'rs-ie', name: 'InterE' });

  const grave = makeEntity({ id: 'rs-grave', typeId: 'addon:gravestone_storage' });
  let killed = false;
  grave.kill = () => { killed = true; };
  grave.isValid = true;
  const evG = { player: p, target: grave, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithEntity', evG);
  assert.equal(killed, false, 'kill deferred via system.run');
  __test.advanceTicks(1);
  assert.equal(killed, true, 'gravestone removed on interact');

  const villager = makePlayer({ id: 'rs-vil', name: 'VillagerP', typeId: 'minecraft:player', location: { x: 5, y: 64, z: 5 } });
  const ev = { player: p, target: villager, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithEntity', ev);
  assert.equal(ev.cancel, true, 'interact with player in zone blocked for stranger (zone interact flag)');

  const ev2 = { player: p, target: null, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithEntity', ev2);
  assert.equal(ev2.cancel, false, 'router guard: null target not forwarded');
});
