// Simulation test for behavior_packs/Javascript For Bedrock BP/scripts/main.js
// Pattern follows uhcrun-dev/test/unit/playerlifecycle.test.js: import the
// real pack, emit real world events with a fake player, assert on the calls
// the addon made and on the state it wrote. No game needed.
// Run with: node test/unit.js main.test

import test from 'node:test';
import assert from 'node:assert/strict';

import { __test, makePlayer, captureConsole, joinPlayer, leavePlayer, resetWorld } from '../support.js';
import { Registry } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { zoneDatabase } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
import { loadSpawnProtec } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
import { PROPERTY } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/config.js';

// Importing the real entry registers every router handler, like the game does.
import '../../../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

function startup() {
   __test.advanceTicks(1); // tick 1 of the staggered Startup.js load chain; explicit loads below cover the rest
   zoneDatabase.load();
   loadSpawnProtec();
}

test('worldLoad initializes the registry from online players', (t) => {
   resetWorld();
   startup();
   const player = makePlayer({ id: 'p-worldload', name: 'WorldLoad' });
   __test.worldPlayers.push(player);
   __test.emit('afterEvents', 'worldLoad', {});
   assert.equal(Registry.get(player.id)?.player, player);
   t.after(() => Registry.remove(player.id));
});

test('initial spawn registers the player and stamps play-time', (t) => {
   resetWorld();
   startup();
   const player = makePlayer({ id: 'p-join', name: 'Joiner', tags: ['rank:VIP'] });
   __test.worldPlayers.push(player);

   joinPlayer(player);

   // events/index.js: playerSpawn -> Registry.add + afterPlayerJoin handlers
   assert.equal(Registry.get(player.id)?.player, player);
   // nametag/core/nametag.js: rank tag becomes the nameTag prefix
   assert.match(player.nameTag, /Joiner$/);
   // playerTime: first join / last join are written as dynamic properties
   assert.ok(player.getDynamicProperty(PROPERTY.FIRST_JOIN) > 0);
   assert.equal(player.getDynamicProperty(PROPERTY.FIRST_JOIN), player.getDynamicProperty(PROPERTY.LAST_JOIN));
   assert.ok(player.getDynamicProperty(PROPERTY.LAST_SEEN) > 0);

   t.after(() => {
      leavePlayer(player);
      Registry.remove(player.id);
   });
});

test('non-initial spawn does not re-run join-only handlers', (t) => {
   resetWorld();
   startup();
   const player = makePlayer({ id: 'p-respawn', name: 'Respawner' });
   __test.worldPlayers.push(player);

   joinPlayer(player, { initialSpawn: false });

   assert.equal(Registry.get(player.id)?.player, player);
   assert.equal(player.getDynamicProperty(PROPERTY.FIRST_JOIN), undefined);

   t.after(() => {
      leavePlayer(player);
      Registry.remove(player.id);
   });
});

test('chat !help cancels the message and answers the sender', (t) => {
   resetWorld();
   startup();
   const { errors } = captureConsole(t);
   const player = makePlayer({ id: 'p-help', name: 'Helper' });
   __test.worldPlayers.push(player);
   joinPlayer(player);

   const event = { sender: player, message: '!help' };
   __test.emit('beforeEvents', 'chatSend', event);

   assert.equal(event.cancel, true);
   assert.ok(player.messages.length > 0, 'help text was sent');
   assert.match(player.messages.join('\n'), /Help|help/);
   assert.deepEqual(errors, []);

   const plain = { sender: player, message: 'hello' };
   __test.emit('beforeEvents', 'chatSend', plain);
   assert.equal(plain.cancel, undefined);

   t.after(() => {
      leavePlayer(player);
      Registry.remove(player.id);
   });
});

test('leave removes the registry entry and stamps last seen', (_t) => {
   resetWorld();
   startup();
   const player = makePlayer({ id: 'p-leave', name: 'Leaver' });
   __test.worldPlayers.push(player);
   joinPlayer(player);
   const firstJoin = player.getDynamicProperty(PROPERTY.FIRST_JOIN);
   assert.ok(firstJoin > 0);

   leavePlayer(player);
   __test.advanceTicks(1);

   assert.equal(Registry.get(player.id), null);
   assert.ok(player.getDynamicProperty(PROPERTY.LAST_SEEN) >= firstJoin);
   assert.equal(__test.worldPlayers.includes(player), false);
});
