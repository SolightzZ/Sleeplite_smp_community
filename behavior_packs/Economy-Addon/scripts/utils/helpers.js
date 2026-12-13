import { ItemStack } from '@minecraft/server';
import { CONFIG } from '../config.js';
import { getBlockSafe } from '../shared/block.js';
import { cache } from '../shared/cache.js';

export function getChestKey(block) {
   const { x, y, z } = block.location;
   return `${block.dimension.id}|${x}|${y}|${z}`;
}

const CHEST_DIRECTIONS = [
   { x: 0, z: -1 },
   { x: 0, z: 1 },
   { x: -1, z: 0 },
   { x: 1, z: 0 },
];

export function findDoubleChestPartner(block) {
   if (block.typeId !== CONFIG.CHEST_ID) return null;
   const dim = block.dimension;
   const { x, y, z } = block.location;
   for (const dir of CHEST_DIRECTIONS) {
      const target = dim.getBlock({ x: x + dir.x, y, z: z + dir.z });
      if (target && target.typeId === CONFIG.CHEST_ID) {
         const inv = target.getComponent('inventory');
         if (inv && inv.container.size === 54) {
            return target;
         }
      }
   }
   return null;
}

const readEnchantments = (item) => {
   try {
      const comp = cache.getEnchantable(item);
      if (!comp) return [];
      return Array.from(comp.getEnchantments()).map((e) => ({ id: e.type.id, level: e.level }));
   } catch {
      return [];
   }
};

const enchantKey = (enchantments) =>
   enchantments
      .map((e) => `${e.id}:${e.level}`)
      .sort()
      .join(',');

// Count items in one container, separate for each enchantment set.
// The key is `typeId|enchantKey`, so plain and enchanted items never merge.
export function countItemsInContainer(container) {
   const counts = new Map();
   if (!container) return counts;

   for (let i = 0, len = container.size; i < len; i++) {
      const item = container.getItem(i);
      if (!item) continue;
      if (item.typeId === CONFIG.DIAMOND_ID) continue;

      const enchantments = readEnchantments(item);
      const key = `${item.typeId}|${enchantKey(enchantments)}`;
      const existing = counts.get(key);
      if (existing) {
         existing.amount += item.amount;
      } else {
         counts.set(key, {
            typeId: item.typeId,
            amount: item.amount,
            enchantments: enchantments.length > 0 ? enchantments : undefined,
         });
      }
   }

   return counts;
}

const bestEntry = (counts) => {
   let best = null;
   for (const entry of counts.values()) {
      if (entry.amount < CONFIG.ITEMS_PER_SLOT) continue;
      if (!best || entry.amount > best.amount) {
         best = entry;
      }
   }
   return best;
};

export function findItemInChest(block) {
   const inv = cache.getComponent(block, 'inventory');
   if (!inv) return null;

   return bestEntry(countItemsInContainer(inv.container));
}

export function findItemInContainer(container) {
   const best = bestEntry(countItemsInContainer(container));
   return best ? best.typeId : null;
}

export function getPlayerContainer(player) {
   return cache.getInventory(player);
}

export function getChestContainer(loc) {
   try {
      const dim = cache.getDimension(loc.dim);
      const block = getBlockSafe(dim, { x: loc.x, y: loc.y, z: loc.z });
      return cache.getBlockInventory(block);
   } catch {
      return null;
   }
}

export function removeItemsFromContainer(container, itemId, amountToRemove) {
   for (let i = 0, len = container.size; i < len && amountToRemove > 0; i++) {
      const s = container.getItem(i);
      if (!s || s.typeId !== itemId) continue;
      const take = Math.min(s.amount, amountToRemove);
      if (take >= s.amount) {
         container.setItem(i, undefined);
      } else {
         s.amount -= take;
         container.setItem(i, s);
      }
      amountToRemove -= take;
   }
}

// ไอเทมที่วางพื้นอาจหายหรือมีคนอื่นเก็บไป
export function giveItemsToPlayer(target, itemId, amount, fallbackContainer, player, onOverflowMsg) {
   const maxStack = CONFIG.DEFAULT_MAX_STACK;
   let remaining = amount;
   while (remaining > 0) {
      const give = Math.min(remaining, maxStack);
      const stack = new ItemStack(itemId, give);
      const remainder = target.addItem(stack);
      if (remainder) {
         const leftover = fallbackContainer.addItem(remainder);
         if (leftover) {
            player.dimension.spawnItem(leftover, player.location);
         }
         if (onOverflowMsg) player.sendMessage(onOverflowMsg);
         break;
      }
      remaining -= give;
   }
}

export function formatItemName(typeId) {
   const raw = typeId.replace(/^minecraft:/, '');
   return raw
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
}
