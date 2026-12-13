// Unit test for the shared API cache of the main pack.
// Run with: node test/unit.js cache
//
// The cache keeps values for the length of one tick, so the test moves the
// clock with __test.advanceTicks() to show when a value is read again.

import test from 'node:test';
import assert from 'node:assert/strict';

import { cache } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js';
import { EntityComponentTypes, world, __test } from '../../../mock/minecraft-server.js';

test('getDimension keeps one object per dimension', () => {
   const first = cache.getDimension('overworld');
   const second = cache.getDimension('overworld');
   assert.equal(first, second);
   assert.notEqual(first, cache.getDimension('nether'));
});

test('getComponent asks the entity once, then keeps the result', () => {
   let calls = 0;
   const component = { kind: 'inventory' };
   const entity = {
      getComponent(typeId) {
         calls++;
         assert.equal(typeId, EntityComponentTypes.Inventory);
         return component;
      },
   };

   assert.equal(cache.getComponent(entity, EntityComponentTypes.Inventory), component);
   assert.equal(cache.getComponent(entity, EntityComponentTypes.Inventory), component);
   assert.equal(calls, 1);
});

test('getComponent returns undefined for a missing entity', () => {
   assert.equal(cache.getComponent(undefined, EntityComponentTypes.Inventory), undefined);
});

test('a dynamic property is read once per tick', () => {
   world.setDynamicProperty('unit-cache-read', 1);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 1);

   // Written behind the cache: the old value stays for this tick.
   world.setDynamicProperty('unit-cache-read', 2);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 1);

   __test.advanceTicks(1);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 2);
});

test('setDynamicProperty writes and caches in the same tick', () => {
   cache.setDynamicProperty('unit-cache-write', 'hello');
   assert.equal(world.getDynamicProperty('unit-cache-write'), 'hello');
   assert.equal(cache.getDynamicProperty('unit-cache-write'), 'hello');
});

test('getPlayers is stable inside one tick and refreshed after it', () => {
   __test.worldPlayers.push({ id: 'unit-cache-p1' });

   const first = cache.getPlayers();
   assert.equal(first.length, 1);

   __test.worldPlayers.push({ id: 'unit-cache-p2' });
   assert.equal(cache.getPlayers().length, 1);

   __test.advanceTicks(1);
   assert.equal(cache.getPlayers().length, 2);

   __test.worldPlayers.length = 0;
   __test.advanceTicks(1);
});

test('getDefaultSpawnLocation is cached for the tick', () => {
   const spawn = cache.getDefaultSpawnLocation();
   assert.equal(spawn.y, 64);
   assert.equal(cache.getDefaultSpawnLocation(), spawn);
});
