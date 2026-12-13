import { logError } from '../../../shared/logger.js';
import { cinematicScheduler } from './scheduler.js';
import { playerStates } from './state.js';

export function playerLeaveAfk(playerId) {
   try {
      if (!playerId) return;
      cinematicScheduler.dequeue(playerId);
      playerStates.delete(playerId);
   } catch (error) {
      logError('AFKCinematic', 'playerLeaveAfk', error);
   }
}
