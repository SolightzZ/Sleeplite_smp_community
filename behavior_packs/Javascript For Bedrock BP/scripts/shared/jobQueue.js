/**
 * Public entry of the job queue components.
 * Modules import only from here; the parts stay separate files:
 * - `jobQueue/job-queue.js`  the plain queue and its cursor
 * - `jobQueue/facade.js`     one facade per module (pending, counts, cooldowns)
 * - `jobQueue/tick-loop.js`  the shared per-tick processor
 */
export { JobQueue } from './jobQueue/job-queue.js';
export { createJobQueue } from './jobQueue/facade.js';
export { processJobQueue } from './jobQueue/tick-loop.js';
