// Behavioral test for module/AFKCinematic/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { playerLeaveAfk } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/events.js';
import { ensureState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state-manager.js';
import { playerStates } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { cinematicScheduler } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/scheduler.js';
import { makePlayer } from '../../../../../../../test/units/mock/minecraft-server.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

test('playerLeaveAfk dequeues and deletes state', (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'pol4' });
   ensureState(p);
   cinematicScheduler.enqueue(p.id);
   playerLeaveAfk(p.id);
   assert.equal(playerStates.has(p.id), false);
   assert.equal(cinematicScheduler._ids.includes(p.id), false);
   const sizeBefore = playerStates.size;
   playerLeaveAfk(undefined);
   assert.equal(playerStates.size, sizeBefore, 'undefined id leaves states unchanged');
});
