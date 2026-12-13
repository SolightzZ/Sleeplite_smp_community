// Performance scenarios for test/bench.js (note.txt section 3).
// Each scenario prints one BENCH line with real Node time from
// __test.stats() (test/units/mock/minecraft-server.js). These numbers
// compare versions on this machine; they are not game TPS or CPU.
//
// Run: node test/bench.js   or   node test/unit.js perf.bench

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { __test, captureConsole, spawnPlayers, leaveAllPlayers, resetWorld } from '../support.js';
import { Registry } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { cache } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js';
import { compareItemsByMode } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/item.js';
import { makeItem } from '../../mock/minecraft-server.js';

// Importing the real entry registers every router handler, like the game does.
import '../../../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

// node --test swallows console.log, so rows go to a file: the one named by
// SMP_DEV_BENCH_FILE (set by test/bench.js, unique per run), or a pid file
// when run directly with node test/unit.js.
const BENCH_FILE = process.env.SMP_DEV_BENCH_FILE || path.join(os.tmpdir(), 'smp-dev-bench-' + process.pid + '.json');
function bench(name) {
   const s = __test.stats();
   appendBench({ name, ms: s.msTotal, callbacks: s.callbacks, handlers: s.handlerCalls, ticks: s.ticks });
   return s;
}
function appendBench(row) {
   let rows = [];
   try { rows = JSON.parse(fs.readFileSync(BENCH_FILE, 'utf8')); } catch { rows = []; }
   rows.push(row);
   fs.writeFileSync(BENCH_FILE, JSON.stringify(rows));
}
// Direct runs (no env file) would leave the pid file behind; bench.js runs
// read theirs after this process exits, so only clean up the fallback file.
if (!process.env.SMP_DEV_BENCH_FILE) {
   after(() => { try { fs.unlinkSync(BENCH_FILE); } catch { /* already gone */ } });
}

function scenario(count, label) {
   resetWorld();
   __test.advanceTicks(1);
   captureConsole({ after: () => {} });
   __test.resetStats();
   const players = spawnPlayers(count);
   assert.equal(Registry.getPlayers().length, count, label + ': all players registered');
   for (const player of players) {
      const event = { sender: player, message: 'hello' };
      __test.emit('beforeEvents', 'chatSend', event);
      assert.equal(event.cancel, undefined, label + ': plain chat not canceled');
   }
   __test.advanceTicks(20);
   const during = bench('players-' + label);
   leaveAllPlayers(players);
   assert.equal(Registry.getPlayers().length, 0, label + ': registry empty after leave');
   return during;
}

test('bench single player (1)', () => { scenario(1, '1'); });
test('bench small multiplayer (5)', () => { scenario(5, '5'); });
test('bench medium multiplayer (16)', () => { scenario(16, '16'); });
test('bench large multiplayer (40)', () => { scenario(40, '40'); });
test('bench target (50)', () => { scenario(50, '50'); });
test('bench stress (60)', () => { scenario(60, '60'); });

test('bench cache tick helpers (200 ticks x 40 players)', () => {
   resetWorld();
   __test.advanceTicks(1);
   const players = spawnPlayers(40);
   __test.resetStats();
   const started = performance.now();
   for (let tick = 0; tick < 200; tick++) {
      __test.advanceTicks(1);
      cache.getPlayers();
      cache.getDynamicProperty('bench-key');
   }
   const ms = Math.round((performance.now() - started) * 100) / 100;
   const s = __test.stats();
   appendBench({ name: 'cache-200x40', ms, callbacks: s.callbacks, handlers: s.handlerCalls, ticks: s.ticks });
   leaveAllPlayers(players);
});

test('bench sorter compare (2000 pairs)', () => {
   const a = makeItem('minecraft:stone', { amount: 32 });
   const b = makeItem('minecraft:diamond', { amount: 1, enchantments: { sharpness: 5 } });
   const started = performance.now();
   let total = 0;
   for (let i = 0; i < 2000; i++) {
      total += compareItemsByMode(a, b, 'rarity');
      total += compareItemsByMode(a, b, 'name');
   }
   const ms = Math.round((performance.now() - started) * 100) / 100;
   appendBench({ name: 'sorter-compare-2000', ms, callbacks: 0, handlers: 0, ticks: 0 });
   assert.ok(Number.isFinite(total), 'comparison produced a number');
});

test('bench registry snapshot (50 players x10 calls)', () => {
   resetWorld();
   __test.advanceTicks(1);
   const players = spawnPlayers(50);
   Registry.getPlayers();
   __test.resetStats();
   const started = performance.now();
   for (let i = 0; i < 10; i++) {
      Registry.getPlayers();
      Registry.getEntries();
   }
   const ms = Math.round((performance.now() - started) * 100) / 100;
   const s = __test.stats();
   appendBench({ name: 'registry-50x10', ms, callbacks: s.callbacks, handlers: s.handlerCalls, ticks: s.ticks });
   leaveAllPlayers(players);
});
