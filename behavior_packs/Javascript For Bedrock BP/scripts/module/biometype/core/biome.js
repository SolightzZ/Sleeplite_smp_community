import { logError } from '../../../shared/logger.js';
import { pcheck } from '../../../shared/player.js';

const formatIdName = (id) => {
   if (!id) return 'Unknown';

   return id
      .split(':')
      .pop()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getBiomeIdAtLocation = (player) => {
   if (!pcheck(player)) return null;

   try {
      return player.dimension.getBiome(player.location)?.id ?? null;
   } catch (error) {
      logError('BiomeType', 'getBiomeIdAtLocation', error);
      return null;
   }
};

// The name tables live in data/biomes.js and are passed in by the caller
// (events.js lazy-loads them), so this module stays out of the load graph.
const getBiomeName = (biomeId, biomeIdList, excludedBiomes) => {
   if (!biomeId || excludedBiomes?.has(biomeId)) {
      return null;
   }

   return biomeIdList?.[biomeId] ?? formatIdName(biomeId);
};

const getDimensionName = (dimensionId, biomeIdList) => {
   return biomeIdList?.[dimensionId] ?? formatIdName(dimensionId);
};

export { getBiomeIdAtLocation, getBiomeName, getDimensionName };
