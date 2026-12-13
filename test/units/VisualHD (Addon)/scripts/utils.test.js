import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../mock/minecraft-server.js';

import { buildHurtEffect, isCooldownActive, markCooldown, deleteCooldown } from '../../../../behavior_packs/VisualHD (Addon)/scripts/utils.js';
test('cooldown helpers: mark, active window, expiry, delete', () => {
  const c = new Map();
  markCooldown(c, 'p1', 100);
  assert.equal(isCooldownActive(c, 'p1', 105, 10), true);
  assert.equal(isCooldownActive(c, 'p1', 115, 10), false);
  assert.equal(isCooldownActive(c, 'unknown', 1000, 10), false);
  deleteCooldown(c, 'p1');
  assert.equal(c.has('p1'), false);
});
test('buildHurtEffect tiers and causes', () => {
  const orig = Math.random; Math.random = () => 0;
  try {
    const impact = buildHurtEffect(3, 'entityAttack');
    assert.ok(impact.bloodParticle.startsWith('xvisuals:blood_drop'));
    assert.ok(impact.message.startsWith('xVisWeakDamage'));
    assert.ok(impact.message.includes('xVisImpact0'));
    const exp = buildHurtEffect(20, 'entityExplosion');
    assert.equal(exp.sound.id, 'x.visuals.ear_ring.1');
    assert.ok(exp.message.includes('xVisStrongExplosion'));
    const expLow = buildHurtEffect(2, 'entityExplosion');
    assert.equal(expLow.sound, null);
    const drown = buildHurtEffect(5, 'drowning');
    assert.equal(drown.sound.id, 'mob.drowned.death');
    assert.equal(drown.bloodParticle, null);
    const flame = buildHurtEffect(30, 'lava');
    assert.ok(flame.message.startsWith('xVisStrongDamage'));
    assert.ok(flame.message.includes('xVisFlameImpact0'));
  } finally { Math.random = orig; }
});
