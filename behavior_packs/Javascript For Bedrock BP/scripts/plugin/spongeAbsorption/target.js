import { MAX_DISTANCE, WATER } from './config.js';

export const getTargetWaterBlock = (player) => {
   const hit = player.getBlockFromViewDirection({
      maxDistance: MAX_DISTANCE,
      includeLiquidBlocks: true,
      includePassableBlocks: true,
   });

   if (!hit || !hit.block || !hit.block.isValid) return undefined;
   if (hit.block.typeId !== WATER) return undefined;
   return hit.block;
};
