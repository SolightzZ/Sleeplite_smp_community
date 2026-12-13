import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, world } from '../../../../../mock/minecraft-server.js';
import { zoneDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
function sampleZone(owner) {
  return { id: 'z1', dimension: 'minecraft:overworld', location: { x: 0, y: 64, z: 0 }, start: { x: -15, y: 49, z: -15 }, end: { x: 15, y: 79, z: 15 }, owner, members: [], flags: { break: true, place: true, interact: true, container: true, damage: false } };
}
test('zones starts empty; findByLocation caches hit and miss; load/save round-trip via dynamic property', () => {
  zoneDatabase.load();
  assert.equal(Object.keys(zoneDatabase.zones).length, 0);
  assert.equal(zoneDatabase.findByLocation({ x: 0, y: 64, z: 0 }, 'minecraft:overworld'), null);
  zoneDatabase.zones['Steve'] = sampleZone('Steve');
  const hit = zoneDatabase.findByLocation({ x: 0, y: 64, z: 0 }, 'minecraft:overworld');
  assert.equal(hit.owner, 'Steve');
  assert.equal(zoneDatabase.findByLocation({ x: 100, y: 64, z: 0 }, 'minecraft:overworld'), null);
  assert.equal(zoneDatabase.findByLocation({ x: 0, y: 64, z: 0 }, 'minecraft:nether'), null);
  zoneDatabase.save();
  __test.advanceTicks(2);
  const raw = world.getDynamicProperty('ZONE_DATA');
  assert.ok(typeof raw === 'string' && raw.includes('Steve'));
  // reload into fresh state
  zoneDatabase.load();
  assert.equal(zoneDatabase.zones['Steve']?.owner, 'Steve');
  delete zoneDatabase.zones['Steve'];
  zoneDatabase.save();
});
test('makeKey floors coordinates', () => {
  assert.equal(zoneDatabase.makeKey({ x: 1.9, y: 2.1, z: -3.2 }, 'minecraft:overworld'), 'minecraft:overworld:1,2,-4');
});
