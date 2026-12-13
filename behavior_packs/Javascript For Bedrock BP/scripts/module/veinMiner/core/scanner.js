import { createScan, stepScan } from '../../../shared/connectedScan.js';
import { DIRECTIONS } from '../data/directions.js';
import { CFG } from '../config.js';

const matchesOre = (targetId) => (block) => block.typeId === targetId;

/**
 * Start a scan of the ore vein that contains `startBlock`.
 * The scan stops after CFG.maxBlocksPerVein blocks.
 */
export const createVeinScan = (startBlock, targetId) =>
   createScan(startBlock, {
      directions: DIRECTIONS,
      maxBlocks: CFG.maxBlocksPerVein,
      match: matchesOre(targetId),
   });

/** Walk a short slice of a vein scan; call again with the same state to continue. */
export const stepVeinScan = (state, budgetMs = CFG.scanBudgetMs) => stepScan(state, budgetMs);
