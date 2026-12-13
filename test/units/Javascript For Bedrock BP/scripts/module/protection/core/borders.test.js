import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, world } from '../../../../../mock/minecraft-server.js';
import { clearBorderVisuals, renderBorderParticles, showBorder } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/borders.js';
import { zoneDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { Config } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/config.js';
test('showBorder without zone warns and renders nothing', async () => {
  __test.resetWorldState();
  const p = makePlayer({ id: 'pb1', name: 'SteveB' });
  delete zoneDatabase.zones['SteveB'];
  const dim = world.getDimension('minecraft:overworld');
  const particles = [];
  dim.spawnParticle = (id, pt) => particles.push({ id, pt });
  await showBorder(p);
  assert.ok(p.messages.some((m) => String(m).includes('โพรเทค')));
  Registry.add(p); renderBorderParticles();
  assert.equal(particles.length, 0);
  Registry.remove('pb1');
});
test('showBorder with zone renders Config.ParticleId points, then stops after clear', async () => {
  __test.resetWorldState();
  zoneDatabase.zones['SteveB'] = { dimension: 'minecraft:overworld', start: { x: 0, y: 49, z: -15 }, end: { x: 30, y: 79, z: 15 }, owner: 'SteveB', members: [], flags: {} };
  const dim = world.getDimension('minecraft:overworld');
  const particles = [];
  dim.spawnParticle = (id, pt) => particles.push({ id, pt });
  const p = makePlayer({ id: 'pb2', name: 'SteveB', dimension: dim });
  try {
    await showBorder(p);
    Registry.add(p);
    renderBorderParticles();
    assert.ok(particles.length > 0, 'particles rendered');
    assert.ok(particles.every((x) => x.id === Config.ParticleId));
    const firstCount = particles.length;
    renderBorderParticles();
    assert.ok(particles.length > firstCount, 'renders again next tick while active');
    clearBorderVisuals('SteveB');
    const afterClear = particles.length;
    renderBorderParticles();
    assert.equal(particles.length, afterClear, 'no particles after clear');
    Registry.remove('pb2');
  } finally { delete zoneDatabase.zones['SteveB']; clearBorderVisuals('SteveB'); }
});
test('border expires after BorderDuration ticks without clear', async () => {
  __test.resetWorldState();
  zoneDatabase.zones['SteveB'] = { dimension: 'minecraft:overworld', start: { x: 0, y: 49, z: -15 }, end: { x: 6, y: 55, z: -9 }, owner: 'SteveB', members: [], flags: {} };
  const dim = world.getDimension('minecraft:overworld');
  const particles = [];
  dim.spawnParticle = (id, pt) => particles.push({ id, pt });
  const p = makePlayer({ id: 'pb3', name: 'SteveB', dimension: dim });
  try {
    await showBorder(p); Registry.add(p);
    for (let i = 0; i < Config.BorderDuration + 2; i++) renderBorderParticles();
    const atExpiry = particles.length;
    renderBorderParticles();
    assert.equal(particles.length, atExpiry, 'expired border stops rendering');
    Registry.remove('pb3');
  } finally { delete zoneDatabase.zones['SteveB']; clearBorderVisuals('SteveB'); }
});
