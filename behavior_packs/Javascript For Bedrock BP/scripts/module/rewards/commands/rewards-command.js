import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../shared/logger.js';
import { pcheck } from '../../../shared/player.js';
import { RewarditemUse } from '../core/events.js';

function RegisterRewards(init) {
   try {
      init.customCommandRegistry.registerCommand(
         {
            name: 'addon:rw',
            description: 'Rewards - รับรางวัลล็อกอิน',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
         },
         (origin) => {
            const player = origin.sourceEntity;

            if (!pcheck(player)) {
               return {
                  status: CustomCommandStatus.Failure,
                  message: '§cThis command can only be used by players!',
               };
            }
            system.run(() => RewarditemUse(player));
            return {
               status: CustomCommandStatus.Success,
            };
         },
      );
   } catch (error) {
      logError('Reward', 'Failed to register commands', error);
   }
}

export { RegisterRewards };
