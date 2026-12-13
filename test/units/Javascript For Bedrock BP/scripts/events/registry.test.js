// Unit test for the player registry of the main pack.
// Run with: node test/unit.js registry

import test from 'node:test';
import assert from 'node:assert/strict';

import { Registry } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { __test } from '../../../mock/minecraft-server.js';

const makePlayer = (id) => ({ id, isValid: true, typeId: 'minecraft:player' });

test('add stores one entry per player id', () => {
   const player = makePlayer('registry-1');
   Registry.add(player);
   Registry.add(player);

   const entry = Registry.get(player.id);
   assert.equal(entry.player, player);
   assert.deepEqual(entry.data, { kills: 0, deaths: 0, coins: 0, afkTicks: 0 });
   assert.equal(Registry.getPlayers().filter((p) => p.id === 'registry-1').length, 1);
});

test('add ignores an invalid player', () => {
   Registry.add({ id: 'registry-2', isValid: false });
   assert.equal(Registry.get('registry-2'), null);
});

test('get returns null for an unknown id', () => {
   assert.equal(Registry.get('registry-missing'), null);
});

test('remove drops the entry', () => {
   const player = makePlayer('registry-3');
   Registry.add(player);
   Registry.remove(player.id);
   assert.equal(Registry.get(player.id), null);
});

test('sweep removes only the invalid players', () => {
   const good = makePlayer('registry-4');
   const bad = makePlayer('registry-5');
   Registry.add(good);
   Registry.add(bad);
   bad.isValid = false;

   Registry.sweep();

   assert.equal(Registry.get('registry-4').player, good);
   assert.equal(Registry.get('registry-5'), null);
});

test('init adds the players of the world', () => {
   __test.reset();
   const player = makePlayer('registry-6');
   __test.worldPlayers.push(player);

   Registry.init();

   assert.equal(Registry.get('registry-6').player, player);
   __test.reset();
});

test('getPlayers returns a copy callers may mutate or store', () => {
   Registry.add(makePlayer('registry-copy-1'));
   Registry.add(makePlayer('registry-copy-2'));

   const first = Registry.getPlayers().filter((p) => p.id.startsWith('registry-copy-'));
   first.length = 0;

   const second = Registry.getPlayers().filter((p) => p.id.startsWith('registry-copy-')).map((p) => p.id);
   assert.deepEqual(second, ['registry-copy-1', 'registry-copy-2']);
});

test('a stored getPlayers result is unchanged after the player is removed', () => {
   const player = makePlayer('registry-store-1');
   Registry.add(player);

   const stored = Registry.getPlayers();
   Registry.remove(player.id);

   assert.ok(stored.some((p) => p.id === 'registry-store-1'), 'stored copy still holds the player');
   assert.ok(!Registry.getPlayers().some((p) => p.id === 'registry-store-1'), 'fresh call no longer lists the player');
});

test('players added after an earlier call in the same tick are visible at once', () => {
   const before = Registry.getPlayers().filter((p) => p.id === 'registry-mid-1').length;
   assert.equal(before, 0);

   Registry.add(makePlayer('registry-mid-1'));

   const after = Registry.getPlayers().filter((p) => p.id === 'registry-mid-1').length;
   assert.equal(after, 1);
});
