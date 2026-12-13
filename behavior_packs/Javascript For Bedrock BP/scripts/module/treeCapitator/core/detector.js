import { getBlockSafe } from '../../../shared/block.js';
import { createScan, stepScan } from '../../../shared/connectedScan.js';
import { LEAF_OFFSETS } from '../data/leaf-offsets.js';
import { CFG } from '../config.js';

const DIRS = [
   { x: 0, y: 1, z: 0 },
   { x: 0, y: -1, z: 0 },
];

const _leafProbe = { x: 0, y: 0, z: 0 };

/**
 * Collect the log blocks of the tree that contains `startBlock`.
 * Stops at CFG.maxBlocksPerTree blocks and reports if a leaf touches the trunk.
 *
 * Unlike veinMiner this scans to completion in one call: the cap is small
 * (32 blocks) and each block checks at most 6 leaf offsets, so the whole
 * scan stays tiny — this runs inside the block-break event, not the tick
 * loop. If maxBlocksPerTree ever grows a lot, switch to the incremental
 * createScan + stepScan pattern instead of raising the Infinity here.
 */
export const detectTree = (startBlock, logId, leafId) => {
   const dim = startBlock.dimension;
   let foundLeaf = false;

   const onVisit = (loc) => {
      if (foundLeaf) return;

      for (const offset of LEAF_OFFSETS) {
         _leafProbe.x = loc.x + offset.x;
         _leafProbe.y = loc.y + offset.y;
         _leafProbe.z = loc.z + offset.z;

         const block = getBlockSafe(dim, _leafProbe);
         if (block && block.typeId === leafId) {
            foundLeaf = true;
            return;
         }
      }
   };

   const state = createScan(startBlock, {
      directions: DIRS,
      maxBlocks: CFG.maxBlocksPerTree,
      match: (block) => block.typeId === logId,
      onVisit,
   });

   stepScan(state, Infinity);

   return { locations: state.locations, foundLeaf };
};
