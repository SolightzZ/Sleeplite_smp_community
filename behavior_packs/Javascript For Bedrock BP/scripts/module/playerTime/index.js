import { playerTimeManager } from './core/player-time-manager.js';

export { registerPlayTimeCommand } from './commands/playtime-command.js';
export { PlayerTimeStorage } from './core/database.js';
export { formatPlayTime } from './utils/play-time.js';

export const playerTimeJoin = (event) => playerTimeManager.onJoin(event.player);

export const playerTimeLeave = (event) => playerTimeManager.onLeave(event.player);

export const playerTimeInit = () => playerTimeManager.initOnline();
