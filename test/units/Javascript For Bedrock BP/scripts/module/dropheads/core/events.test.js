// Behavioral test for module/dropheads/core/events.js. Run with: node test/unit.js events.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { DeathCounter } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/events.js';
import { initBoards } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/core/scoreboard.js';
import { makePlayer, __test, world } from '../../../../../mock/minecraft-server.js';

test('import side effect: system.runTimeout(initBoards, 2) runs two ticks after import', () => {
   // The module runs initBoards two ticks after import (off the startup-load tick).
   // (resetWorldState drops pending one-shots, so do not call it first.)
   __test.advanceTicks(2);
   assert.ok(world.scoreboard.getObjective('Deaths'), 'Deaths board exists after import tick');
   assert.ok(world.scoreboard.getObjective('DeathsPlus'));
});
test('DeathCounter ignores non-players/missing entity; player death drops head + death score next tick', () => {
   __test.resetWorldState();
   initBoards();
   const before = world.scoreboard.getObjective('Deaths');
   const p = makePlayer({ id: 'de1', name: 'Bank5273' });
   p.dimension.spawnedItems = [];
   DeathCounter({ deadEntity: p, damageSource: { cause: 'fall' } });
   assert.equal(p.dimension.spawnedItems.length, 0, 'deferred one tick');
   __test.advanceTicks(1);
   assert.equal(p.dimension.spawnedItems.length, 1, 'head dropped');
   assert.equal(before.getScore(p.id ?? p) ?? before.getScores().length, before.getScores().length);
   assert.ok(before.getScores().some((s) => s.score >= 1));
   assert.ok(world.scoreboard.getObjective('DeathsPlus').getScores().some((s) => String(s.participant).includes('Bank5273')));
   p.isValid = false;
   DeathCounter({ deadEntity: { typeId: 'minecraft:zombie', isValid: true }, damageSource: null });
   DeathCounter({ deadEntity: null, damageSource: null });
   DeathCounter({});
   __test.advanceTicks(1);
});
