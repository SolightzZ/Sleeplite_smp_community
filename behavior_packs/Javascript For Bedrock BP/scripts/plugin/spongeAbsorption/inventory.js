import { cache } from '../../shared/cache.js';
import { SPONGE } from './config.js';

const findSpongeSlot = (items) => {
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.typeId === SPONGE) return i;
   }

   return -1;
};

export const getSpongeSlot = (player, container) => {
   const items = cache.getContainerItems(container);
   const selectedSlot = player.selectedSlotIndex;

   if (selectedSlot >= 0 && selectedSlot < items.length) {
      const selectedItem = items[selectedSlot];

      if (selectedItem && selectedItem.typeId === SPONGE) return selectedSlot;
   }

   return findSpongeSlot(items);
};

export const consumeSponge = (container, slot) => {
   const item = cache.getContainerItems(container)[slot];
   if (!item || item.typeId !== SPONGE) return false;
   if (item.amount > 1) {
      item.amount--;
      container.setItem(slot, item);
      return true;
   }

   container.setItem(slot, undefined);
   return true;
};
