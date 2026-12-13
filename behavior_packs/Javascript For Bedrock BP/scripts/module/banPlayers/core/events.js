import { system } from '@minecraft/server';
import { checkBanOnJoin } from './ban.js';
import { logError } from '../../../shared/logger.js';
import { pcheck } from './../../../shared/player.js';

// Lazy: the ban menu chain loads on first barrier use, not at world load.
let menuPromise = null;
const loadMenu = () => {
   if (menuPromise === null) menuPromise = import('../ui/menu.js');
   return menuPromise;
};

export const openBanMenu = (arg) => {
   system.run(async () => {
      let menu;
      try {
         menu = await loadMenu();
      } catch (error) {
         logError('BanEvents', 'load menu error', error);
         return;
      }
      system.run(() => menu.openBanMenu(arg));
   });
};

export const onPlayerJoinCheckBan = (event) => {
   try {
      const player = event.player;
      if (!pcheck(player)) return;

      system.run(() => {
         try {
            if (!pcheck(player)) return;
            checkBanOnJoin(player);
         } catch (error) {
            logError('BanEvents', `join check error for ${player.name}`, error);
         }
      });
   } catch (error) {
      logError('BanEvents', 'onPlayerJoinCheckBan error', error);
   }
};
