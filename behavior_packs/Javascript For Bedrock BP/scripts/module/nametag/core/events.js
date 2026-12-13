import { system } from '@minecraft/server';
import { logError } from '../../../shared/logger.js';
import { ADMIN } from '../config.js';
import { refreshNameTagOnJoin } from './nametag.js';
import { isValidPlayer } from '../utils/player.js';

// Lazy: the nametag menu forms load on first item use, not at world load.
let menuPromise = null;
const loadMenu = () => {
    if (menuPromise === null) menuPromise = import('../ui/forms.js');
    return menuPromise;
};

export const chatRankPlayerJoin = (event) => {
    if (isValidPlayer(event.player)) refreshNameTagOnJoin(event.player);
};

export const chatRankItemUse = (event) => {
    if (!event.source?.hasTag(ADMIN)) return;
    const source = event.source;
    if (!isValidPlayer(source)) return;

    system.run(async () => {
        let menu;
        try {
            menu = await loadMenu();
        } catch (error) {
            logError('Nametag', 'load menu error', error);
            return;
        }
        system.run(() => {
            if (isValidPlayer(source)) menu.showMainMenu(source);
        });
    });
};
