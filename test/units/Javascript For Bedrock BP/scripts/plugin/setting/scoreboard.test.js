import test from 'node:test';
import assert from 'node:assert/strict';
import { DisplaySlotId, world } from '../../../../mock/minecraft-server.js';
import {
   belowNameShowsDeaths,
   ensureDeathsObjectives,
   hasDisplayObjective,
   sidebarShowsDeaths,
   updateServerSettings,
} from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting/scoreboard.js';

function objective(id) {
   return world.scoreboard.getObjective(id) ?? world.scoreboard.addObjective(id, id);
}

test('hasDisplayObjective compares the objective id in the slot', () => {
   const deaths = objective('Deaths');
   world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: deaths });

   assert.equal(hasDisplayObjective(DisplaySlotId.Sidebar, 'Deaths'), true);
   assert.equal(hasDisplayObjective(DisplaySlotId.Sidebar, 'Other'), false);
   assert.equal(hasDisplayObjective(DisplaySlotId.BelowName, 'Deaths'), false);
});

test('sidebarShowsDeaths and belowNameShowsDeaths read their own slots', () => {
   world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: objective('Deaths') });
   world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.BelowName, { objective: objective('DeathsPlus') });

   assert.equal(sidebarShowsDeaths(), true);
   assert.equal(belowNameShowsDeaths(), true);
});

test('ensureDeathsObjectives returns both objectives', () => {
   const result = ensureDeathsObjectives({ });

   assert.equal(result.deathsObjective.id, 'Deaths');
   assert.equal(result.deathsPlusObjective.id, 'DeathsPlus');
});

test('updateServerSettings sets game rules and both display slots', () => {
   world.gameRules.showCoordinates = false;
   world.gameRules.showDaysPlayed = false;

   updateServerSettings([true, false, true, true], ensureDeathsObjectives({}));

   assert.equal(world.gameRules.showCoordinates, true);
   assert.equal(world.gameRules.showDaysPlayed, false);
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.Sidebar).objective.id, 'Deaths');
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.BelowName).objective.id, 'DeathsPlus');

   updateServerSettings([false, true, false, false], ensureDeathsObjectives({}));

   assert.equal(world.gameRules.showCoordinates, false);
   assert.equal(world.gameRules.showDaysPlayed, true);
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.Sidebar), undefined);
   assert.equal(world.scoreboard.getObjectiveAtDisplaySlot(DisplaySlotId.BelowName), undefined);
});
