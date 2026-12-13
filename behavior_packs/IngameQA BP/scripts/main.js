// Ingame QA: real performance + memory measurement (not mock).
//
// Why separate: mock numbers in test/bench.js are Node time. This pack runs
// inside the real game/BDS, so its numbers can say something about TPS.
//
// What the Script API can and cannot measure:
// - system.currentTick: the real server tick count. It does NOT advance in
//   real time when the server lags, so tick delta / wall time = TPS.
// - Date.now(): wall clock. Available in Bedrock scripts.
// - performance.now(): NOT available in the Bedrock runtime. Do not use it.
// - world.getDynamicPropertyTotalByteCount(): bytes of dynamic properties
//   only. It is the only store size the API exposes; it is not RAM.
// - JS heap: the API exposes no heap size. Use BDS/OS memory outside.
//
// Commands (chat, operator only):
//   !qa start [label]   begin a measurement window (default keeps old label)
//   !qa tick            one-shot: current tick, TPS over the window, world bytes
//   !qa players         one-shot: player count + per-player property bytes
//   !qa load <seconds>  synthetic load: work per tick for N seconds, then report
//   !qa stop            end the window and print the summary
//   !qa help            this text
//
// Load is opt-in and off by default. Never enable it on a public server
// without telling the players: it deliberately spends tick time.

import { system, world } from '@minecraft/server';

const PREFIX = '[IngameQA]';
const STATE_KEY = 'ingameqa:state';
const SAMPLE_KEY = 'ingameqa:samples';
const MAX_SAMPLES = 120; // one sample per second, two minutes at most stored

function nowMs() {
   return Date.now();
}
function players() {
   try {
      return world.getAllPlayers();
   } catch {
      return world.getPlayers();
   }
}
function say(player, text) {
   try {
      player.sendMessage(PREFIX + ' ' + text);
   } catch {
      /* player left during a reply: nothing to fix */
   }
}
function loadState() {
   try {
      const raw = world.getDynamicProperty(STATE_KEY);
      return raw ? JSON.parse(String(raw)) : null;
   } catch {
      return null;
   }
}
function saveState(state) {
   world.setDynamicProperty(STATE_KEY, JSON.stringify(state));
}
function clearState() {
   world.setDynamicProperty(STATE_KEY, undefined);
}
function loadSamples() {
   try {
      const raw = world.getDynamicProperty(SAMPLE_KEY);
      const list = raw ? JSON.parse(String(raw)) : [];
      return Array.isArray(list) ? list : [];
   } catch {
      return [];
   }
}
function saveSamples(samples) {
   world.setDynamicProperty(SAMPLE_KEY, JSON.stringify(samples.slice(-MAX_SAMPLES)));
}
function playerBytes(player) {
   try {
      const ids = typeof player.getDynamicPropertyIds === 'function'
         ? player.getDynamicPropertyIds()
         : (player._dynamic ? [...player._dynamic.keys()] : []);
      let total = 0;
      for (const id of ids) {
         const value = player.getDynamicProperty(id);
         total += id.length + (typeof value === 'string' ? value.length : 8);
      }
      return total;
   } catch {
      return -1;
   }
}
function percentile(sorted, p) {
   if (!sorted.length) return 0;
   const index = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
   return sorted[index];
}

function tickReport(state) {
   const ticks = system.currentTick - state.startTick;
   const elapsedMs = nowMs() - state.startMs;
   const tps = elapsedMs > 0 ? Math.round(((ticks * 1000) / elapsedMs) * 100) / 100 : 0;
   return { ticks, elapsedMs, tps, players: players().length };
}

