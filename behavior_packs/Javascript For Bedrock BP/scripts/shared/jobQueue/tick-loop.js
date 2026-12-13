import { BlockPermutation, system } from '@minecraft/server';
import { logError } from '../logger.js';
import { pcheck } from '../player.js';

let _airPermutation;

const resolveAir = () => _airPermutation || (_airPermutation = BlockPermutation.resolve('minecraft:air'));

const computeBlocksPerTick = (cfg, totalJobs) => {
   const loadFactor = Math.max(1, Math.floor(totalJobs / 4));
   return Math.max(1, Math.ceil(cfg.blocksPerTickBase / loadFactor));
};

const isBudgetSpent = (startTime, tickBudgetMs) => Date.now() - startTime > tickBudgetMs;

const isMalformedJob = (job) => !Array.isArray(job.locations) || typeof job.index !== 'number';

const isStaleJob = (job, cfg) => !pcheck(job.player) || system.currentTick - job.startTick > cfg.jobTimeoutTicks;

/**
 * Shared per-tick job loop. The module supplies only what differs between
 * its jobs; everything else (guards, timeouts, budgets, block quota,
 * durability bookkeeping, removal) lives here once.
 *
 * hooks:
 * - `tag` / `crashMessage`: log tag and outer-catch message
 * - `cfg`: `{ blocksPerTickBase, tickBudgetMs, jobTimeoutTicks, maxJobsPerTick? }`
 * - `getTool(job)`: the held tool if the job may continue, else falsy
 * - `advanceScan(job, ctx)` (optional): continue an unfinished scan;
 *   ctx is `{ startTime, tickBudgetMs }`
 * - `breakBlock(job, loc, AIR)`: break one block; return true if it broke
 * - `damageTool(job, tool, brokenCount)` (optional): wear the tool out
 * - `isFinished(job)`: blocks done AND scan (if any) done
 * - `cleanup(job)`: release pending marks, counts and cooldown for the job
 */
export const processJobQueue = (facade, hooks) => {
   const { tag, cfg, getTool, advanceScan, breakBlock, damageTool, isFinished, cleanup } = hooks;
   const AIR = resolveAir();
   const tickBudgetMs = cfg.tickBudgetMs ?? 5;

   try {
      const totalJobs = facade.getJobQueueLength();
      if (totalJobs === 0) {
         facade.setLastProcessedIndex(0);
         return;
      }

      const blocksPerTick = computeBlocksPerTick(cfg, totalJobs);
      const startTime = Date.now();
      const ctx = { startTime, tickBudgetMs };

      let jobsDone = 0;
      let budgetChecked = 0;
      const maxJobs = Math.min(totalJobs, cfg.maxJobsPerTick ?? 4);

      while (jobsDone < maxJobs && facade.getJobQueueLength() > 0) {
         if (++budgetChecked % 4 === 0 && isBudgetSpent(startTime, tickBudgetMs)) break;

         let lastProcessedIndex = facade.getLastProcessedIndex();
         if (lastProcessedIndex >= facade.getJobQueueLength()) {
            lastProcessedIndex = 0;
            facade.setLastProcessedIndex(0);
         }

         const job = facade.getJob(lastProcessedIndex);
         try {
            if (!job) {
               facade.popJob(lastProcessedIndex);
               continue;
            }

            if (isMalformedJob(job)) {
               logError(tag, 'Dropping malformed job', {
                  playerId: job.playerId,
                  targetId: job.targetId ?? job.typeId,
                  hasLocations: Array.isArray(job.locations),
                  indexType: typeof job.index,
               });
               cleanup(job);
               facade.popJob(lastProcessedIndex);
               continue;
            }

            if (isStaleJob(job, cfg)) {
               cleanup(job);
               facade.popJob(lastProcessedIndex);
               continue;
            }

            const tool = getTool(job);
            if (!tool) {
               cleanup(job);
               facade.popJob(lastProcessedIndex);
               continue;
            }

            if (advanceScan) advanceScan(job, ctx);

            let broken = 0;
            let blockBudgetChecked = 0;
            while (broken < blocksPerTick && job.index < job.locations.length) {
               if (++blockBudgetChecked % 4 === 0 && isBudgetSpent(startTime, tickBudgetMs)) break;
               const loc = job.locations[job.index++];
               if (!loc || typeof loc.x !== 'number') continue;
               if (breakBlock(job, loc, AIR)) broken++;
            }

            if (broken > 0 && damageTool) damageTool(job, tool, broken);

            if (isFinished(job)) {
               cleanup(job);
               facade.popJob(lastProcessedIndex);
            } else {
               facade.incrementLastProcessedIndex();
            }

            jobsDone++;
         } catch (error) {
            // Isolate a failing job: clean it up and move on so one bad
            // job cannot stall the whole module queue until timeout.
            jobsDone++;
            logError(tag, `${hooks.crashMessage ?? 'processJobs crash'} (job isolated)`, error);
            try {
               cleanup(job);
            } catch (cleanupError) {
               logError(tag, 'job cleanup failed', cleanupError);
            }
            facade.popJob(lastProcessedIndex);
            continue;
         }
      }
   } catch (e) {
      logError(tag, hooks.crashMessage ?? 'processJobs crash', e);
   }
};
