import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../shared/logger.js';
import { cache } from '../../shared/cache.js';
import { showForm } from '../../shared/form.js';
import { isAdmin } from '../../shared/player.js';
import { openServerSettings } from './server.js';
import { openHudSettings } from './hud.js';

/** Props of the Settings menu: order of the buttons and the footer label. */
const MENU = {
   title: 'Settings',
   buttons: [
      { label: 'Server Settings', icon: 'textures/ui/sidebar_icons/categories' },
      { label: 'HUD Settings', icon: 'textures/ui/sidebar_icons/my_characters' },
   ],
   footer: '                @Sleeplite 2026',
};

export const openSettingsMenu = async (player) => {
   try {
      cache.playSound(player, 'block.loom.use');

      const form = new ActionFormData();
      form.title(MENU.title);
      for (const button of MENU.buttons) form.button(button.label, button.icon);
      form.label(MENU.footer);
      const response = await showForm(form, player, 'setting', 'main_menu');
      if (!response || response.canceled) {
         return;
      }

      if (response.selection === 0) {
         if (!isAdmin(player)) {
            cache.playSound(player, 'block.false_permissions');
            cache.sendMessage(player, '[x] เฉพาะแอดมินเท่านั้น');
            return;
         }
         await openServerSettings(player);
         return;
      }

      if (response.selection === 1) {
         await openHudSettings(player);
      }
   } catch (error) {
      logError('setting', 'main_menu_error', error);
   }
};
