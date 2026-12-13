// Behavioral simulation tests for the main pack, driven through the real
// router in events/index.js like the game:
//   world.beforeEvents.playerBreakBlock / playerPlaceBlock /
//   playerInteractWithBlock, world.afterEvents.itemUse / playerBreakBlock.
// Run: node --test --import ./test/units/hooks.mjs "test/units/Javascript For Bedrock BP/scripts/simulation.test.js"

import test from 'node:test';
import assert from 'node:assert/strict';

import { __test, makePlayer, makeItem, makeBlock, captureConsole, joinPlayer, leavePlayer, resetWorld, flushMicrotasks, uiTest } from '../support.js';
import { zoneDatabase } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
import { updateConfigSpawnProtec, loadSpawnProtec } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';

import '../../../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

function startup() {
   __test.advanceTicks(1);
   zoneDatabase.load();
   loadSpawnProtec();
   // Default spawn protection (radius 200, break/place/container off) would
   // cancel events before the protection/anvil handlers run. Keep it off
   // unless a spawn-protection test turns it on.
   updateConfigSpawnProtec({ enabled: false });
}

function setupPlayer(t, options) {
   const player = makePlayer(options);
   __test.worldPlayers.push(player);
   joinPlayer(player);
   t.after(() => {
      leavePlayer(player);
   });
   return player;
}

function seedZone(owner, extra = {}) {
   zoneDatabase.zones[owner] = {
      id: `minecraft:overworld:0,64,0`,
      dimension: 'minecraft:overworld',
      location: { x: 0, y: 64, z: 0 },
      start: { x: -10, y: 0, z: -10 },
      end: { x: 10, y: 100, z: 10 },
      owner,
      members: [],
      flags: { break: true, place: true, interact: true, container: true, damage: false },
      ...extra,
   };
}

test('protection zone: stranger break is canceled, owner and admin are allowed', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   seedZone('Owner');
   const block = makeBlock({ typeId: 'minecraft:dirt', location: { x: 5, y: 64, z: 5 } });
   block.isValid = true;

   const stranger = setupPlayer(t, { id: 'sim-stranger', name: 'Stranger' });
   const before = { player: stranger, block };
   __test.emit('beforeEvents', 'playerBreakBlock', before);
   assert.equal(before.cancel, true);

   const owner = setupPlayer(t, { id: 'sim-owner', name: 'Owner' });
   const ownerEvent = { player: owner, block };
   __test.emit('beforeEvents', 'playerBreakBlock', ownerEvent);
   assert.equal(ownerEvent.cancel, undefined);

   const admin = setupPlayer(t, { id: 'sim-admin', name: 'Admin', tags: ['admin'] });
   const adminEvent = { player: admin, block };
   __test.emit('beforeEvents', 'playerBreakBlock', adminEvent);
   assert.equal(adminEvent.cancel, undefined);
});

test('protection zone: place outside any zone is untouched', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = setupPlayer(t, { id: 'sim-far', name: 'FarAway' });
   const block = makeBlock({ typeId: 'minecraft:dirt', location: { x: 500, y: 64, z: 500 } });
   block.isValid = true;

   const event = { player, block, face: 'up' };
   __test.emit('beforeEvents', 'playerPlaceBlock', event);
   assert.equal(event.cancel, undefined);
});

test('spawn protection: non-admin break at spawn is canceled, admin allowed', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   updateConfigSpawnProtec({ radius: 5, enabled: true, flags: { break: false, place: false, container: false } });
   const block = makeBlock({ typeId: 'minecraft:stone', location: { x: 1, y: 64, z: 1 } });
   block.isValid = true;

   const player = setupPlayer(t, { id: 'sim-spawn', name: 'Local' });
   const event = { player, block };
   __test.emit('beforeEvents', 'playerBreakBlock', event);
   assert.equal(event.cancel, true);

   const admin = setupPlayer(t, { id: 'sim-spawn-admin', name: 'Boss', tags: ['admin'] });
   const adminEvent = { player: admin, block };
   __test.emit('beforeEvents', 'playerBreakBlock', adminEvent);
   assert.equal(adminEvent.cancel, undefined);
});

test('spawn protection: far from spawn stays allowed', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   updateConfigSpawnProtec({ radius: 5, enabled: true, flags: { break: false } });
   const block = makeBlock({ typeId: 'minecraft:stone', location: { x: 100, y: 64, z: 100 } });
   block.isValid = true;

   const player = setupPlayer(t, { id: 'sim-outer', name: 'Outer' });
   const event = { player, block };
   __test.emit('beforeEvents', 'playerBreakBlock', event);
   assert.equal(event.cancel, undefined);
});

test('auto replant: mature wheat consumes a seed and replants at growth 0', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = setupPlayer(t, { id: 'sim-farmer', name: 'Farmer', inventory: [makeItem('minecraft:wheat_seeds', { amount: 3 })] });
   const block = makeBlock({ typeId: 'minecraft:wheat', location: { x: 20, y: 64, z: 20 } });
   block.isValid = true;

   __test.emit('afterEvents', 'playerBreakBlock', {
      player,
      block,
      brokenBlockPermutation: block.permutation.withState('growth', 7),
   });

   assert.equal(player._inventory.getItem(0).amount, 2);
   assert.equal(block.typeId, 'minecraft:wheat');
   assert.equal(block.permutation.getState('growth'), 0);
});

