import { Registry } from '../../events/registry.js';
import { cache } from '../../shared/cache.js';
import { addSound } from '../../shared/utils.js';
import { collectPlayersByDimension, getNearbyPlayers } from './nearby.js';
import { formatName } from './names.js';

/** Props of one title animation: fade and stay timings in ticks. */
const TITLE_OPTIONS = {
   fadeInDuration: 0,
   fadeOutDuration: 50,
   stayDuration: 80,
};

const activeAnimations = [];

const createAnimation = (entity, bossName, subtitle, isDeath) => ({
   entity,
   bossName,
   subtitle,
   spawnLocation: { x: entity.location.x, y: entity.location.y, z: entity.location.z },
   finalSound: isDeath ? 'mob.warden.death' : 'ambient.weather.thunder',
   finalText: `${isDeath ? '§c' : '§e'}- ${bossName} -`,
   charIndex: 0,
   maxCharIndex: bossName.length,
});

const playAnimationStep = (animation, playersByDimension, recipients) => {
   const { entity, bossName, subtitle, spawnLocation, finalSound, finalText, charIndex, maxCharIndex } = animation;
   if (!entity || !entity.isValid || charIndex > maxCharIndex) return false;

   const options = { ...TITLE_OPTIONS, subtitle };

   const dimId = entity.dimension.id;

   recipients.length = 0;

   getNearbyPlayers(spawnLocation, playersByDimension.get(dimId), recipients);

   if (recipients.length === 0) return true;

   const isFinal = charIndex === maxCharIndex;
   const titleText = isFinal ? finalText : bossName.slice(0, charIndex + 1);

   for (const player of recipients) {
      cache.setTitle(player.onScreenDisplay, titleText, options);
      if (isFinal) {
         addSound(player, finalSound, { volume: 0.5, pitch: 1 });
      }
   }

   animation.charIndex++;
   return animation.charIndex <= maxCharIndex;
};

export const enqueueBossTitle = (entity, subtitle, isDeath) => {
   activeAnimations.push(createAnimation(entity, formatName(entity.typeId), subtitle, isDeath));
};

export const processActiveAnimations = () => {
   if (activeAnimations.length === 0) return;

   // ดึงรายชื่อผู้เล่นออนไลน์จาก Registry เพื่อหลีกเลี่ยง overhead ของการวนหาแบบ O(N) ใน tick loop ถี่ๆ
   const onlinePlayers = Registry.getPlayers();
   const playersByDimension = collectPlayersByDimension(onlinePlayers);
   const recipients = [];

   for (let index = 0; index < activeAnimations.length; index++) {
      const animation = activeAnimations[index];
      const keepRunning = playAnimationStep(animation, playersByDimension, recipients);

      if (keepRunning) continue;
      const lastIndex = activeAnimations.length - 1;
      activeAnimations[index] = activeAnimations[lastIndex];

      activeAnimations.pop();

      index--;
   }
};
