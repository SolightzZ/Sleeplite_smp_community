import { getObjective, getPlayerScore } from '../../../shared/scoreboard.js';
import { CFG } from '../config.js';

export const getDeathObjective = () => getObjective(CFG.deathObjective);

export const getPlayerDeaths = (player, objective) => getPlayerScore(player, objective, 'Welcome');
