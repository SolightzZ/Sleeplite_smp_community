// Behavioral test for module/AFKCinematic/core/poller.js. Run with: node test/unit.js poller.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { handleIdlePoller, startCinematicNow } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/poller.js';
import { ensureState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state-manager.js';
import { playerStates } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

test('startCinematicNow starts afk once; second call only sends a message', (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'pol1' });
   Registry.add(p);
   startCinematicNow(p);
   const s = playerStates.get(p.id);
   assert.equal(s.isAfk, true);
   const before = p.messages.length;
   startCinematicNow(p);
   assert.ok(p.messages.length > before);
   Registry.remove(p.id);
   playerStates.delete(p.id);
});

test('startCinematicNow ignores an invalid player: no state created', (t) => {
   captureConsole(t);
   playerStates.clear();
   const bad = makePlayer({ id: 'pol-bad', isValid: false });
   Registry.add(bad);
   startCinematicNow(null);
   startCinematicNow(bad);
   assert.equal(playerStates.has(bad.id), false, 'no afk state for invalid player');
   assert.equal(bad.messages.length, 0);
   Registry.remove(bad.id);
});

test('handleIdlePoller counts idle ticks and warns near the limit', (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'pol2', location:{x:0,y:64,z:0} });
   __test.worldPlayers.push(p);
   Registry.add(p);
   const s = ensureState(p);
   s.idleSecondsCache = 1; s.warningSecondsCache = 1; // warn/trigger within 20 ticks
   handleIdlePoller();
   assert.ok(s.idleTicks >= 1);
   for (let i = 0; i < 25 && !s.isAfk; i++) handleIdlePoller();
   assert.equal(s.isAfk, true);
   Registry.remove(p.id);
   __test.worldPlayers.length = 0;
   playerStates.delete(p.id);
});

test('handleIdlePoller resets idle when the player moves', (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'pol3', location:{x:0,y:64,z:0} });
   __test.worldPlayers.push(p);
   Registry.add(p);
   const s = ensureState(p);
   s.idleTicks = 50;
   p.location = {x:10,y:64,z:0};
   handleIdlePoller();
   assert.equal(s.idleTicks, 0);
   Registry.remove(p.id);
   __test.worldPlayers.length = 0;
   playerStates.delete(p.id);
});

