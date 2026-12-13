import { enqueueBossTitle } from './title/animation.js';

/** Bosses that get a cinematic title, and the tag that marks them as done. */
const BOSS_IDS = new Set(['minecraft:ender_dragon', 'minecraft:wither']);
const BOSS_TAG = 'boss';

export { processActiveAnimations } from './title/animation.js';

/**
 * Boss title entry. The parts live in separate components:
 * - `title/names.js`     `minecraft:type_id` -> readable name
 * - `title/nearby.js`    same-dimension players inside the radius
 * - `title/animation.js` typewriter queue and its per-tick step
 */
export const title_main = (event) => {
   const entity = event.entity;
   if (!entity || !entity.isValid || !BOSS_IDS.has(entity.typeId) || entity.hasTag(BOSS_TAG)) return;
   entity.addTag(BOSS_TAG);
   enqueueBossTitle(entity, 'Spawn', false);
};
