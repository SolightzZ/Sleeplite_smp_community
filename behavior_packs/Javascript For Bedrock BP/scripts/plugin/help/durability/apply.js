import { EquipmentSlot } from '@minecraft/server';
import { cache } from '../../../shared/cache.js';
import { armorData } from '../help_armorData.js';
import { buildLore, getEnchants } from './lore.js';

const ARMOR_SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand];

export const updateInventoryLore = (container, playerTag, damage) => {
   const items = cache.getContainerItems(container);

   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;

      const enchants = getEnchants(item);
      const stats = armorData[item.typeId];

      const lore = buildLore(item, playerTag, stats, enchants, damage);
      if (!lore) continue;

      item.setLore(lore.split('\n'));
      container.setItem(i, item);
   }
};

export const updateEquipmentLore = (equippable, playerTag, damage) => {
   for (const slot of ARMOR_SLOTS) {
      const eSlot = equippable.getEquipmentSlot(slot);
      if (!eSlot) continue;

      const item = eSlot.getItem();
      if (!item) continue;

      const enchants = getEnchants(item);
      const stats = armorData[item.typeId];

      const lore = buildLore(item, playerTag, stats, enchants, damage);
      if (!lore) continue;

      const currentLore = item.getLore();
      if (currentLore && currentLore.length > 0) {
         let hasTag = false;
         let hasMatch = false;

         for (const line of currentLore) {
            if (line.includes('§8@')) hasTag = true;
            if (line === lore) hasMatch = true;
         }

         if (hasTag && !currentLore.some((l) => l.includes(playerTag))) continue;
         if (hasMatch) continue;
      }

      item.setLore(lore.split('\n'));
      eSlot.setItem(item);
   }
};