test('auto replant: immature crop is not replanted', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = setupPlayer(t, { id: 'sim-young', name: 'Young', inventory: [makeItem('minecraft:wheat_seeds', { amount: 3 })] });
   const block = makeBlock({ typeId: 'minecraft:wheat', location: { x: 20, y: 64, z: 20 } });
   block.isValid = true;

   __test.emit('afterEvents', 'playerBreakBlock', {
      player,
      block,
      brokenBlockPermutation: block.permutation.withState('growth', 3),
   });

   assert.equal(player._inventory.getItem(0).amount, 3);
});

test('sponge: using sponge on targeted water turns it into sponge and consumes one', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const water = makeBlock({ typeId: 'minecraft:water', location: { x: 0, y: 63, z: 1 } });
   water.isValid = true;
   const player = setupPlayer(t, {
      id: 'sim-sponge',
      name: 'Sponger',
      inventory: [makeItem('minecraft:sponge', { amount: 2 })],
      blockFromView: { block: water, face: 'up' },
   });

   __test.emit('afterEvents', 'itemUse', { source: player, itemStack: player._inventory.getItem(0) });

   assert.equal(player._inventory.getItem(0).amount, 1);
   assert.equal(water.typeId, 'minecraft:sponge');
});

test('anvil repair: iron ingot repairs chipped anvil after one tick, sneaking does not', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = setupPlayer(t, { id: 'sim-smith', name: 'Smith', inventory: [makeItem('minecraft:iron_ingot', { amount: 2 })] });
   const block = makeBlock({ typeId: 'minecraft:chipped_anvil', location: { x: 30, y: 64, z: 30 }, states: { damage: 'very_damaged' } });
   block.isValid = true;

   const event = { player, block, itemStack: player._inventory.getItem(0), blockFace: 'up' };
   __test.emit('beforeEvents', 'playerInteractWithBlock', event);
   assert.equal(event.cancel, true);

   __test.advanceTicks(1);
   assert.equal(block.permutation.getState('damage'), 'slightly_damaged');
   assert.equal(player._inventory.getItem(0).amount, 1);
   assert.ok(player.dimension.sounds.some((s) => s.sound === 'random.anvil_use'));

   const sneaky = setupPlayer(t, { id: 'sim-sneaky', name: 'Sneaky', isSneaking: true, inventory: [makeItem('minecraft:iron_ingot', { amount: 1 })] });
   const block2 = makeBlock({ typeId: 'minecraft:damaged_anvil', location: { x: 31, y: 64, z: 30 }, states: { damage: 'very_damaged' } });
   block2.isValid = true;
   const sneakyEvent = { player: sneaky, block: block2, itemStack: sneaky._inventory.getItem(0), blockFace: 'up' };
   __test.emit('beforeEvents', 'playerInteractWithBlock', sneakyEvent);
   assert.equal(sneakyEvent.cancel, undefined);
   __test.advanceTicks(2);
   assert.equal(block2.permutation.getState('damage'), 'very_damaged');
});

test('fullbright: item menu toggles the effect on and off', async (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = setupPlayer(t, { id: 'sim-bright', name: 'Bright', inventory: [makeItem('addon:fullbright_stick', { amount: 1 })] });

   __test.emit('afterEvents', 'itemUse', { source: player, itemStack: player._inventory.getItem(0) });
   __test.advanceTicks(1); await flushMicrotasks(); __test.advanceTicks(1); await flushMicrotasks();
   assert.equal(uiTest.shown.length, 1);
   assert.equal(player.hasTag('bright'), false);

   uiTest.queueResponse({ canceled: false, selection: 0 });
   __test.emit('afterEvents', 'itemUse', { source: player, itemStack: player._inventory.getItem(0) });
   __test.advanceTicks(1); await flushMicrotasks(); __test.advanceTicks(1); await flushMicrotasks();
   assert.equal(player.hasTag('bright'), true);
   assert.ok(player.effects.some((e) => e.effectType === 'night_vision'));

   uiTest.queueResponse({ canceled: false, selection: 0 });
   __test.emit('afterEvents', 'itemUse', { source: player, itemStack: player._inventory.getItem(0) });
   __test.advanceTicks(1); await flushMicrotasks(); __test.advanceTicks(1); await flushMicrotasks();
   assert.equal(player.hasTag('bright'), false);
   assert.equal(player.effects.length, 0);
});

test('fullbright: leave and spawn clear the effect', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const player = makePlayer({ id: 'sim-dim', name: 'Dim' });
   player.addTag('bright');
   player.addEffect('night_vision', 100);
   assert.equal(player.hasTag('bright'), true);

   __test.worldPlayers.push(player);
   joinPlayer(player);
   assert.equal(player.hasTag('bright'), false);
   assert.equal(player.effects.length, 0);
});
