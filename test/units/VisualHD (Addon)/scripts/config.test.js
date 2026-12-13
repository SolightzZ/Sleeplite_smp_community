import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../mock/minecraft-server.js';

import { BLOOD_PARTICLES, COOLDOWNS, DAMAGE_CAUSE, EFFECT_MAP, IMPACT_MSGS, QUEUE, SEV_MSGS, SPAWN_LIMITS, THRESHOLDS, TICK_INTERVAL } from '../../../../behavior_packs/VisualHD (Addon)/scripts/config.js';
test('config tables are consistent (masks are size-1)', () => {
  assert.equal(TICK_INTERVAL, 3);
  assert.equal(QUEUE.HURT_MASK, QUEUE.MAX_HURT - 1);
  assert.equal(QUEUE.EFF_MASK, QUEUE.MAX_EFF - 1);
  assert.equal(SEV_MSGS.length, 3);
  assert.equal(BLOOD_PARTICLES.length, 3);
  assert.equal(IMPACT_MSGS.length, 34);
  assert.ok(IMPACT_MSGS.includes('xVisImpactFixed1'));
  assert.ok(DAMAGE_CAUSE.IMPACT.has('entityAttack'));
  assert.ok(DAMAGE_CAUSE.EXPLOSION.has('entityExplosion'));
  assert.ok(DAMAGE_CAUSE.FLAME.has('lava'));
  assert.equal(COOLDOWNS.HURT, 10);
  assert.equal(SPAWN_LIMITS.HURT_PER_TICK, 24);
  assert.equal(SPAWN_LIMITS.EFFECT_PER_TICK, 24);
  assert.equal(SPAWN_LIMITS.HEARTBEATS_PER_TICK, 8);
  assert.equal(QUEUE.MAX_HURT, 512);
  assert.equal(QUEUE.MAX_EFF, 256);
  assert.ok((QUEUE.MAX_HURT & (QUEUE.MAX_HURT - 1)) === 0);
  assert.ok((QUEUE.MAX_EFF & (QUEUE.MAX_EFF - 1)) === 0);
  assert.equal(THRESHOLDS.EXP_TIER_LOW, 4);
  assert.equal(EFFECT_MAP.poison, 'xVisPoison');
});
