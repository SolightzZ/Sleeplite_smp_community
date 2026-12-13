import { system } from '@minecraft/server';
import { dropHead } from './drop.js';
import { addDeath, initBoards } from './scoreboard.js';
import { playerType } from '../config.js';

export const DeathCounter = (event) => {
    const dead = event.deadEntity;
    if (!dead || dead.typeId !== playerType) return;

    const dmg = event.damageSource;

    system.run(() => {
        if (!dead.isValid) return;
        dropHead(dead, dmg);
        addDeath(dead);
    });
};

// Off the first tick: startup loads already queue there. addDeath() inits lazily if needed.
system.runTimeout(initBoards, 2);
