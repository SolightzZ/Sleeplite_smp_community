import { world } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../shared/logger.js';
import { cache } from '../../shared/cache.js';
import { showForm } from '../../shared/form.js';
import { isAdmin } from '../../shared/player.js';
import {
   belowNameShowsDeaths,
   ensureDeathsObjectives,
   sidebarShowsDeaths,
   updateServerSettings,
} from './scoreboard.js';

export const openServerSettings = async (player) => {
   // Recheck at entry and again at commit: the tag may change while a form is open.
   if (!isAdmin(player)) {
      cache.sendMessage(player, '[x] เฉพาะแอดมินเท่านั้น');
      return;
   }
   const objectives = ensureDeathsObjectives(player);
   if (!objectives) return;

   try {
      cache.playSound(player, 'block.smithing_table.use');

      const form = new ModalFormData();
      form.title('Server Setting');
      form.toggle('Show XYZ', { defaultValue: world.gameRules.showCoordinates });
      form.toggle('Show Day', { defaultValue: world.gameRules.showDaysPlayed });

      form.toggle('Sidebar Death Count', { defaultValue: sidebarShowsDeaths() });

      form.toggle('Belowname Death Count', { defaultValue: belowNameShowsDeaths() });

      const response = await showForm(form, player, 'setting', 'server_settings');

      if (!response || response.canceled || !response.formValues) {
         return;
      }
      if (!isAdmin(player)) {
         cache.sendMessage(player, '[x] เฉพาะแอดมินเท่านั้น');
         return;
      }
      updateServerSettings(response.formValues, objectives);
      cache.playSound(player, 'random.orb');
   } catch (error) {
      logError('setting', 'server_settings_error', error);
   }
};
