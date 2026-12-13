import { logError } from '../shared/logger.js';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';
import { SPONGE } from './spongeAbsorption/config.js';
import { getSpongeSlot } from './spongeAbsorption/inventory.js';
import { getTargetWaterBlock } from './spongeAbsorption/target.js';
import { absorbWaterWithSponge } from './spongeAbsorption/absorb.js';

/**
 * Sponge entry. The parts live in separate components:
 * - `spongeAbsorption/config.js`    item, block and reach props
 * - `spongeAbsorption/inventory.js` which slot holds the sponge, and use it up
 * - `spongeAbsorption/target.js`    the water block the player looks at
 * - `spongeAbsorption/absorb.js`    swap the water block for a sponge block
 */
export const handleSpongeAbsorption = (event) => {
   try {
      const item = event.itemStack;
      if (!item || item.typeId !== SPONGE) return;

      const player = event.source;
      if (!pcheck(player)) return;

      const container = cache.getInventory(player);
      if (!container) return;

      const slot = getSpongeSlot(player, container);
      if (slot === -1) return;

      const waterBlock = getTargetWaterBlock(player);
      if (!waterBlock) return;

      if (!pcheck(player) || !waterBlock.isValid) return;
      absorbWaterWithSponge(container, slot, waterBlock);
   } catch (error) {
      logError('SpongeAbsorption', 'handleSpongeAbsorption', error);
   }
};
