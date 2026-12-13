import { system } from '@minecraft/server';
import { cache } from '../../shared/cache.js';
import { isAdmin, pcheck } from './../../shared/player.js';
import { logError } from '../../shared/logger.js';

// Lazy: the durability-lore chain loads on first addon:d use, not at world load.
let dyPromise = null;
const loadDy = () => {
   if (dyPromise === null) dyPromise = import('./help_Durability.js');
   return dyPromise;
};
import { ADMIN_HELP_TEXT, HELP_TEXT, RULE_TEXT, VOTE_TEXT, WEBSITES_TEXT } from './helpConfig.js';
import { registerInfoCommand } from './info-command.js';

const sendText = (player, text) => cache.sendMessage(player, text);

const showHelp = (player) => {
   sendText(player, HELP_TEXT);
   if (isAdmin(player)) sendText(player, ADMIN_HELP_TEXT);
};

const showRule = (player) => {
   sendText(player, RULE_TEXT);
};

const showWebsites = (player) => {
   sendText(player, WEBSITES_TEXT);
};

const showVote = (player) => {
   sendText(player, VOTE_TEXT);
};

export const helpmain = (event) => {
   const msg = event.message;
   if (!msg) return;

   const firstChar = msg.charCodeAt(0);
   if (firstChar !== 33) return;

   const command = msg.trim().toLowerCase();

   if (command === '!help') {
      event.cancel = true;
      const player = event.sender;
      if (pcheck(player)) showHelp(player);
      return;
   }
};

export const RegisterHelp = (init) =>
   registerInfoCommand(init, {
      name: 'addon:help',
      description: 'Help - คําสั่งต่างๆ',
      onPlayer: showHelp,
   });

export const RegisterRule = (init) =>
   registerInfoCommand(init, {
      name: 'addon:rule',
      description: 'Rule',
      onPlayer: showRule,
   });

export const RegisterVote = (init) =>
   registerInfoCommand(init, {
      name: 'addon:vote',
      description: 'Vote',
      onPlayer: showVote,
   });

export const RegisterWebsites = (init) =>
   registerInfoCommand(init, {
      name: 'addon:websites',
      description: 'Websites',
      onPlayer: showWebsites,
   });

export const RegisterDurability = (init) =>
   registerInfoCommand(init, {
      name: 'addon:d',
      description: '§7แสดงความทนทานไอเทมในตัว',
      onPlayer: (player) =>
         system.run(async () => {
            let mod;
            try {
               mod = await loadDy();
            } catch (error) {
               logError('Help', 'load durability error', error);
               return;
            }
            system.run(() => mod.dy(player));
         }),
   });
