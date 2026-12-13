import { CommandPermissionLevel, CustomCommandStatus } from '@minecraft/server';
import { pcheck } from '../../shared/player.js';

/**
 * Reusable info command component. The caller supplies the props:
 * - `name`: full command name, e.g. `addon:help`
 * - `description`: text shown in the command list
 * - `onPlayer(player)`: runs the command effect for one player
 */
export const registerInfoCommand = (init, { name, description, onPlayer }) => {
   init.customCommandRegistry.registerCommand(
      {
         name,
         description,
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) {
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         }

         onPlayer(player);
         return { status: CustomCommandStatus.Success };
      },
   );
};
