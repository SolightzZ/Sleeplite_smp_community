import { logError } from '../../../shared/logger.js';
import { getBlockSafe, getDimLocKey } from '../../../shared/block.js';
import { getHeldItem } from './../../../shared/player.js';
import { Durability } from '../../../shared/durability.js';
import { processJobQueue } from '../../../shared/jobQueue.js';
import { CFG } from '../config.js';
import { JobQueue } from './queue.js';
import { stepVeinScan } from './scanner.js';
import { finalizeAndCleanupState } from './lifecycle.js';

const NO_XP = [0];

// The tick loop, guards and budgets live in shared/jobQueue.js; this file
// only supplies what is specific to vein jobs.
export const processVeinJobs = () =>
   processJobQueue(JobQueue, {
      tag: 'VeinMiner',
      crashMessage: 'processVeinJobs crash',
      cfg: CFG,

      getTool: (job) => {
         const held = getHeldItem(job.player);
         return held && held.typeId === job.pickaxeTypeId ? held : null;
      },

      // Unfinished scan from the break event: walk a little more, and mark
      // the new blocks as pending so a second job cannot grab them.
      advanceScan: (job, { startTime, tickBudgetMs }) => {
         if (!job.scan || job.scan.done || Date.now() - startTime > tickBudgetMs) return;
         stepVeinScan(job.scan, CFG.scanBudgetMs);

         const found = job.locations.length;
         for (let i = job.pendingMarked ?? 0; i < found; i++) {
            const l = job.locations[i];
            JobQueue.addPending(getDimLocKey(job.dimension.id, l.x, l.y, l.z));
         }
         job.pendingMarked = found;
      },

      breakBlock: (job, loc, AIR) => {
         const block = getBlockSafe(job.dimension, loc);
         if (!block || block.typeId !== job.targetId) return false;

         try {
            const dropAmt = job.fortuneLevel > 0 ? Math.floor(Math.random() * job.fortuneLevel) + 2 : 1;
            const xpChoices = job.xpTable?.[job.targetId] || NO_XP; // xpTable attached by events.js at lazy load
            const xpAmt = xpChoices[Math.floor(Math.random() * xpChoices.length)];

            block.setPermutation(AIR);
            job.brokenCount += dropAmt;
            job.xpAccumulated += xpAmt;
            return true;
         } catch (error) {
            logError('VeinMiner', 'Error breaking block', error);
            return false;
         }
      },

      damageTool: (job, tool, broken) =>
         Durability.applyDurabilityDamage(job.player, tool, broken, job.unbreakingLevel),

      isFinished: (job) => job.index >= job.locations.length && (!job.scan || job.scan.done),

      cleanup: finalizeAndCleanupState,
   });
