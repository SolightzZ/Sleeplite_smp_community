import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { updateEquipmentLore, updateInventoryLore } from './durability/apply.js';

/**
 * Durability lore entry. The parts live in separate components:
 * - `durability/lore.js`  builds the lore text of one item
 * - `durability/apply.js` writes lore on inventory items and worn armor
 */
export const dy = (player, damage = 10) => {
   if (!pcheck(player)) return;

   const inventory = cache.getInventoryComponent(player);
   const container = inventory?.container;
   if (!container) return;

   const equippable = cache.getEquippable(player);
   if (!equippable) return;

   const playerTag = `§8@${player.name}§r`;

   updateInventoryLore(container, playerTag, damage);
   updateEquipmentLore(equippable, playerTag, damage);
};
