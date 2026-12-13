import { logError, logWarn } from './logger.js';
import { cache } from './cache.js';

// Valid JSON with the wrong shape (e.g. a format change left an array
// under an object key) must fall back, not hand callers a surprise type.
const _shapeMatches = (value, fallback) => {
   if (fallback === null) return value === null || typeof value === 'object';
   if (Array.isArray(fallback)) return Array.isArray(value);
   if (typeof fallback === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value);
   return typeof value === typeof fallback;
};

const _parse = (raw, fallback, key) => {
   if (!raw) return fallback;
   try {
      const parsed = JSON.parse(raw);
      if (!_shapeMatches(parsed, fallback)) {
         logWarn('Database', `shape mismatch for key ${key}: got ${Array.isArray(parsed) ? 'array' : typeof parsed}, using fallback`);
         return fallback;
      }
      return parsed;
   } catch (error) {
      logError('Database', `parse failed for key ${key}`, error);
      return fallback;
   }
};

export class Database {
   static loadGlobal(key, fallback = {}) {
      return _parse(cache.getDynamicProperty(key), fallback, key);
   }

   static saveGlobal(key, value) {
      return cache.setDynamicProperty(key, JSON.stringify(value));
   }

   static loadPlayer(player, key, fallback = {}) {
      return _parse(cache.getPlayerDynamicProperty(player, key), fallback, key);
   }

   static savePlayer(player, key, value) {
      return cache.setPlayerDynamicProperty(player, key, JSON.stringify(value));
   }
}
