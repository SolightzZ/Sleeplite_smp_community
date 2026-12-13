const CONFIG = {
   defaultIdleSeconds: 300,
   warningSeconds: 5,
   movementTolerance: 0.15,
   rotationTolerance: 3.0,
   cinematicFov: 30,
   collisionStep: 0.45,
   collisionBuffer: 0.2,
   schedulerBudget: 2,
   blockCacheMax: 8192,
   blockCacheTTL: 400,
   swaySpeed: 0.87,
};

const PASS_THROUGH_BLOCKS = new Set([
   'minecraft:air',
   'minecraft:cave_air',
   'minecraft:void_air',
   'minecraft:water',
   'minecraft:flowing_water',
   'minecraft:lava',
   'minecraft:flowing_lava',
   'minecraft:short_grass',
   'minecraft:tall_grass',
   'minecraft:fern',
   'minecraft:large_fern',
   'minecraft:deadbush',
   'minecraft:vine',
   'minecraft:glow_lichen',
   'minecraft:seagrass',
   'minecraft:tall_seagrass',
   'minecraft:snow_layer',
]);

export { CONFIG, PASS_THROUGH_BLOCKS };
