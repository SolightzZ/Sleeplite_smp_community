/**
 * Public entry of the connected block scan. The parts stay separate files:
 * - `connectedScan/offset.js`     packs a relative offset into a Set key
 * - `connectedScan/create-scan.js` builds the scan state from the options
 * - `connectedScan/step-scan.js`   advances the walk within a time budget
 */
export { createScan } from './connectedScan/create-scan.js';
export { stepScan } from './connectedScan/step-scan.js';
