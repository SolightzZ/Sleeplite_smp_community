import { cache } from '../../../shared/cache.js';
import { guard } from '../../../shared/errorHandler.js';
import { pcheck } from '../../../shared/player.js';
import { addScore } from '../../../shared/scoreboard.js';
import { boardA, boardB } from '../config.js';

let objA, objB;

const getBoard = (name) => cache.getOrCreateObjective(name);

export const addDeath = (player) => {
   if (!pcheck(player)) return;
   if (!objA || !objB) initBoards();
   if (!objA || !objB) return;

   addScore(objA, player, 1, 'dropheads');
   addScore(objB, `*${player.name}`, 1, 'dropheads');
};

export const initBoards = () => {
   guard('dropheads', 'initBoards', () => {
      objA = getBoard(boardA);
      objB = getBoard(boardB);
   });
};
