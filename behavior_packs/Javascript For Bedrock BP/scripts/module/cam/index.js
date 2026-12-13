import { system } from '@minecraft/server';
import { logError } from '../../shared/logger.js';

// Lazy facade (same pattern as report/index): the cam menu loads on first
// use, not at world load.
let menuPromise = null;
const loadMenu = () => {
   if (menuPromise === null) menuPromise = import('./ui/menu.js');
   return menuPromise;
};

export const showCamMenu = (event) => {
   system.run(async () => {
      let menu;
      try {
         menu = await loadMenu();
      } catch (error) {
         logError('Cam', 'load menu error', error);
         return;
      }
      system.run(() => menu.showCamMenu(event));
   });
};
