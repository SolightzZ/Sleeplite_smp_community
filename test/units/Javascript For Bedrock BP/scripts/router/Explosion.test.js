import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/Explosion.js';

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

function explosionAt(loc, dimId = 'minecraft:overworld') {
   return { impactedBlocks: [], dimension: { id: dimId }, source: { location: loc }, location: loc, cancel: false };
}
test('explosion in/near zone cancels; far explosion and missing source behavior', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const inside = explosionAt({ x: 5, y: 64, z: 5 });
  __test.emit('beforeEvents', 'explosion', inside);
  assert.equal(inside.cancel, true, 'spawn-protection and/or protection zone cancels');

  const far = explosionAt({ x: 500, y: 64, z: 500 });
  __test.emit('beforeEvents', 'explosion', far);
  assert.equal(far.cancel, false, 'far outside spawn (center 0,0 r200 in x/z? x=500) and zone: not cancelled');

  const noSrc = { impactedBlocks: [], dimension: { id: 'minecraft:overworld' }, source: null, location: { x: 0, y: 64, z: 0 }, cancel: false };
  __test.emit('beforeEvents', 'explosion', noSrc);
  assert.equal(noSrc.cancel, true, 'spawnProtection cancels overworld explosion without source');
});
