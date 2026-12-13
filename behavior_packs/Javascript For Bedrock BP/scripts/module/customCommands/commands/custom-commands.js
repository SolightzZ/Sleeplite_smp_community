import { system, CustomCommandStatus } from '@minecraft/server';
import { pcheck, pisPlayer } from '../../../shared/player.js';
import { logError } from '../../../shared/logger.js';
import { COMMAND } from '../config.js';

// Lazy: the server menu loads on first addon:server use, not at world load.
let menuPromise = null;
const loadMenu = () => {
   if (menuPromise === null) menuPromise = import('../ui/server-menu.js');
   return menuPromise;
};

const quickServersCommand = (origin) => {
   const player = origin.sourceEntity;

   if (!pisPlayer(player)) {
      return { status: CustomCommandStatus.Failure };
   }

   system.run(async () => {
      let menu;
      try {
         menu = await loadMenu();
      } catch (error) {
         logError('CustomCommands', 'load menu error', error);
         return;
      }
      system.run(() => {
         if (pcheck(player)) menu.showServerMenu(player);
      });
   });

   return { status: CustomCommandStatus.Success };
};

export function registerCommands(init) {
   init.customCommandRegistry.registerCommand(
      {
         name: COMMAND.name,
         description: COMMAND.description,
         permissionLevel: COMMAND.permissionLevel,
      },
      quickServersCommand,
   );
}
