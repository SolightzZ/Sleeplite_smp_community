import { world } from '@minecraft/server';
import { logError } from './logger.js';

// Safe lookup: a missing objective or a broken scoreboard must not throw.
export function getObjective(name) {
   try {
      return world.scoreboard.getObjective(name);
   } catch {
      return undefined;
   }
}

// Read a player's score. A new participant is created at 0.
export function getPlayerScore(player, objective, tag) {
   if (!objective) return 0;

   const identity = player?.scoreboardIdentity;
   if (!identity) return 0;

   try {
      if (!objective.hasParticipant(identity)) {
         objective.setScore(identity, 0);
         return 0;
      }

      return objective.getScore(identity) || 0;
   } catch (error) {
      if (tag) logError(tag, 'getPlayerScore', error);
      return 0;
   }
}

// Add to a score. `target` is a player, an identity or a fake-player name.
export function addScore(objective, target, amount, tag) {
   if (!objective) return false;

   try {
      objective.addScore(target, amount);
      return true;
   } catch (error) {
      if (tag) logError(tag, 'addScore', error);
      return false;
   }
}
