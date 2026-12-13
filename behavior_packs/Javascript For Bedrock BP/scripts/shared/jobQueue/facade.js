import { JobQueue } from './job-queue.js';

/**
 * One facade per module (veinMiner, treeCapitator, ...). Each facade owns
 * its queue AND its bookkeeping: the pending-block set, the per-player job
 * counts and the per-player cooldown timestamps. Two facades therefore
 * never block or clean up each other; call `cleanupPlayerState` on the
 * facade(s) of the modules a leaving player was using.
 */
export const createJobQueue = () => {
   const queue = new JobQueue();
   const pending = new Set();
   const playerJobCount = new Map();
   const playerLastJobEnd = new Map();

   return {
      pushJob: (job) => queue.pushJob(job),
      popJob: (idx) => queue.popJob(idx),
      getJob: (idx) => queue.getJob(idx),
      getJobQueueLength: () => queue.getJobQueueLength(),
      getLastProcessedIndex: () => queue.getLastProcessedIndex(),
      setLastProcessedIndex: (idx) => queue.setLastProcessedIndex(idx),
      incrementLastProcessedIndex: () => queue.incrementLastProcessedIndex(),

      isPending: (key) => pending.has(key),
      addPending: (key) => pending.add(key),
      removePending: (key) => pending.delete(key),

      getPlayerJobCount: (playerId) => playerJobCount.get(playerId) || 0,
      incrementPlayerJobCount: (playerId) => {
         playerJobCount.set(playerId, (playerJobCount.get(playerId) || 0) + 1);
      },
      decrementPlayerJobCount: (playerId) => {
         const current = playerJobCount.get(playerId) || 0;
         if (current <= 1) {
            playerJobCount.delete(playerId);
         } else {
            playerJobCount.set(playerId, current - 1);
         }
      },

      getPlayerLastJobEnd: (playerId) => playerLastJobEnd.get(playerId) || 0,
      setPlayerLastJobEnd: (playerId, time) => {
         playerLastJobEnd.set(playerId, time);
      },

      cleanupPlayerState: (playerId) => {
         playerLastJobEnd.delete(playerId);
         playerJobCount.delete(playerId);
      },
   };
};
