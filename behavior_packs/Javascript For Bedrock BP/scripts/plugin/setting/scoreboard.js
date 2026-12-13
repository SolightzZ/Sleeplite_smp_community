import { DisplaySlotId, ObjectiveSortOrder, world } from '@minecraft/server';
import { logError } from '../../shared/logger.js';
import { cache } from '../../shared/cache.js';

const OBJECTIVE_DEATHS = 'Deaths';
const OBJECTIVE_DEATHS_PLUS = 'DeathsPlus';

export const hasDisplayObjective = (slotId, objectiveId) => {
   const slot = world.scoreboard.getObjectiveAtDisplaySlot(slotId);
   if (!slot || !slot.objective) return false;

   return slot.objective.id === objectiveId;
};

export const sidebarShowsDeaths = () => hasDisplayObjective(DisplaySlotId.Sidebar, OBJECTIVE_DEATHS);
export const belowNameShowsDeaths = () => hasDisplayObjective(DisplaySlotId.BelowName, OBJECTIVE_DEATHS_PLUS);

const getOrCreateDeathsObjective = (id, player) => {
   try {
      return cache.getOrCreateObjective(id);
   } catch (error) {
      cache.sendMessage(player, `§c[x] ไม่สามารถสร้าง Scoreboard '${id}' ได้`);
      logError('setting', 'objective_create_error ' + id, error);
      return undefined;
   }
};

/** Both objectives, or undefined when one of them cannot be made. */
export const ensureDeathsObjectives = (player) => {
   const deathsObjective = getOrCreateDeathsObjective(OBJECTIVE_DEATHS, player);
   if (!deathsObjective) return undefined;
   const deathsPlusObjective = getOrCreateDeathsObjective(OBJECTIVE_DEATHS_PLUS, player);
   if (!deathsPlusObjective) return undefined;

   return { deathsObjective, deathsPlusObjective };
};

const setSlot = (slotId, objective, on) => {
   if (on) {
      world.scoreboard.setObjectiveAtDisplaySlot(slotId, {
         objective,
         sortOrder: ObjectiveSortOrder.Descending,
      });
      return;
   }

   world.scoreboard.clearObjectiveAtDisplaySlot(slotId);
};

export const updateServerSettings = (values, { deathsObjective, deathsPlusObjective }) => {
   const [showCoordinates, showDaysPlayed, showSidebarDeaths, showBelowNameDeaths] = values;

   world.gameRules.showCoordinates = showCoordinates;
   world.gameRules.showDaysPlayed = showDaysPlayed;

   setSlot(DisplaySlotId.Sidebar, deathsObjective, showSidebarDeaths);
   setSlot(DisplaySlotId.BelowName, deathsPlusObjective, showBelowNameDeaths);
};
