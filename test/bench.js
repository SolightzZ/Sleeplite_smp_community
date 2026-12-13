#!/usr/bin/env node
'use strict';

/**
 * @file Performance measurement for the mocks (no game, no TPS/CPU claim).
 *
 *   node test/bench.js                 run the main scenarios, print a table
 *   node test/bench.js --json          machine readable result
 *   node test/bench.js --repeats=5     runs per scenario (default 5)
 *   node test/bench.js --max-ms=5      fail if any run is slower
 *
 * It uses the manual scheduler in test/units/mock/minecraft-server.js:
 * `__test.stats()` gives real Node elapsed time and call counts. The numbers
 * compare code versions against each other on this machine; they are not
 * game tick cost. Report them as such (see test/report.js).
 *
 * Scenarios cover note.txt section 3: 1, 5, 16, 40 and 60 players, plus the
 * hot helpers that run every tick (cache, registry, sorter compare).
 *
 * Exit code: 0 = measured ok, 1 = a scenario is slower than --max-ms
 * (or a scenario itself failed), 2 = setup problem.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const HOOKS = path.join(__dirname, 'units', 'hooks.mjs');

function arg(name, fallback) {
   const hit = process.argv.find((a) => a.startsWith(name + '='));
   if (!hit) return fallback;
   const value = Number(hit.slice(name.length + 1));
   return Number.isFinite(value) ? value : fallback;
}

// One temp file per run (pid + time), passed to the scenario child by env
// var. Two bench/report processes at once can no longer overwrite each
// other's rows. The scenario child reads SMP_DEV_BENCH_FILE.
function benchFileForRun() {
   return path.join(os.tmpdir(), 'smp-dev-bench-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.json');
}
function unlinkQuiet(file) {
   try { fs.unlinkSync(file); } catch { /* already gone */ }
}

/** Run one scenario file through node --test and read its bench rows from `benchFile`. */
function measure(file, benchFile) {
   unlinkQuiet(benchFile);
   const result = spawnSync(process.execPath,
      ['--import', pathToFileURL(HOOKS).href, '--test', file],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, SMP_DEV_BENCH_FILE: benchFile } });
   if (result.error) return { file, error: String(result.error.message) };
   let runs = [];
   try { runs = JSON.parse(fs.readFileSync(benchFile, 'utf8')); } catch { runs = []; } finally { unlinkQuiet(benchFile); }
   if (!Array.isArray(runs) || !runs.length) {
      return { file, error: 'no bench rows (exit ' + result.status + ')' };
   }
   const byName = new Map();
   for (const run of runs) {
      if (!byName.has(run.name)) byName.set(run.name, []);
      byName.get(run.name).push(run);
   }
   const scenarios = [];
   for (const [name, list] of byName) {
      const sorted = list.map((r) => r.ms).sort((a, b) => a - b);
      const pick = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
      const first = list[0];
      scenarios.push({
         name,
         runs: list.length,
         avgMs: Math.round((list.reduce((s, r) => s + r.ms, 0) / list.length) * 100) / 100,
         minMs: sorted[0],
         maxMs: sorted[sorted.length - 1],
         p95Ms: pick(0.95),
         p99Ms: pick(0.99),
         callbacks: first.callbacks,
         handlers: first.handlers,
         ticks: first.ticks,
      });
   }
   return { file: path.relative(ROOT, file).split(path.sep).join('/'), scenarios };
}

function stats(values) {
   const sorted = [...values].sort((a, b) => a - b);
   const pick = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
   return {
      runs: values.length,
      avgMs: Math.round((values.reduce((s, r) => s + r, 0) / values.length) * 100) / 100,
      minMs: sorted[0],
      maxMs: sorted[sorted.length - 1],
      p95Ms: pick(0.95),
      p99Ms: pick(0.99),
   };
}

function main() {
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/bench.js [--json] [--repeats=N] [--max-ms=N]');
      return 0;
   }
   const repeats = Math.max(1, Math.floor(arg('--repeats', 5)));
   const maxMs = arg('--max-ms', Infinity);

   const benchFiles = [];
   const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
         const full = path.join(dir, e.name);
         if (e.isDirectory()) walk(full);
         else if (e.name.endsWith('.bench.test.js')) benchFiles.push(full);
      }
   };
   walk(path.join(__dirname, 'units'));
   benchFiles.sort();
   if (!benchFiles.length) {
      console.error('No *.bench.test.js file under test/units/');
      return 2;
   }

   const all = [];
   const problems = [];
   for (const fileWalk of benchFiles) {
      // Each scenario file prints one BENCH line per repetition itself;
      // run it once per repeat so the numbers are independent processes.
      const runs = [];
      // One file for all repeats of this scenario file; each child run
      // starts by clearing it, so repeats still get independent rows.
      const benchFile = benchFileForRun();
      for (let i = 0; i < repeats; i++) {
         const measured = measure(fileWalk, benchFile);
         if (measured.error) {
            problems.push(path.relative(ROOT, fileWalk) + ': ' + measured.error);
            continue;
         }
         for (const s of measured.scenarios) {
            runs.push({ name: s.name, ms: s.avgMs, callbacks: s.callbacks, handlers: s.handlers, ticks: s.ticks });
         }
      }
      unlinkQuiet(benchFile);
      const byName = new Map();
      for (const r of runs) {
         if (!byName.has(r.name)) byName.set(r.name, []);
         byName.get(r.name).push(r);
      }
      for (const [name, list] of byName) {
         const st = stats(list.map((r) => r.ms));
         all.push({
            name,
            file: path.relative(ROOT, fileWalk).split(path.sep).join('/'),
            ...st,
            callbacks: list[0].callbacks,
            handlers: list[0].handlers,
            ticks: list[0].ticks,
         });
         if (Number.isFinite(maxMs) && st.maxMs > maxMs) {
            problems.push(name + ' max ' + st.maxMs + 'ms > ' + maxMs + 'ms');
         }
      }
   }

   all.sort((a, b) => a.name.localeCompare(b.name));
   if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ repeats, maxMs: Number.isFinite(maxMs) ? maxMs : null, scenarios: all, problems }, null, 2));
   } else {
      console.log('Benchmark (Node time under mocks, not game TPS/CPU), ' + repeats + ' run(s) each:');
      console.log('Scenario'.padEnd(28) + 'Avg(ms)   Max(ms)   P95(ms)   Callbacks  Handlers  Ticks');
      for (const s of all) {
         console.log(s.name.padEnd(28) + String(s.avgMs).padEnd(10) + String(s.maxMs).padEnd(10) +
            String(s.p95Ms).padEnd(10) + String(s.callbacks).padEnd(11) + String(s.handlers).padEnd(10) + String(s.ticks));
      }
      for (const p of problems) console.log('PROBLEM: ' + p);
      console.log(problems.length ? problems.length + ' problem(s).' : 'OK: all scenarios measured.');
   }
   return problems.length ? 1 : 0;
}

process.exit(main());
