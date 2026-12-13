import { getBlockSafe } from '../block.js';
import { packOffset } from './offset.js';

const isOverBudget = (guard, startedAt, budgetMs) => budgetMs !== Infinity && (guard & 3) === 0 && Date.now() - startedAt > budgetMs;

/**
 * Walk a few more blocks. `budgetMs` caps the time spent; the next call
 * continues where this one stopped.
 *
 * @param {object} state from `createScan`
 * @param {number} budgetMs time limit for this step (Infinity = finish now)
 * @returns {{ added: number, done: boolean }}
 */
export const stepScan = (state, budgetMs = Infinity) => {
   if (state.done) return { added: 0, done: true };
   if (budgetMs <= 0) return { added: 0, done: false };

   const startedAt = Date.now();
   const { dimension, directions, maxBlocks, match, onVisit, half, stride } = state;
   const queue = state.queue;
   const visited = state.visited;
   const probe = state.probe;
   const dirCount = directions.length;
   const before = state.locations.length;
   let guard = 0;

   while (state.head < queue.length && state.locations.length < maxBlocks) {
      if (isOverBudget(++guard, startedAt, budgetMs)) {
         return { added: state.locations.length - before, done: false };
      }

      const cur = queue[state.head++];
      state.locations.push(cur);
      if (onVisit) onVisit(cur);

      for (let i = 0; i < dirCount; i++) {
         const dir = directions[i];
         const nx = cur.x + dir.x;
         const ny = cur.y + dir.y;
         const nz = cur.z + dir.z;

         const key = packOffset(nx - state.originX, ny - state.originY, nz - state.originZ, half, stride);
         if (visited.has(key)) continue;
         visited.add(key);

         probe.x = nx;
         probe.y = ny;
         probe.z = nz;
         const block = getBlockSafe(dimension, probe);
         if (block && match(block)) queue.push({ x: nx, y: ny, z: nz });
      }
   }

   state.done = true;
   return { added: state.locations.length - before, done: true };
};
