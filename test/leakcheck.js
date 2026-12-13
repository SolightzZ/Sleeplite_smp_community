#!/usr/bin/env node
'use strict';

/**
 * @file Leak check for listeners, timers and per-player state (no game).
 *
 *   node test/leakcheck.js           run test/units/leak.test.js through Node
 *   node test/leakcheck.js --json    single JSON line for test/report.js
 *
 * The scenario itself lives in test/units/leak.test.js so it can use the
 * mock scheduler. This wrapper only runs it and forwards the result.
 * It keeps the performance, memory and unit systems separate (note.txt
 * section 9): this tool owns memory/lifecycle alone.
 *
 * Exit code: 0 = no leak, 1 = leak or scenario failed, 2 = setup problem.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const HOOKS = path.join(__dirname, 'units', 'hooks.mjs');
const SCENARIO = path.join(__dirname, 'units', 'leak.test.js');

function main() {
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/leakcheck.js [--json]');
      return 0;
   }
   if (!fs.existsSync(SCENARIO)) {
      console.error('Not found: test/units/leak.test.js');
      return 2;
   }
   // One temp file per run, passed to the scenario child by env var.
   // Two leakcheck processes at once cannot overwrite each other's result.
   const leakFile = path.join(os.tmpdir(), 'smp-dev-leak-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.json');
   const result = spawnSync(process.execPath,
      ['--import', pathToFileURL(HOOKS).href, '--test', SCENARIO],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, SMP_DEV_LEAK_FILE: leakFile } });
   if (result.error) {
      console.error('Cannot start Node: ' + result.error.message);
      return 2;
   }
   const stdout = String(result.stdout || '');
   let data = null;
   try { data = JSON.parse(fs.readFileSync(leakFile, 'utf8')); } catch { data = null; }
   if (!data) {
      const line = stdout.split(/\r?\n/).find((l) => l.startsWith('LEAKCHECK '));
      if (line) { try { data = JSON.parse(line.slice('LEAKCHECK '.length)); } catch { data = null; } }
   }
   const pass = result.status === 0 && data && data.ok === true;
   try { fs.unlinkSync(leakFile); } catch { /* already gone */ }
   if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ pass, ...data }));
   } else {
      process.stdout.write(stdout);
      if (result.stderr) process.stderr.write(String(result.stderr));
      console.log(pass ? 'OK: no leak.' : 'FAIL: leak or scenario error.');
   }
   return pass ? 0 : 1;
}

process.exit(main());
