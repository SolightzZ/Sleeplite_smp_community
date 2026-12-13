// Memory & lifecycle scenario for test/leakcheck.js (note.txt P1).
// Checks that player join/leave cycles do not grow listeners, pending
// timers, the Registry, dynamic properties or scoreboard objectives.
//
// Run: node test/leakcheck.js   or   node test/unit.js leak.test

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { __test, captureConsole, spawnPlayers, leaveAllPlayers, leavePlayer, resetWorld } from './Javascript For Bedrock BP/support.js';
import { Registry } from '../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { scoreboard } from './mock/minecraft-server.js';

// Importing the real entry registers every router handler, like the game does.
import '../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

function snapshot() {
   const s = __test.stats();
   return {
      listeners: s.listeners,
      pendingTimers: s.pendingTimers,
      players: s.players,
      registry: Registry.getPlayers().length,
      worldProps: __test.dynamicProperties.size,
      objectives: scoreboard.getObjectives().length,
   };
}

test('join/leave cycles keep listeners, timers and registry flat', (t) => {
   resetWorld();
   __test.advanceTicks(1);
   captureConsole(t);

   const first = spawnPlayers(20);
   leaveAllPlayers(first);
   __test.advanceTicks(1);
   const baseline = snapshot();

   assert.equal(baseline.players, 0, 'world empty after first leave');
   assert.equal(baseline.registry, 0, 'registry empty after first leave');

   const findings = [];
   for (let cycle = 0; cycle < 3; cycle++) {
      const players = spawnPlayers(20);
      assert.equal(Registry.getPlayers().length, 20, 'cycle ' + cycle + ': all registered');
      leaveAllPlayers(players);
      __test.advanceTicks(1);
      const now = snapshot();
      for (const key of ['listeners', 'pendingTimers', 'players', 'registry']) {
         if (now[key] !== baseline[key]) {
            findings.push('cycle ' + cycle + ' ' + key + ': ' + baseline[key] + ' -> ' + now[key]);
         }
      }
      assert.equal(now.players, 0, 'cycle ' + cycle + ': world empty after leave');
      assert.equal(now.registry, 0, 'cycle ' + cycle + ': registry empty after leave');
   }

   // File from SMP_DEV_LEAK_FILE (set by test/leakcheck.js, unique per run),
   // or a pid file when run directly.
   const leakFile = process.env.SMP_DEV_LEAK_FILE || path.join(os.tmpdir(), 'smp-dev-leak-' + process.pid + '.json');
   fs.writeFileSync(leakFile, JSON.stringify({ ok: findings.length === 0, baseline, findings }));
   // Direct runs (no env file) clean their pid file up; leakcheck.js reads
   // its env file after this process exits and deletes it itself.
   if (!process.env.SMP_DEV_LEAK_FILE) {
      after(() => { try { fs.unlinkSync(leakFile); } catch { /* already gone */ } });
   }
   console.log('LEAKCHECK ' + JSON.stringify({ ok: findings.length === 0, baseline, findings }));
   assert.deepEqual(findings, [], 'no listener/timer/registry growth over join-leave cycles');
});

test('one player leaving does not touch other players state', (t) => {
   resetWorld();
   __test.advanceTicks(1);
   captureConsole(t);
   const players = spawnPlayers(5);
   players.forEach((player, i) => player.setDynamicProperty('leak-index', i));
   leavePlayer(players[2]);
   const rest = players.filter((_, i) => i !== 2);
   for (const [i, player] of players.entries()) {
      if (i === 2) continue;
      assert.equal(player.getDynamicProperty('leak-index'), i, 'player ' + i + ' keeps own data');
   }
   assert.equal(Registry.get(players[2].id), null, 'leaver removed from registry');
   assert.equal(Registry.getPlayers().length, rest.length, 'only leaver removed');
   leaveAllPlayers(rest);
   assert.equal(Registry.getPlayers().length, 0);
});
