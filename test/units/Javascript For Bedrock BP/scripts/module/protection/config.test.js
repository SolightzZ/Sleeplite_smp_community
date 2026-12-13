import test from 'node:test';
import assert from 'node:assert/strict';
import { Colors, Config, edgeOffsets, halfZoneSize } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/config.js';
test('exact config, frozen, edge offsets shape', () => {
  assert.equal(halfZoneSize, 15);
  assert.equal(Config.ZoneSize, 30);
  assert.equal(Config.MaxZones, 10);
  assert.equal(Config.MaxFriends, 4);
  assert.equal(Config.RequiredBlock, 'minecraft:diamond_block');
  assert.equal(Config.ParticleStep, 3);
  assert.deepEqual({ ...Config.DefaultFlags }, { break: true, place: true, interact: true, container: true, damage: false });
  assert.ok(Object.isFrozen(Config));
  assert.ok(Object.isFrozen(Colors));
  assert.equal(edgeOffsets.length, 12);
  assert.ok(edgeOffsets.every((o) => o.length === 4 && ['x','y','z'].includes(o[0])));
});
