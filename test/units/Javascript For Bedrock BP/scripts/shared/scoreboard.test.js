// Behavioral test for shared/scoreboard.js. Run with: node test/unit.js shared/scoreboard

import test from 'node:test';
import assert from 'node:assert/strict';
import { addScore, getObjective, getPlayerScore } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/scoreboard.js';
import { captureConsole } from '../../../../../test/units/Javascript For Bedrock BP/support.js';
import { world } from '../../../../../test/units/mock/minecraft-server.js';

const makePlayer = (scoreboardIdentity) => ({ id: 'sb-1', scoreboardIdentity });

test('getObjective returns the objective by name', () => {
   const objective = world.scoreboard.getObjective('SharedSb') ?? world.scoreboard.addObjective('SharedSb', 'SharedSb');
   assert.equal(getObjective('SharedSb'), objective);
   assert.equal(getObjective('NoSuchObjective'), undefined);
});

test('getObjective returns undefined when the scoreboard throws', (t) => {
   captureConsole(t);
   const original = world.scoreboard.getObjective;
   world.scoreboard.getObjective = () => {
      throw new Error('board broke');
   };
   t.after(() => {
      world.scoreboard.getObjective = original;
   });

   assert.equal(getObjective('Deaths'), undefined);
});

test('getPlayerScore returns 0 without an objective or identity', () => {
   assert.equal(getPlayerScore(makePlayer(undefined), undefined), 0);
   assert.equal(getPlayerScore(makePlayer(undefined), { hasParticipant: () => true, getScore: () => 9 }), 0);
});

test('getPlayerScore creates a missing participant at 0, then reads the score', () => {
   const calls = [];
   const objective = {
      hasParticipant: () => false,
      setScore: (id, value) => calls.push([id, value]),
      getScore: () => 7,
   };
   const player = makePlayer({ id: 'identity-1' });
   assert.equal(getPlayerScore(player, objective), 0);
   assert.deepEqual(calls, [[player.scoreboardIdentity, 0]]);

   const existing = { hasParticipant: () => true, setScore: () => {}, getScore: () => 7 };
   assert.equal(getPlayerScore(player, existing), 7);
});

test('getPlayerScore logs a broken read and returns 0', (t) => {
   const c = captureConsole(t);
   const broken = {
      hasParticipant: () => true,
      setScore: () => {},
      getScore: () => {
         throw new Error('score broke');
      },
   };
   assert.equal(getPlayerScore(makePlayer({ id: 'identity-2' }), broken, 'TagS'), 0);
   assert.ok(c.errors.some((l) => l.includes('[TagS] getPlayerScore')));
});

test('addScore adds and returns true; a broken objective returns false', (t) => {
   const c = captureConsole(t);
   const added = [];
   const objective = { addScore: (target, amount) => added.push([target, amount]) };
   assert.equal(addScore(objective, 'Steve', 2), true);
   assert.deepEqual(added, [['Steve', 2]]);

   const broken = {
      addScore: () => {
         throw new Error('add broke');
      },
   };
   assert.equal(addScore(broken, 'Steve', 1, 'TagS'), false);
   assert.ok(c.errors.some((l) => l.includes('[TagS] addScore')));

   assert.equal(addScore(undefined, 'Steve', 1), false);
});
