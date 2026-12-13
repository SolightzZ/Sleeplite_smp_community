import { cache } from '../../../shared/cache.js';

const _formatNameCache = new Map();

const _formatName = (typeId) => {
   const cached = _formatNameCache.get(typeId);
   if (cached !== undefined) return cached;
   const raw = typeId ? typeId.replace('minecraft:', '') : 'unknown';
   const parts = raw.split('_');
   let out = '';

   for (let i = 0; i < parts.length; i++) {
      if (i > 0) out += ' ';
      out += parts[i].charAt(0).toUpperCase() + parts[i].slice(1);
   }

   _formatNameCache.set(typeId, out);
   return out;
};

export const formatBlockName = (typeId) => _formatName(typeId);

const _displayNameCache = new WeakMap();

export const getItemDisplayName = (item) => {
   if (!item?.typeId) return 'zzz';
   if (item.nameTag) return item.nameTag.toLowerCase();

   const cached = _displayNameCache.get(item);
   if (cached !== undefined) return cached;
   const name = _formatName(item.typeId).toLowerCase();
   _displayNameCache.set(item, name);
   return name;
};

export const getItemDurability = (item) => {
   if (!item) return 0;
   const comp = cache.getDurability(item);

   if (!comp) return 100;
   const max = comp.maxDurability;

   if (!max) return 100;
   return ((max - (comp.damage || 0)) / max) * 100;
};
