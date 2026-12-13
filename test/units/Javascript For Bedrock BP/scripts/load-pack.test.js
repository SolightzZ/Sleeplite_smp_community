// Full-pack load smoke test (mock): imports the real entry the way the game
// does, fires startup + worldLoad, runs the first ticks, and joins a player.
// Prints per-phase timings as test diagnostics. Node mock time only -- this
// says nothing about in-game watchdog numbers (measure those in the game).
// Run: node test/unit.js load-pack

import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, captureConsole, joinPlayer, loadMain, resetWorld, flushMicrotasks } from '../support.js';
import { Registry } from '../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';

const EXPECTED_COMMANDS = [
   'addon:server', 'addon:afk', 'addon:c', 'addon:r', 'addon:rw',
   'addon:help', 'addon:rule', 'addon:vote', 'addon:websites', 'addon:d',
   'addon:xz', 'addon:zoom', 'addon:spawnprotec',
   'addon:ban', 'addon:unban', 'addon:kick', 'addon:banlist', 'addon:playtime',
];

test('whole pack loads: import, startup registration, worldLoad, first ticks, first join', async (t) => {
   const captured = captureConsole(t);
   resetWorld();

   const tImport0 = performance.now();
   await loadMain();
   const importMs = performance.now() - tImport0;

   const names = [];
   const enums = [];
   const init = {
      customCommandRegistry: {
         registerCommand(def) { names.push(def.name); },
         registerEnum(name) { enums.push(name); },
      },
   };
   const tStartup0 = performance.now();
   __test.emitStartup(init);
   const startupMs = performance.now() - tStartup0;

   const tWorld0 = performance.now();
   __test.emit('afterEvents', 'worldLoad', {});
   const worldLoadMs = performance.now() - tWorld0;

   // First ticks: staggered startup loads (zone/ban/spawn/playerTime),
   // dropheads boards, jobs data.
   __test.advanceTicks(6);
   await flushMicrotasks();

   for (const name of EXPECTED_COMMANDS) {
      assert.ok(names.includes(name), name + ' registered; got: ' + names.join(','));
   }
   assert.equal(enums.length >= 1, true, 'sort enum registered');

   const player = makePlayer({ id: 'loadpack-1', name: 'Loader' });
   __test.worldPlayers.push(player);
   joinPlayer(player);
   assert.equal(Registry.get(player.id)?.player, player, 'player registered on join');

   t.diagnostic(
      'load-pack (Node mock, not game time): import=' + Math.round(importMs) + 'ms' +
      ' startupRegistration=' + Math.round(startupMs) + 'ms' +
      ' worldLoad=' + Math.round(worldLoadMs) + 'ms' +
      ' commands=' + names.length,
   );
   assert.ok(Number.isFinite(importMs) && importMs >= 0);
   // Node's own typeless-package warning lands in console.error too; ignore it.
   const addonErrors = captured.errors.filter((e) =>
      !e.includes('MODULE_TYPELESS') && !e.includes('Reparsing as ES module') && !e.includes('To eliminate this warning'));
   assert.equal(addonErrors.length, 0, 'no addon console errors during load: ' + addonErrors.join(' | '));

   t.after(() => Registry.remove(player.id));
});
