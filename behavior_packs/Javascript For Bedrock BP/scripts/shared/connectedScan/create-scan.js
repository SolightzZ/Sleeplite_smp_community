import { packOffset } from './offset.js';

/**
 * Start an incremental breadth-first walk over blocks of one kind (a vein
 * of ore, a tree trunk). `stepScan` does only a small slice of work, so a
 * big vein or tree never blocks a whole tick.
 *
 * @param {object} startBlock block the walk starts on (has `location`, `dimension`, `typeId`)
 * @param {object} options `{ directions, maxBlocks, match, onVisit }`
 * @returns {object} scan state that `stepScan` advances
 */
export const createScan = (startBlock, { directions, maxBlocks, match, onVisit = null }) => {
   const half = maxBlocks + 2;
   const stride = half * 2;
   const loc = startBlock.location;

   const state = {
      dimension: startBlock.dimension,
      directions,
      maxBlocks,
      match,
      onVisit,
      half,
      stride,
      originX: loc.x,
      originY: loc.y,
      originZ: loc.z,
      locations: [],
      queue: [{ x: loc.x, y: loc.y, z: loc.z }],
      head: 0,
      probe: { x: 0, y: 0, z: 0 },
      done: false,
   };
   state.visited = new Set([packOffset(0, 0, 0, half, stride)]);

   if (!match(startBlock)) {
      state.queue.length = 0;
      state.done = true;
   }

   return state;
};
