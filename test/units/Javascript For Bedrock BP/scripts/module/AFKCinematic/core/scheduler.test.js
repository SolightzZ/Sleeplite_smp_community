// Behavioral test for module/AFKCinematic/core/scheduler.js. Run with: node test/unit.js scheduler.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { cinematicScheduler } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/scheduler.js';
import { ensureState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state-manager.js';
import { playerStates } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { makePlayer, __test } from '../../../../../../../test/units/mock/minecraft-server.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

test('enqueue is de-duplicated; dequeue removes and resets the cursor', () => {
   cinematicScheduler.enqueue('sx1'); cinematicScheduler.enqueue('sx1');
   assert.equal(cinematicScheduler._ids.filter((i) => i === 'sx1').length, 1);
   cinematicScheduler.dequeue('sx1');
   assert.equal(cinematicScheduler._ids.includes('sx1'), false);
   const lenAfterFirst = cinematicScheduler._ids.length;
   cinematicScheduler.dequeue('sx1'); // second dequeue: queue unchanged
   assert.equal(cinematicScheduler._ids.length, lenAfterFirst);
});

test('tick removes players that are not afk', (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'sx2' });
   __test.worldPlayers.push(p);
   Registry.add(p);
   ensureState(p); // isAfk false
   cinematicScheduler.enqueue(p.id);
   cinematicScheduler.tick();
   assert.equal(cinematicScheduler._ids.includes(p.id), false);
   Registry.remove(p.id);
   __test.worldPlayers.length = 0;
   playerStates.delete(p.id);
});

test('tick on an empty queue leaves the queue empty', () => {
   cinematicScheduler._ids.length = 0;
   cinematicScheduler.tick();
   assert.deepEqual(cinematicScheduler._ids, []);
});
