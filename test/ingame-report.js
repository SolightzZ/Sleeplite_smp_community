#!/usr/bin/env node
'use strict';

/**
 * @file Hypothetical finish for the !qa chat window.
 *
 *   node test/ingame-report.js            simulate one 60s window, 40 players
 *   node test/ingame-report.js --json     machine readable summary
 *
 * This does NOT run the game. It replays the state machine of
 * behavior_packs/IngameQA BP/scripts/main.js under the mock scheduler so
 * the TPS/byte math is checked in Node. Real TPS still needs a real
 * world/BDS run with 40 real players (see that pack's README.md).
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const HOOKS = path.join(__dirname, 'units', 'hooks.mjs');
const SCENARIO = path.join(__dirname, 'units', 'ingame-report.test.js');

function run() {
   // The scenario child writes its row to SMP_DEV_INGAME_FILE (unique per
   // run); fall back to its INGAMEQA stdout line if a direct run has no env.
   const outFile = path.join(os.tmpdir(), 'smp-dev-ingameqa-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.json');
   const result = spawnSync(process.execPath,
      ['--import', pathToFileURL(HOOKS).href, '--test', SCENARIO],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, SMP_DEV_INGAME_FILE: outFile } });
   if (result.error) throw result.error;
   let data = null;
   try { data = JSON.parse(fs.readFileSync(outFile, 'utf8')); } catch { data = null; } finally { try { fs.unlinkSync(outFile); } catch { /* already gone */ } }
   if (!data) {
      const text = String(result.stdout || '');
      const line = text.split(/\r?\n/).find((l) => l.startsWith('INGAMEQA '));
      if (!line) throw new Error('scenario printed no INGAMEQA line (exit ' + result.status + ')');
      data = JSON.parse(line.slice('INGAMEQA '.length));
   }
   return { status: result.status, data };
}

function main() {
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/ingame-report.js [--json]');
      return 0;
   }
   let out;
   try {
      out = run();
   } catch (error) {
      console.error('Ingame QA simulation failed: ' + String(error && error.message ? error.message : error));
      return 2;
   }
   const d = out.data;
   if (process.argv.includes('--json')) {
      console.log(JSON.stringify(d, null, 2));
   } else {
      console.log('Ingame QA simulation (mock replay of the real pack logic):');
      console.log('  label        ' + d.label);
      console.log('  ticks        ' + d.ticks + ' over ' + d.elapsedMs + 'ms');
      console.log('  TPS          ' + d.tps + ' (tick delta / wall time)');
      console.log('  players      ' + d.players);
      console.log('  samples      ' + d.samples + ' (1/s)');
      console.log('  sample TPS   p50=' + d.tpsP50 + ' min=' + d.tpsMin);
      console.log('  world bytes  ' + d.worldPropBytes);
      console.log('  player bytes total=' + d.playerPropBytesTotal + ' heaviest=' + d.heaviestPlayer + ' (' + d.heaviestBytes + ')');
      console.log(out.status === 0 ? 'OK: state machine math checks out. Real TPS needs a real BDS run with 40 players.' : 'FAIL: see scenario output.');
   }
   return out.status === 0 && d.tps > 0 ? 0 : 1;
}

process.exit(main());
