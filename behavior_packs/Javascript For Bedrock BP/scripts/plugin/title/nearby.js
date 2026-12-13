import { pcheck } from '../../shared/player.js';

export const RADIUS = 128;
const RADIUS_SQ = RADIUS * RADIUS;

export const collectPlayersByDimension = (players) => {
   const playersByDimension = new Map();

   for (const player of players) {
      if (!pcheck(player)) continue;
      const dimId = player.dimension.id;
      let bucket = playersByDimension.get(dimId);

      if (!bucket) {
         bucket = [];
         playersByDimension.set(dimId, bucket);
      }

      bucket.push(player);
   }

   return playersByDimension;
};

export const getNearbyPlayers = (origin, candidates, out) => {
   if (!candidates || candidates.length === 0) return;

   const ex = origin.x;
   const ey = origin.y;
   const ez = origin.z;

   for (const player of candidates) {
      const dx = player.location.x - ex;
      const dy = player.location.y - ey;
      const dz = player.location.z - ez;

      if (dx * dx + dy * dy + dz * dz <= RADIUS_SQ) out.push(player);
   }
};
