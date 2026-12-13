import { system } from '@minecraft/server';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';
import { logError } from './logger.js';

const _registry = new Map();

// Per-tick snapshot of the valid players/entries, rebuilt once per tick
// (and whenever the registry changes) instead of rescanning on every
// call. getPlayers()/getEntries() still return copies, so callers may
// store or mutate the result exactly as before.
let _snapshotTick = -1;
let _snapshotVersion = -1;
let _version = 0;
let _playersSnapshot = [];
let _entriesSnapshot = [];

const refreshSnapshot = () => {
   const tick = system.currentTick;
   if (_snapshotTick === tick && _snapshotVersion === _version) return;
   const players = [];
   const entries = [];
   for (const entry of _registry.values()) {
      if (!pcheck(entry.player)) continue;
      players.push(entry.player);
      entries.push(entry);
   }
   _playersSnapshot = players;
   _entriesSnapshot = entries;
   _snapshotTick = tick;
   _snapshotVersion = _version;
};

export const Registry = {
   add(player) {
      if (!pcheck(player) || _registry.has(player.id)) return;
      _registry.set(player.id, {
         player,
         data: { kills: 0, deaths: 0, coins: 0, afkTicks: 0 },
         joinedAt: Date.now(),
      });
      _version++;
   },

   remove(playerId) {
      if (_registry.delete(playerId)) _version++;
   },

   get(id) {
      return _registry.get(id) ?? null;
   },

   getEntries() {
      refreshSnapshot();
      // Copy: callers may store or mutate the result.
      return [..._entriesSnapshot];
   },

   getPlayers() {
      refreshSnapshot();
      // Copy: callers may store or mutate the result.
      return [..._playersSnapshot];
   },

   sweep() {
      let changed = false;
      for (const [id, entry] of _registry) {
         if (!pcheck(entry.player)) {
            _registry.delete(id);
            changed = true;
         }
      }
      if (changed) _version++;
   },

   init() {
      try {
         for (const player of cache.getAllPlayers()) {
            this.add(player);
         }
      } catch (error) {
         logError('Registry', 'Failed to initialize existing players', error);
      }
   },
};

system.runInterval(() => {
   Registry.sweep();
}, 600);
