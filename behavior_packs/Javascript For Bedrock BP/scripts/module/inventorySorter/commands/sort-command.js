import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../shared/logger.js';
import { cache } from '../../../shared/cache.js';
import { cmdSortContainer, cmdSortInv, enumSortMode, SortModes } from '../config.js';
import { pcheck } from './../../../shared/player.js';

const MODE_ENUM = Object.keys(SortModes);

// The sorter needs the 127 KB vanilla item table. Load that file the first time
// someone sorts, so opening the world does not pay for it.
let _sorterPromise = null;
const loadSorter = () => {
   if (_sorterPromise === null) _sorterPromise = import('../core/sorter.js');
   return _sorterPromise;
};

const sendResult = (player, res, mode) => {
   if (!res?.msg) return;
   const modeKey = mode?.toString().toLowerCase() ?? 'type';
   const description = SortModes[modeKey]?.description ?? SortModes.type.description;
   cache.sendMessage(player, `${res.msg} (${description})`);
};

const runSort = (player, mode, sortFn) => {
   system.run(async () => {
      let sorter;
      try {
         sorter = await loadSorter();
      } catch (error) {
         logError('inventorySorter', 'load sorter error', error);
         return;
      }

      // Container writes must happen inside a tick, so wait for the loaded
      // module and then schedule the real work.
      system.run(() => {
         if (!pcheck(player)) return;

         try {
            sendResult(player, sortFn(sorter, player, mode), mode);
         } catch (error) {
            logError('inventorySorter', 'sort error', error);
         }
      });
   });
};

const cmdSortInventory = (origin, mode) => {
   const player = origin.sourceEntity;
   if (!pcheck(player)) return { status: CustomCommandStatus.Failure };

   runSort(player, mode, (sorter, target, sortMode) => sorter.sortPlayerInventory(target, sortMode));

   return { status: CustomCommandStatus.Success };
};

const cmdSortContainerHandler = (origin, mode) => {
   const player = origin.sourceEntity;
   if (!pcheck(player)) return { status: CustomCommandStatus.Failure };

   runSort(player, mode, (sorter, target, sortMode) => sorter.sortBlockContainer(target, sortMode));

   return { status: CustomCommandStatus.Success };
};

export function registerSortCommands(init) {
   try {
      init.customCommandRegistry.registerEnum(enumSortMode, MODE_ENUM);

      init.customCommandRegistry.registerCommand(
         {
            name: cmdSortInv,
            description: 'จัดเรียงช่องเก็บของส่วนตัว',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
            optionalParameters: [
               {
                  name: 'mode',
                  type: CustomCommandParamType.Enum,
                  enumName: enumSortMode,
               },
            ],
         },
         cmdSortInventory,
      );

      init.customCommandRegistry.registerCommand(
         {
            name: cmdSortContainer,
            description: 'จัดเรียงที่เก็บของในบล็อก',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
            optionalParameters: [
               {
                  name: 'mode',
                  type: CustomCommandParamType.Enum,
                  enumName: enumSortMode,
               },
            ],
         },
         cmdSortContainerHandler,
      );
   } catch (error) {
      logError('inventorySorter', 'registerSortCommands error', error);
   }
}
