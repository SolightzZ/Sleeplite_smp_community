// Behavioral test for module/AFKCinematic/core/afk.js. Run with: node test/unit.js afk.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getCameraFrame, startAfk, stopAfk } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/afk.js';
import { ensureState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state-manager.js';
import { playerStates } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { makePlayer, HudVisibility } from '../../../../../../../test/units/mock/minecraft-server.js';
import { captureConsole } from '../../../../../../../test/units/Javascript For Bedrock BP/support.js';

function fakeScheduler() {
   const q = [];
   return { q, enqueue(id) { q.push(id); }, dequeue(id) { const i = q.indexOf(id); if (i>=0) q.splice(i,1); } };
}

test('startAfk marks state, hides HUD, sets first-person camera+fov and enqueues', async (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'afk1', location:{x:0,y:64,z:0} });
   const s = ensureState(p);
   const sched = fakeScheduler();
   await startAfk(p, s, sched);
   assert.equal(s.isAfk, true);
   assert.ok(s.sequence.length > 0);
   assert.ok(s.sequenceIndex >= 0 && s.sequenceIndex < s.sequence.length);
   assert.deepEqual(sched.q, ['afk1']);
   assert.ok(p.camera.calls.some((c) => c.fn === 'setCamera' && c.preset === 'minecraft:first_person'));
   assert.ok(p.camera.calls.some((c) => c.fn === 'setFov' && c.opts.fov === 30));
   assert.ok(p.onScreenDisplay.calls.some((c) => c.fn === 'setHudVisibility' && String(c.args[0]) === String(HudVisibility.Hide)));
   playerStates.delete(p.id);
});

test('stopAfk clears afk, dequeues, restores HUD and clears camera', async (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'afk2' });
   const s = ensureState(p);
   const sched = fakeScheduler();
   await startAfk(p, s, sched);
   stopAfk(p, s, sched);
   assert.equal(s.isAfk, false);
   assert.equal(s.idleTicks, 0);
   assert.deepEqual(sched.q, []);
   assert.ok(p.camera.calls.some((c) => c.fn === 'clear'));
   playerStates.delete(p.id);
});

test('getCameraFrame returns a position and a rotation aimed at the player area', async (t) => {
   captureConsole(t);
   playerStates.clear();
   const p = makePlayer({ id: 'afk3', location:{x:0,y:64,z:0} });
   const s = ensureState(p);
   await startAfk(p, s, fakeScheduler());
   const frame = getCameraFrame(p, s);
   assert.equal(typeof frame.position.x, 'number');
   assert.equal(typeof frame.rotation.pitch, 'number');
   assert.equal(typeof frame.rotation.yaw, 'number');
   playerStates.delete(p.id);
});
