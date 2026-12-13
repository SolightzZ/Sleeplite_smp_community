import { cache } from './cache.js';

// Delegates to cache.playSound: same front-position math, plus validity
// guards so a departed player is a silent no-op instead of a throw.
export function addSound(player, soundId, soundOptions) {
   cache.playSound(player, soundId, soundOptions);
}
