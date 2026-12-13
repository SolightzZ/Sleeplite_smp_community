import { logError } from '../../../shared/logger.js';
import { Database } from '../../../shared/database.js';
import { nowUnix } from '../../../shared/datetime.js';
import { Config } from '../config.js';
import { BanState } from './state.js';

export class BanDatabase {
   static load() {
      try {
         const parsed = Database.loadGlobal(Config.dbKey, {});

         const now = nowUnix();
         const cleanData = {};

         for (const [name, entry] of Object.entries(parsed)) {
            if (entry.duration === 0 || entry.expiresAt > now) {
               cleanData[name] = entry;
            }
         }

         if (Object.keys(cleanData).length !== Object.keys(parsed).length) {
            Database.saveGlobal(Config.dbKey, cleanData);
         }

         BanState.rebuildCache(cleanData);
         return cleanData;
      } catch (error) {
         logError('BanDB', 'Load error', error);
         return {};
      }
   }

   static save(data) {
      try {
         Database.saveGlobal(Config.dbKey, data);
      } catch (error) {
         logError('BanDB', 'Save error', error);
      }
   }

   static add(name, reason, duration, adminName) {
      const data = this.load();
      const now = nowUnix();
      data[name] = {
         reason,
         duration,
         bannedAt: now,
         expiresAt: duration === 0 ? 0 : now + duration,
         bannedBy: adminName,
      };
      this.save(data);
   }

   static remove(name) {
      const data = this.load();

      if (!data[name]) return false;
      delete data[name];
      this.save(data);

      return true;
   }

   static get(name) {
      const data = this.load();
      return data[name] ?? null;
   }

   static getAll() {
      this.load();
      return BanState.getAllBans();
   }
}