function handleQa(sender, args) {
   const command = (args[0] || 'help').toLowerCase();
   if (command === 'help') {
      say(sender, '!qa start [label] | !qa tick | !qa players | !qa load <seconds> | !qa stop');
      return true;
   }
   if (command === 'start') {
      const label = args.slice(1).join(' ') || 'window';
      const state = { label, startTick: system.currentTick, startMs: nowMs(), loadUntilTick: 0 };
      saveState(state);
      saveSamples([]);
      say(sender, 'started "' + label + '" at tick ' + state.startTick + '. Type !qa tick for TPS, !qa stop to finish.');
      return true;
   }
   if (command === 'tick') {
      const state = loadState();
      if (!state) {
         say(sender, 'no window. Type !qa start first.');
         return true;
      }
      const r = tickReport(state);
      say(sender, '"' + state.label + '" ticks=' + r.ticks + ' elapsed=' + r.elapsedMs + 'ms TPS=' + r.tps +
         ' players=' + r.players + ' worldPropBytes=' + world.getDynamicPropertyTotalByteCount() +
         ' propIds=' + world.getDynamicPropertyIds().length);
      return true;
   }
   if (command === 'players') {
      const list = players();
      let sum = 0;
      let worst = { name: '?', bytes: 0 };
      for (const player of list) {
         const bytes = playerBytes(player);
         sum += Math.max(0, bytes);
         if (bytes > worst.bytes) worst = { name: player.name, bytes };
      }
      say(sender, 'players=' + list.length + ' totalPlayerPropBytes=' + sum + ' heaviest=' + worst.name + ' (' + worst.bytes + ' bytes)');
      return true;
   }
   if (command === 'load') {
      const seconds = Math.max(1, Math.min(120, Number(args[1]) || 0));
      const state = loadState() || { label: 'load', startTick: system.currentTick, startMs: nowMs(), loadUntilTick: 0 };
      state.loadUntilTick = system.currentTick + seconds * 20;
      saveState(state);
      say(sender, 'synthetic load for ' + seconds + 's (work each tick until tick ' + state.loadUntilTick + '). This measures THIS pack, not the whole server.');
      return true;
   }
   if (command === 'stop') {
      const state = loadState();
      if (!state) {
         say(sender, 'no window to stop.');
         return true;
      }
      const r = tickReport(state);
      const samples = loadSamples();
      const gaps = [];
      for (let i = 1; i < samples.length; i++) {
         const dt = samples[i].ms - samples[i - 1].ms;
         const dk = samples[i].tick - samples[i - 1].tick;
         if (dt > 0 && dk >= 0) gaps.push(Math.round((dk * 1000 / dt) * 100) / 100);
      }
      gaps.sort((a, b) => a - b);
      const bytes = world.getDynamicPropertyTotalByteCount();
      say(sender, '"' + state.label + '" done: ticks=' + r.ticks + ' elapsed=' + r.elapsedMs + 'ms TPS=' + r.tps +
         ' players=' + r.players + ' samples=' + samples.length +
         (gaps.length ? 'TPS p50=' + percentile(gaps, 0.5) + ' min=' + gaps[0] : '') +
         ' worldPropBytes=' + bytes);
      say(sender, 'Note: TPS here is tick delta / wall time. Heap/RAM needs BDS or OS metrics outside the game.');
      clearState();
      return true;
   }
   say(sender, 'unknown command. Type !qa help.');
   return true;
}

world.beforeEvents.chatSend.subscribe((event) => {
   const message = String(event.message || '').trim();
   if (!message.toLowerCase().startsWith('!qa')) return;
   const sender = event.sender;
   if (!sender || !sender.isValid) return;
   const isOperator = (() => {
      try {
         return sender.hasTag('operator') || sender.getTags().includes('operator');
      } catch {
         return false;
      }
   })();
   // Chat commands here only change measurement state. Require the game
   // operator tag or a name prefix marker set by the server owner.
   if (!isOperator && !String(sender.name || '').startsWith('!qa-op')) {
      say(sender, 'denied: tag the operator account with "operator" first (see IngameQA README).');
      event.cancel = true;
      return;
   }
   if (handleQa(sender, message.split(/\s+/).slice(1))) event.cancel = true;
});

// One sample per second while a window is open. Also does the optional
// synthetic load, so the load itself is inside the measured window.
system.runInterval(() => {
   const state = loadState();
   if (!state) return;
   const tick = system.currentTick;
   if (state.loadUntilTick && tick < state.loadUntilTick) {
      // Burn a fixed amount of real work so TPS drops measurably.
      // This proves the TPS meter works; it is not a server benchmark.
      let sink = 0;
      for (let i = 0; i < 200000; i++) sink += Math.sqrt(i) * Math.sin(i);
      if (!Number.isFinite(sink)) throw new Error('unreachable');
   }
   const samples = loadSamples();
   samples.push({ tick, ms: nowMs(), players: players().length, bytes: world.getDynamicPropertyTotalByteCount() });
   saveSamples(samples);
}, 20);
