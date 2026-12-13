import { cache } from '../../../shared/cache.js';
import { getDamageReduction } from '../help_function.js';

export const getEnchants = (item) => {
   const comp = cache.getEnchantable(item);
   return comp ? comp.getEnchantments() : null;
};

const buildReductionText = (armor, toughness, enchants, damage) => {
   const { total, protectionBonus, breachReduction } = getDamageReduction(armor, toughness, enchants, damage);

   let reductionText = `§r§7Damage Reduction: §a+${total.toFixed(1)}%`;

   if (protectionBonus > 0 || breachReduction > 0) {
      let combo = '';

      if (protectionBonus > 0) combo += `+${protectionBonus.toFixed(1)}%`;
      if (breachReduction > 0) {
         if (combo) combo += ', ';
         combo += `-${breachReduction.toFixed(1)}%`;
      }

      if (combo) reductionText += ` §8(${combo})`;
   }

   return reductionText;
};

/**
 * Lore text for one item, or null when the item shows nothing.
 * `stats` comes from `armorData`; `damage` is the hit size used in the formula.
 */
export const buildLore = (item, playerTag, stats, enchants, damage) => {
   const durComp = cache.getDurability(item);
   const hasDur = !!durComp;
   const curDur = hasDur ? durComp.maxDurability - durComp.damage : 0;
   const maxDur = hasDur ? durComp.maxDurability : 0;

   let line = `§8[${playerTag}§8]\n`;

   if (stats) {
      line += `§r§7Armor: §a+${stats.armor}\n`;

      if (hasDur) line += `§r§7Armor Durability: ${curDur}/${maxDur}\n`;
      if (stats.toughness > 0) line += `§r§7Armor Toughness: §a+${stats.toughness}\n`;

      line += buildReductionText(stats.armor, stats.toughness, enchants, damage);
   } else if (hasDur) {
      line += `§r§7Durability: ${curDur}/${maxDur}`;
   } else {
      return null;
   }
   return line;
};
