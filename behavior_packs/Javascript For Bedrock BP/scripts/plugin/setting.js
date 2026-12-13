import { pcheck } from '../shared/player.js';
import { openSettingsMenu } from './setting/menu.js';

/**
 * Settings plugin entry. The forms live in separate components:
 * - `setting/menu.js`   main menu (button props)
 * - `setting/server.js` scoreboard and game rule toggles
 * - `setting/hud.js`    HUD element toggles
 */
export const setting_main = ({ source }) => {
   if (!pcheck(source)) return;
   openSettingsMenu(source);
};
