import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { buildZone, isZoneOverlap, validateZoneCreate } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/utils/validation.js';
function zoneAt(cx, owner = 'Someone') {
  return { dimension: 'minecraft:overworld', start: { x: cx-15, y: 49, z: -15 }, end: { x: cx+15, y: 79, z: 15 }, owner, members: [], flags: {} };
}
test('validateZoneCreate ok at centre; rejects own zone, full count, out-of-height', () => {
  const p = makePlayer({ id: 'pv1', name: 'Steve', location: { x: 0.5, y: 63.9, z: 0 } });
  const ok = validateZoneCreate(p, {});
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.center, { x: 0, y: 64, z: 0 });
  assert.equal(validateZoneCreate(p, { Steve: zoneAt(0) }).ok, false);
  const full = {};
  for (let i = 0; i < 10; i++) full['P'+i] = zoneAt(i*100);
  assert.equal(validateZoneCreate(p, full).ok, false);
  const high = makePlayer({ id: 'pv2', name: 'Alex', location: { x: 0, y: 320, z: 0 } });
  assert.equal(validateZoneCreate(high, {}).ok, false);
  const low = makePlayer({ id: 'pv3', name: 'Bob', location: { x: 0, y: -64, z: 0 } });
  assert.equal(validateZoneCreate(low, {}).ok, false);
});
test('buildZone geometry + overlap (same dim only)', () => {
  const z = buildZone({ x: 0, y: 64, z: 0 }, 'minecraft:overworld');
  assert.deepEqual(z.start, { x: -15, y: 49, z: -15 });
  assert.deepEqual(z.end, { x: 15, y: 79, z: 15 });
  assert.equal(isZoneOverlap(z, { Someone: zoneAt(20) }), true);
  assert.equal(isZoneOverlap(z, { Someone: zoneAt(100) }), false);
  const nether = { ...zoneAt(0), dimension: 'minecraft:nether' };
  assert.equal(isZoneOverlap(z, { Someone: nether }), false);
});
