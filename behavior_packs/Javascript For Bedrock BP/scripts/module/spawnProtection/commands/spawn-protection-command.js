import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../shared/logger.js';
import { pcheck, pisPlayer } from '../../../shared/player.js';

// Lazy: the spawn-protection menu loads on first command use, not at world load.
let menuPromise = null;
const loadMenu = () => {
   if (menuPromise === null) menuPromise = import('../ui/menu.js');
   return menuPromise;
};

export function RegisterSpawnProtection(init) {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:spawnprotec',
         description: '§7Spawn Protection — ตั้งค่าระบบป้องกัน spawn',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pisPlayer(player)) {
            return { status: CustomCommandStatus.Failure, message: '§cPlayer only.' };
         }
         system.run(async () => {
            let menu;
            try {
               menu = await loadMenu();
            } catch (error) {
               logError('SpawnProtec', 'load menu error', error);
               return;
            }
            system.run(() => {
               if (pcheck(player)) menu.openMenuSpawnProtec(player);
            });
         });
         return { status: CustomCommandStatus.Success };
      },
   );
}
