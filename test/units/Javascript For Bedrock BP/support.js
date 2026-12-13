// Shared simulation helpers for the Javascript For Bedrock BP pack.
// Pattern follows uhcrun-dev/test/unit/support.js: import the real addon,
// emit real world events with a fake player, then assert on recorded calls
// and on state the addon itself wrote (dynamic properties, tags, messages).

import { __test, makePlayer, makeItem, makeBlock, makeEntity, makeContainer } from '../mock/minecraft-server.js';
import { __test as uiTest } from '../mock/minecraft-server-ui.js';

export { __test, makePlayer, makeItem, makeBlock, makeEntity, makeContainer, uiTest };

export const PACK_ROOT = '../../../behavior_packs/Javascript For Bedrock BP/scripts/';

const CONSOLE_METHODS = ['log', 'info', 'error', 'warn', 'trace', 'table', 'group', 'groupEnd', 'count'];

export function captureConsole(t) {
   const original = {};
   const logs = [];
   const errors = [];
   const warns = [];
   const others = [];
   for (const name of CONSOLE_METHODS) {
      original[name] = console[name];
      console[name] = (...args) => {
         const text = args.map(String).join(' ');
         if (name === 'error') errors.push(text);
         else if (name === 'warn') warns.push(text);
         else if (name === 'log' || name === 'info') logs.push(text);
         else others.push(name + ': ' + text);
      };
   }
   t.after(() => {
      for (const name of CONSOLE_METHODS) console[name] = original[name];
   });
   return { logs, errors, warns, others, all: () => [].concat(logs, errors, warns, others) };
}

export function silenceConsole(t) {
   const original = {};
   for (const name of CONSOLE_METHODS) {
      original[name] = console[name];
      console[name] = () => {};
   }
   t.after(() => {
      for (const name of CONSOLE_METHODS) console[name] = original[name];
   });
}

export function flushMicrotasks() {
   return new Promise((resolve) => setTimeout(resolve, 0));
}

// Import the real pack entry. Tests that need only one router import that
// router file directly instead, so handlers stay isolated per file.
export async function loadMain() {
   return import(PACK_ROOT + 'main.js');
}

export function joinPlayer(player, { initialSpawn = true } = {}) {
   if (!__test.worldPlayers.includes(player)) __test.worldPlayers.push(player);
   return __test.emit('afterEvents', 'playerSpawn', { player, initialSpawn });
}

export function leavePlayer(player) {
   const idx = __test.worldPlayers.indexOf(player);
   if (idx >= 0) __test.worldPlayers.splice(idx, 1);
   const before = __test.emit('beforeEvents', 'playerLeave', { player });
   const after = __test.emit('afterEvents', 'playerLeave', { playerId: player.id, player });
   return before + after;
}

// Create `count` players, put them in the world and fire the initial-spawn
// event for each one. Returns the players in creation order.
// A per-index `factory(i)` may return extra makePlayer() options.
export function spawnPlayers(count, factory) {
   const players = [];
   for (let i = 0; i < count; i++) {
      const extra = factory ? factory(i) : {};
      const player = makePlayer({ id: 'mp-' + i, name: 'Player' + i, ...extra });
      __test.worldPlayers.push(player);
      joinPlayer(player);
      players.push(player);
   }
   return players;
}

export function leaveAllPlayers(players) {
   for (const player of players) leavePlayer(player);
}

// Clear world/player state between simulation tests without dropping the
// listeners the real addon registered when it was imported.
export function resetWorld() {
   __test.resetWorldState();
   uiTest.reset();
}
