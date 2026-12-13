import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeBlock, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerPlaceBlock.js';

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

test('place in zone cancels for stranger, passes for admin; missing block guarded', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const block = makeBlock({ typeId: 'minecraft:stone', location: { x: 5, y: 64, z: 5 } });
  const stranger = makePlayer({ id: 'rs-place-s', name: 'Stranger' });
  // protection onBlockEdit picks 'place' when event has `face`
  const ev = { player: stranger, block, face: { x: 0, y: 1, z: 0 }, cancel: false };
  __test.emit('beforeEvents', 'playerPlaceBlock', ev);
  assert.equal(ev.cancel, true, 'place blocked at spawn/zone for stranger');

  const admin = makePlayer({ id: 'rs-place-a', name: 'AdminP', tags: ['admin'] });
  const ev2 = { player: admin, block, face: { x: 0, y: 1, z: 0 }, cancel: false };
  __test.emit('beforeEvents', 'playerPlaceBlock', ev2);
  assert.equal(ev2.cancel, false);

  const ev3 = { player: stranger, block: null, cancel: false };
  __test.emit('beforeEvents', 'playerPlaceBlock', ev3);
  assert.equal(ev3.cancel, false, 'router guard: null block');
});
