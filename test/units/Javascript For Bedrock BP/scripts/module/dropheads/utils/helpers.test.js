// Behavioral test for module/dropheads/utils/helpers.js. Run with: node test/unit.js helpers.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { worldName, posInt, getKillerName } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/utils/helpers.js';
import { makePlayer, EntityDamageCause } from '../../../../../mock/minecraft-server.js';

test('posInt floors coordinates incl. negatives', () => {
   assert.deepEqual(posInt({x:1.9,y:64.1,z:-2.5}), {x:1,y:64,z:-3});
});
test('worldName: known dimensions, else formatted id, empty -> Unknown', () => {
   assert.equal(worldName('minecraft:overworld'), 'Overworld');
   assert.equal(worldName('minecraft:nether'), 'Nether');
   assert.equal(worldName('minecraft:the_end'), 'The End');
   assert.equal(worldName('minecraft:custom_dim'), 'Custom Dim');
   assert.equal(worldName(''), 'Unknown');
   assert.equal(worldName(null), 'Unknown');
});
test('getKillerName: player killer, suicide, mob, causes, unknown cause', () => {
   const victim = makePlayer({ id: 'v1', name: 'Victim' });
   const killer = makePlayer({ id: 'k1', name: 'Slayer' });
   assert.equal(getKillerName(victim, { damagingEntity: killer }), 'Slayer');
   assert.equal(getKillerName(victim, { damagingEntity: victim }), 'Suicide');
   const zombie = { isValid: true, typeId: 'minecraft:zombie' };
   assert.equal(getKillerName(victim, { damagingEntity: zombie }), 'Zombie');
   assert.equal(getKillerName(victim, { cause: EntityDamageCause.fall }), 'Fall Damage');
   assert.equal(getKillerName(victim, { cause: EntityDamageCause.lava }), 'Lava');
   assert.equal(getKillerName(victim, { cause: EntityDamageCause.void }), 'The Void');
   assert.equal(getKillerName(victim, { cause: EntityDamageCause.fireTick }), 'Fire');
   assert.equal(getKillerName(victim, { cause: EntityDamageCause.entityExplosion }), 'Entity Explosion');
   assert.equal(getKillerName(victim, { cause: 'minecraft:magic_hit' }), 'Magic Hit');
   assert.equal(getKillerName(victim, null), 'The Void'); // switch default in source
});
