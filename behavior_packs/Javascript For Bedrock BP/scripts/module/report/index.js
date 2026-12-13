import { system } from '@minecraft/server';
import { logError } from '../../shared/logger.js';

// Lazy facade (same pattern as inventorySorter sort-command): the report UI
// chain stays out of the static graph until someone runs addon:report.
let menuPromise = null;
const loadMenu = () => {
   if (menuPromise === null) menuPromise = import('./ui/main-menu.js');
   return menuPromise;
};

export const showMenuReport = (arg) => {
   system.run(async () => {
      let menu;
      try {
         menu = await loadMenu();
      } catch (error) {
         logError('Report', 'load menu error', error);
         return;
      }
      system.run(() => menu.showMenuReport(arg));
   });
};
