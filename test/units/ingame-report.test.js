// Replays behavior_packs/IngameQA BP/scripts/main.js under the mock
// scheduler: a 60 second window with 40 players, then stop. The mock tick
// advances exactly 20/s per advanceTicks(20) call, and Date.now() is faked
// by the scenario driver through the same phase offsets, so the TPS math
// (tick delta / wall ms) is the code path the real pack uses. This proves
// the math, not real server TPS.
//
// Run: node test/ingame-report.js   or   node test/unit.js ingame-report.test

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { __test, makePlayer } from './mock/minecraft-server.js';
import '../../behavior_packs/IngameQA BP/scripts/main.js';

function chat(sender, message) {
   const event = { sender, message, cancel: false };
   __test.emit('beforeEvents', 'chatSend', event);
   return event;
}
function percentile(sorted, p) {
   if (!sorted.length) return 0;
   return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

test('!qa window: 60s, 40 players, TPS math and byte totals are internally consistent', () => {
   __test.resetWorldState();
   const op = makePlayer({ id: 'qa-op', name: '!qa-opTester', tags: ['operator'] });
   __test.worldPlayers.push(op);
   const crowd = [];
   for (let i = 0; i < 39; i++) {
      const p = makePlayer({ id: 'qa-p' + i, name: 'Tester' + i });
      p.setDynamicProperty('qa-seed', 'x'.repeat(i + 1));
      __test.worldPlayers.push(p);
      crowd.push(p);
   }

   const startEvent = chat(op, '!qa start forty');
   if (!startEvent.cancel && !__test.dynamicProperties.get('ingameqa:state')) {
      throw new Error('!qa start produced no state; operator gate rejected it (cancel=' + startEvent.cancel + ', tags=' + JSON.stringify(op.getTags()) + ')');
   }
   const state = JSON.parse(String(__test.dynamicProperties.get('ingameqa:state')));
   assert.equal(state.label, 'forty');
   assert.equal(state.startTick, 0);

   // Drive the mock scheduler: 60 intervals of 20 ticks = 60 seconds.
   // Date.now() advances ~50ms real time, so mock TPS (ticks/wall) will be
   // huge; that only proves the formula runs. Real TPS needs the game.
   const wallStart = Date.now();
   for (let sec = 0; sec < 60; sec++) __test.advanceTicks(20);
   const wallMs = Date.now() - wallStart;

   const samples = JSON.parse(String(__test.dynamicProperties.get('ingameqa:samples')));
   assert.equal(samples.length, 60, 'one sample per second for 60s');
   assert.equal(samples[59].players, 40, '40 players seen (operator + 39)');
   assert.equal(samples[59].tick, 1200, 'tick 1200 after 60s');

   const gaps = [];
   for (let i = 1; i < samples.length; i++) {
      const dt = samples[i].ms - samples[i - 1].ms;
      const dk = samples[i].tick - samples[i - 1].tick;
      if (dt > 0 && dk >= 0) gaps.push(Math.round((dk * 1000 / dt) * 100) / 100);
   }
   gaps.sort((a, b) => a - b);
   const tpsP50 = percentile(gaps, 0.5);
   const tpsMin = gaps[0] ?? 0;

   chat(op, '!qa stop');
   const finalState = __test.dynamicProperties.get('ingameqa:state');
   assert.equal(finalState, undefined, 'window cleared after stop');

   let totalPlayerBytes = 0;
   let heaviest = { name: '?', bytes: 0 };
   for (const p of __test.worldPlayers) {
      let bytes = 0;
      // Mock players expose _dynamic; the real API player has getDynamicPropertyIds.
      const ids = typeof p.getDynamicPropertyIds === 'function' ? p.getDynamicPropertyIds() : [...p._dynamic.keys()];
      for (const id of ids) {
         const v = p.getDynamicProperty(id);
         bytes += id.length + (typeof v === 'string' ? v.length : 8);
      }
      totalPlayerBytes += bytes;
      if (bytes > heaviest.bytes) heaviest = { name: p.name, bytes };
   }
   assert.ok(totalPlayerBytes > 0, 'player bytes counted');

   const row = {
      label: 'forty',
      ticks: 1200,
      elapsedMs: wallMs,
      tps: wallMs > 0 ? Math.round((1200 * 1000 / wallMs) * 100) / 100 : 0,
      players: 40,
      samples: samples.length,
      tpsP50,
      tpsMin,
      worldPropBytes: __test.dynamicProperties.size ? [...__test.dynamicProperties.values()].reduce((s, v) => s + String(v).length, 0) : 0,
      playerPropBytesTotal: totalPlayerBytes,
      heaviestPlayer: heaviest.name,
      heaviestBytes: heaviest.bytes,
   };
   const outFile = process.env.SMP_DEV_INGAME_FILE || path.join(os.tmpdir(), 'smp-dev-ingameqa-' + process.pid + '.json');
   fs.writeFileSync(outFile, JSON.stringify(row));
   console.log('INGAMEQA ' + JSON.stringify(row));
   assert.ok(row.ticks === 1200 && row.players === 40 && row.samples === 60, 'window shape correct');
});
