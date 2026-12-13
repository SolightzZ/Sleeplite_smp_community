import { pcheck } from '../../../shared/player.js';
import { amountMap, selectedMap, playerJobMap, ownerNotifyMap } from './state.js';
import { showMainMenu } from '../ui/menu.js';

export const onJobItemUse = (event) => {
   const source = event.source;
   if (pcheck(source)) showMainMenu(source);
};

export const onJobPlayerLeave = (playerId) => {
   selectedMap.delete(playerId);
   amountMap.delete(playerId);
   playerJobMap.delete(playerId);
   ownerNotifyMap.delete(playerId);
};
