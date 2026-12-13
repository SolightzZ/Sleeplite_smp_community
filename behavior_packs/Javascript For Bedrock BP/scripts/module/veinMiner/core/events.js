import { system } from '@minecraft/server';
import { getDimLocKey } from '../../../shared/block.js';
import { getEnchantData } from '../../../shared/enchant.js';
import { CFG } from '../config.js';
import { JobQueue } from './queue.js';
import { pcheck } from './../../../shared/player.js';
import { createVeinScan, stepVeinScan } from './scanner.js';
import { ORE_DROP, ORE_XP, PICKAXE_BREAKS } from '../data/ores.js';

export const VeinMiner = (event) => {
   const player = event.player;
   const block = event.block;
   const stack = event.itemStack;

   if (!pcheck(player)) return;
   if (!block || !block.isValid) return;
   if (!player.isSneaking) return;
   if (JobQueue.getJobQueueLength() >= CFG.maxGlobalJobs) return;

   const pCount = JobQueue.getPlayerJobCount(player.id);
   if (pCount >= CFG.maxJobsPerPlayer) return;

   const lastEnd = JobQueue.getPlayerLastJobEnd(player.id);
   if (Date.now() - lastEnd < CFG.playerCooldownMs) return;

   const targetId = block.typeId;
   const pickaxeId = stack?.typeId;
   const loc = block.location;
   const dimId = player.dimension.id;
   const startKey = getDimLocKey(dimId, loc.x, loc.y, loc.z);
   if (JobQueue.isPending(startKey)) return;

   // Reserve the start block synchronously so a duplicate break in the same
   // tick is rejected; released below if no job is created.
   JobQueue.addPending(startKey);

   system.run(() => {
      const validOres = PICKAXE_BREAKS[pickaxeId];
      if (!validOres || !validOres.has(targetId)) {
         JobQueue.removePending(startKey);
         return;
      }

      // Read only a small slice now; the processor finishes the scan over the
      // next ticks so a wide vein never stalls the block-break event.
      const scan = createVeinScan(block, targetId);
      stepVeinScan(scan);

      const locations = scan.locations;
      const count = locations.length;
      if (count <= 1 && scan.done) {
         JobQueue.removePending(startKey);
         return;
      }

      for (let i = 0; i < count; i++) {
         const l = locations[i];
         JobQueue.addPending(getDimLocKey(dimId, l.x, l.y, l.z));
      }

      const enc = getEnchantData(stack);
      const dropId = enc.silk ? targetId : ORE_DROP[targetId];

      JobQueue.incrementPlayerJobCount(player.id);

      JobQueue.pushJob({
         player: player,
         playerId: player.id,
         dimension: player.dimension,
         targetId: targetId,
         dropTypeId: dropId,
         pickaxeTypeId: pickaxeId,
         locations: locations,
         scan: scan.done ? null : scan,
         pendingMarked: count,
         index: 1,
         startTick: system.currentTick,
         fortuneLevel: enc.fortune,
         unbreakingLevel: enc.unbreaking,
         brokenCount: 0,
         xpAccumulated: 0,
         xpTable: ORE_XP,
      });
   });
};
