export const FLASHLIGHT_ITEM = 'gao:flashlight';

export const LIGHT_BLOCK = 'minecraft:light_block';
export const LIGHT_LEVEL = 15;
export const BLOCK_AIR = 'minecraft:air';

export const TICK_RECONCILE = 80;
export const TICK_TARGET_LATENCY = 5;
export const BATCH_MIN_SIZE = 1;
export const BATCH_MAX_SIZE = 12;

// A small step must not move the light block: every move removes and places a
// light block again. 0.5 keeps the light in place while walking.
export const THRESHOLD_MOVE = 0.5;

export const WORLD_Y_MIN = -64;
export const WORLD_Y_MAX = 320;
