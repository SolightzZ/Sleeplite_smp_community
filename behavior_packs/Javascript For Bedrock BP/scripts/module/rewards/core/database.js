import { logError, logWarn } from '../../../shared/logger.js';
import { Database } from '../../../shared/database.js';
import { config } from '../config.js';

const rewardCache = new Map();

const _fallback = () => ({ last: null, count: 0 });

function load(player) {
   const cached = rewardCache.get(player.id);
   if (cached !== undefined) return cached;
   let data;
   try {
      data = Database.loadPlayer(player, config.dbKey, _fallback());
   } catch {
      data = _fallback();
   }
   rewardCache.set(player.id, data);
   return data;
}

function save(player, data) {
   rewardCache.set(player.id, data);
   try {
      Database.savePlayer(player, config.dbKey, data);
      return true;
   } catch (error) {
      logError('Rewards', 'Save Error', error);
      return false;
   }
}

function evict(playerId) {
   rewardCache.delete(playerId);
}

function reset(player) {
   rewardCache.delete(player.id);
   logWarn('Rewards', 'Reward reset: ' + config.dbKey);
   try {
      // JSON.stringify(undefined) is undefined, which deletes the property.
      Database.savePlayer(player, config.dbKey, undefined);
   } catch {
      // ignore
   }
}

export { evict, load, reset, save };
