import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeEntity, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/EntityHurt.js';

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

test('PvP in zone with damage=false cancels; damage=true and non-player target pass', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const victim = makePlayer({ id: 'rs-hurt-v', name: 'VictimP', location: { x: 5, y: 64, z: 5 } });
  const attacker = makePlayer({ id: 'rs-hurt-a', name: 'AttackerP', location: { x: 5, y: 64, z: 5 } });

  const ev = { hurtEntity: victim, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: attacker }, cancel: false };
  __test.emit('beforeEvents', 'entityHurt', ev);
  assert.equal(ev.cancel, true, 'damage flag false in zone cancels PvP');

  seedZone('ZoneOwner', { damage: true });
  zoneDatabase.cache?.clear();
  const ev2 = { hurtEntity: victim, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: attacker }, cancel: false };
  __test.emit('beforeEvents', 'entityHurt', ev2);
  assert.equal(ev2.cancel, false, 'damage flag true allows PvP');

  const z = makeEntity({ id: 'rs-hz', typeId: 'minecraft:zombie', location: { x: 5, y: 64, z: 5 } });
  const ev3 = { hurtEntity: z, damage: 3, damageSource: { cause: 'fall' }, cancel: false };
  __test.emit('beforeEvents', 'entityHurt', ev3);
  assert.equal(ev3.cancel, false, 'router guard: non-player hurtEntity never forwarded');
});
