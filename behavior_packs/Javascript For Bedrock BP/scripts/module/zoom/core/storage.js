import { DEFAULT_CONFIG } from '../config.js';

// No writer exists for a saved zoom config (nothing in this pack sets a
// player dynamic property for zoom), so always return the defaults,
// as a fresh copy callers may mutate.
export function getPlayerConfig() {
   return { ...DEFAULT_CONFIG };
}
