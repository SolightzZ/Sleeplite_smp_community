import { logError } from '../../../shared/logger.js';
import { cache } from '../../../shared/cache.js';
import { Durability } from '../../../shared/durability.js';
import { getEnchantLevel } from '../../../shared/enchant.js';
import { getBlockSafe } from '../../../shared/block.js';
import { processJobQueue } from '../../../shared/jobQueue.js';
import { CFG } from '../config.js';
import { JobQueue } from './state.js';
import { getPlayerAxe } from '../utils/inventory.js';
import { cleanupJobState } from './lifecycle.js';

const _spawnAt = { x: 0, y: 0, z: 0 };

// The tick loop, guards and budgets live in shared/jobQueue.js; this file
// only supplies what is specific to tree jobs. The shared malformed-job
// guard therefore covers both modules.
export const processJobs = () =>
   processJobQueue(JobQueue, {
      tag: 'treeCapitator',
      crashMessage: 'processJobs crash',
      cfg: CFG,

      getTool: (job) => getPlayerAxe(job.player) ?? null,

      breakBlock: (job, loc, AIR) => {
         try {
            const block = getBlockSafe(job.dimension, loc);
            if (!block || block.typeId !== job.typeId) return false;

            block.setPermutation(AIR);
            job.brokenCount++;

            _spawnAt.x = loc.x + 0.5;
            _spawnAt.y = loc.y + 0.5;
            _spawnAt.z = loc.z + 0.5;
            job.dimension.spawnItem(cache.createItemStack(job.typeId, 1), _spawnAt);
            return true;
         } catch (error) {
            logError('treeCapitator', 'breakError', error);
            return false;
         }
      },

      damageTool: (job, tool, broken) => {
         const unbreakLevel = getEnchantLevel(tool, 'unbreaking');
         Durability.applyDurabilityDamage(job.player, tool, broken, unbreakLevel);
      },

      isFinished: (job) => job.index >= job.locations.length,

      cleanup: cleanupJobState,
   });
