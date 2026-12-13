import { logWarn } from '../../../shared/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { isAdmin, pcheck } from '../../../shared/player.js';
import { evict, load, reset } from './database.js';
import { menu } from '../ui/menu.js';

function RewarditemUse(event) {
   const player = event?.source || event;
   if (pcheck(player)) menu(player);
}

function RewardchatSend(event) {
   const player = event.sender;
   const message = event.message;

   if (!pcheck(player) || !isAdmin(player)) return;

   if (message === '!reset-login') {
      event.cancel = true;
      reset(player);
      cache.sendMessage(player, '§e[Admin] Data Reset!');
   } else if (message === '!check-reward') {
      event.cancel = true;
      let statusText = '=== Player Status ===\n';

      for (const target of Registry.getPlayers()) {
         const data = load(target);
         statusText += `§7${target.name}: Count=${data.count}, Last=${data.last || 'Never'}\n`;
      }
      logWarn('Rewards', statusText);
      cache.sendMessage(player, statusText);
   }
}

function RewardPlayerLeave(playerId) {
   evict(playerId);
}

export { RewardPlayerLeave, RewardchatSend, RewarditemUse };
