// Multiplayer load scenarios for the main pack, driven through the real
// router in events/index.js: spawn N players at once, fire real events from
// each one, then leave and check nothing leaks.
// Scenarios: Single Player (1), Small (5), Medium (16), Large (40), Stress (50+).
// Load is measured with __test.stats() (real Node time + mock call counts).
// These numbers are NOT game TPS/CPU; real performance needs the game/BDS.
//
// Run: node test/unit.js multiplayer

import test from 'node:test';
import assert from 'node:assert/strict';

import { __test, captureConsole, spawnPlayers, leaveAllPlayers, leavePlayer, resetWorld } from '../support.js';
import { Registry } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { zoneDatabase } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
import { loadSpawnProtec, updateConfigSpawnProtec } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
import { PROPERTY } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/config.js';

// Importing the real entry registers every router handler, like the game does.
import '../../../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

function startup() {
   __test.advanceTicks(1); // system.run in Startup.js + vanillaItems cache warm-up
   zoneDatabase.load();
   loadSpawnProtec();
   updateConfigSpawnProtec({ enabled: false });
}

// One scenario run: spawn `count` players, give each their own state, fire
// one chat event per player, advance ticks, then leave everyone and check
// the registry and the world list are empty again.
function runScenario(t, count, label) {
   resetWorld();
   startup();
   const { errors } = captureConsole(t);
   __test.resetStats();

   const players = spawnPlayers(count);
   assert.equal(__test.worldPlayers.length, count, label + ': world holds every spawned player');
   assert.equal(Registry.getPlayers().length, count, label + ': registry holds every spawned player');

   // Per-player isolation: one player's data must not appear on another.
   const first = players[0];
   first.addTag('stress-marker');
   players.forEach((player, i) => player.setDynamicProperty('mp-index', i));
   players.forEach((player, i) => {
      assert.equal(player.getDynamicProperty('mp-index'), i, label + ': player ' + i + ' keeps its own data');
   });
   assert.equal(players.slice(1).every((p) => !p.hasTag('stress-marker')), true, label + ': tag does not leak to others');
   for (const player of players) {
      assert.ok(player.getDynamicProperty(PROPERTY.FIRST_JOIN) > 0, label + ': every player got first-join stamped');
   }

   // One real event per player through the router (plain chat is left alone).
   for (const player of players) {
      const event = { sender: player, message: 'hello from ' + player.name };
      __test.emit('beforeEvents', 'chatSend', event);
      assert.equal(event.cancel, undefined, label + ': plain chat not canceled for ' + player.id);
   }

   __test.advanceTicks(20);

   const during = __test.stats();
   assert.equal(during.players, count, label + ': stats sees every player');
   assert.ok(during.msTotal >= 0, label + ': elapsed time recorded');
   assert.ok(during.callbacks >= 1, label + ': scheduled callbacks ran');
   assert.ok(during.handlerCalls >= count, label + ': handlers ran for every join/chat');
   assert.deepEqual(errors, [], label + ': no console error during the scenario');

   const listenersBefore = __test.totalListeners();
   leaveAllPlayers(players);
   __test.advanceTicks(1);

   assert.equal(__test.worldPlayers.length, 0, label + ': world empty after everyone leaves');
   assert.equal(Registry.getPlayers().length, 0, label + ': registry empty after everyone leaves');
   for (const player of players) {
      assert.equal(Registry.get(player.id), null, label + ': no registry entry left for ' + player.id);
   }
   assert.equal(__test.totalListeners(), listenersBefore, label + ': no listener leak after leave');
   assert.deepEqual(errors, [], label + ': no console error on leave');

   return { players, during };
}

test('Single Player (1): join, chat, leave', (t) => {
   const { players, during } = runScenario(t, 1, 'Single Player | 1 Player');
   assert.equal(players.length, 1);
   assert.ok(during.ticks >= 20, 'simulation ticks advanced');
});

test('Small Multiplayer (5): each player isolated, leave leaves nothing', (t) => {
   runScenario(t, 5, 'Small Multiplayer | 5 Players');
});

test('Medium Multiplayer (16): each player isolated, leave leaves nothing', (t) => {
   runScenario(t, 16, 'Medium Multiplayer | 16 Players');
});

test('Large Multiplayer (40): each player isolated, leave leaves nothing', (t) => {
   runScenario(t, 40, 'Large Multiplayer | 40 Players');
});

test('world not ready: dimension lookup fails, no crash, chat still answered', (t) => {
   resetWorld();
   startup();
   const { errors } = captureConsole(t);
   const [player] = spawnPlayers(1);

   // World not ready: world.getDimension() throws (mock failDimensionLookup).
   __test.failDimensionLookup(new Error('Dimension lookup failed'));
   const event = { sender: player, message: '!help' };
   assert.doesNotThrow(() => __test.emit('beforeEvents', 'chatSend', event));
   assert.equal(event.cancel, true);
   assert.ok(player.messages.length > 0, 'help text sent even though dimension lookup failed');
   __test.failDimensionLookup(null);
   assert.deepEqual(errors, [], 'help path logs no error when the world is not ready');

   leaveAllPlayers([player]);
});

test('invalid player: chat and spawn from a non-valid player are ignored', (t) => {
   resetWorld();
   startup();
   captureConsole(t);
   const [player] = spawnPlayers(1);
   const before = Registry.getPlayers().length;

   const ghost = { id: 'ghost-1', name: 'Ghost', isValid: false, typeId: 'minecraft:player' };
   __test.emit('afterEvents', 'playerSpawn', { player: ghost, initialSpawn: true });
   assert.equal(Registry.get(ghost.id), null, 'invalid player is not registered');
   assert.equal(Registry.getPlayers().length, before, 'registry size unchanged');

   const chat = { sender: ghost, message: '!help', cancel: false };
   __test.emit('beforeEvents', 'chatSend', chat);
   assert.equal(chat.cancel, false, 'invalid sender does not trigger commands');

   leaveAllPlayers([player]);
   assert.equal(Registry.getPlayers().length, 0);
});

test('Stress Test (50+): 60 players, middle player leaves first', (t) => {
   resetWorld();
   startup();
   const { errors } = captureConsole(t);
   __test.resetStats();

   const players = spawnPlayers(60);
   assert.equal(__test.worldPlayers.length, 60);
   assert.equal(Registry.getPlayers().length, 60);

   // Half leave, the rest keep playing: state of the rest must stay intact.
   const leavers = players.filter((_, i) => i % 2 === 0);
   const stayers = players.filter((_, i) => i % 2 === 1);
   for (const player of leavers) leavePlayer(player);
   __test.advanceTicks(10);

   assert.equal(__test.worldPlayers.length, stayers.length);
   assert.equal(Registry.getPlayers().length, stayers.length);
   for (const player of stayers) {
      assert.ok(player.getDynamicProperty(PROPERTY.FIRST_JOIN) > 0, 'stayer ' + player.id + ' keeps its data');
      const event = { sender: player, message: 'still here' };
      __test.emit('beforeEvents', 'chatSend', event);
      assert.equal(event.cancel, undefined, 'stayer ' + player.id + ' chat still works');
   }

   const during = __test.stats();
   assert.ok(during.handlerCalls >= 60, 'handlers ran for every spawn');
   assert.deepEqual(errors, [], 'no console error under stress');

   leaveAllPlayers(stayers);
   assert.equal(__test.worldPlayers.length, 0);
   assert.equal(Registry.getPlayers().length, 0);
});
