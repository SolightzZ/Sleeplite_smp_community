import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';

export const countItem = (inv, typeId) => {
   let count = 0;
   const items = cache.getContainerItems(inv);
   for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it && it.typeId === typeId) count += it.amount;
   }
   return count;
};

export const buildInventoryMap = (inv) => {
   const map = new Map();
   const items = cache.getContainerItems(inv);
   for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it) continue;
      map.set(it.typeId, (map.get(it.typeId) ?? 0) + it.amount);
   }
   return map;
};

export const getPlayerById = (id) => {
   // ใช้ Registry ในการดึงข้อมูลผู้เล่นแบบ O(1) เพื่อลดภาระการประมวลผลแทนการวนลูปแบบ O(N)
   return Registry.get(id)?.player ?? null;
};

export const totalDiamond = (job) => {
   let sum = 0;
   for (const item of job.items) {
      sum += item.diamond;
   }
   return sum;
};
