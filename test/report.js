#!/usr/bin/env node
'use strict';

/**
 * @file One QA report from the separate checks (note.txt sections 6-7, 9).
 *
 *   node test/report.js             read the last records, print the report
 *   node test/report.js --json      machine readable report
 *   node test/report.js --write     also refresh temp/test-record.* first
 *   node test/report.js --out=PATH  write temp/qa-report.md to PATH instead
 *
 * Static Analyzer, API Validator, Test Runner, Performance Monitor and
 * Runtime Validator stay separate processes; the Orchestrator (this file)
 * only reads their results and writes one PASS / WARNING / FAIL report.
 * It never runs a test itself.
 *
 * Inputs (all optional, missing input = WARNING, not a silent pass):
 *   temp/test-record.json        from `node test/unit.js --record`
 *   temp/test-record-prev.json   previous record, saved by --write before
 *                                it refreshes the current one. Regression
 *                                compares the two; with only one record it
 *                                stays WARNING (a file cannot prove it did
 *                                not regress against itself).
 *   node test/bench.js --json, node test/leakcheck.js --json,
 *   node test/staticcheck.js --json, node test/apicheck.js --json
 * are run here only to be read; use --skip-live to read files only.
 * Multiplayer PASS needs bench players-40/60 with no problems AND
 * multiplayer.test.js passed in the record. That is mock evidence,
 * not real-server TPS (see behavior_packs/IngameQA BP/README.md).
 *
 * Exit code: 0 = PASS, 1 = WARNING or FAIL, 2 = setup problem.
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

function runJson(args) {
   const result = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
   if (result.error) return { ok: false, text: String(result.error.message) };
   try {
      const text = String(result.stdout || '');
      const start = text.indexOf('{');
      if (start < 0) return { ok: false, text: 'no JSON in output' };
      return { ok: result.status === 0 || result.status === 1, data: JSON.parse(text.slice(start)) };
   } catch (error) {
      return { ok: false, text: String(error && error.message ? error.message : error) };
   }
}

function readRecordFile(file) {
   if (!fs.existsSync(file)) return null;
   try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      return {
         pass: j.pass === true,
         files: j.files,
         passedFiles: j.passedFiles,
         failedFiles: Array.isArray(j.failedFiles) ? j.failedFiles : [],
         startedAt: j.startedAt || null,
         results: Array.isArray(j.results) ? j.results : [],
      };
   } catch {
      return null;
   }
}

function readRecord() {
   return readRecordFile(path.join(ROOT, 'temp', 'test-record.json'));
}

function readPrevRecord() {
   return readRecordFile(path.join(ROOT, 'temp', 'test-record-prev.json'));
}

function recordFileOk(record, needle) {
   if (!record) return false;
   return record.results.some((r) => String(r.file || '').split(path.sep).join('/').includes(needle) && r.ok === true);
}

function main() {
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/report.js [--json] [--write] [--skip-live] [--out=PATH]');
      return 0;
   }
   if (process.argv.includes('--write')) {
      // Snapshot the current record as the previous one BEFORE refreshing,
      // so Regression below compares two different runs, not a file to itself.
      const current = path.join(ROOT, 'temp', 'test-record.json');
      const previous = path.join(ROOT, 'temp', 'test-record-prev.json');
      if (fs.existsSync(current)) fs.copyFileSync(current, previous);
      const r = spawnSync(process.execPath, [path.join(__dirname, 'unit.js'), '--record'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (r.error) {
         console.error('Cannot refresh test record: ' + r.error.message);
         return 2;
      }
      if (r.stdout) process.stdout.write(String(r.stdout).split(/\r?\n/).slice(-3).join('\n') + '\n');
   }

   const skipLive = process.argv.includes('--skip-live');
   const record = readRecord();
   let bench = null, leak = null, statik = null, api = null;
   if (!skipLive) {
      bench = runJson([path.join(__dirname, 'bench.js'), '--json']).data || null;
      leak = runJson([path.join(__dirname, 'leakcheck.js'), '--json']).data || null;
      statik = runJson([path.join(__dirname, 'staticcheck.js'), '--json']).data || null;
      api = runJson([path.join(__dirname, 'apicheck.js'), '--json']).data || null;
   }

   const apiFiles = api ? api.results.reduce((s, r) => s + (r.files || 0), 0) : 0;
   const apiFindings = api ? api.results.reduce((s, r) => s + ((r.findings || []).length) + (r.uiFindings || 0), 0) : 0;
   const sections = [];
   const add = (name, status, detail) => sections.push({ name, status, detail });

   if (record) {
      add('Unit Tests', record.pass ? 'PASS' : 'FAIL', record.passedFiles + '/' + record.files + ' files');
   } else {
      add('Unit Tests', 'WARNING', 'no temp/test-record.json (run: node test/unit.js --record)');
   }
   if (statik) {
      add('Syntax & Static Analysis', statik.findings && statik.findings.length ? 'FAIL' : 'PASS',
         statik.files + ' files, ' + ((statik.findings || []).length) + ' problem(s)');
   } else {
      add('Syntax & Static Analysis', 'WARNING', 'no staticcheck result');
   }
   if (api) {
      add('API Compatibility', apiFindings ? 'FAIL' : 'PASS', apiFiles + ' files, ' + apiFindings + ' unknown name(s)');
   } else {
      add('API Compatibility', 'WARNING', 'no apicheck result');
   }
   if (bench && bench.scenarios) {
      const worst = bench.scenarios.reduce((m, s) => Math.max(m, s.maxMs || 0), 0);
      add('Performance', 'PASS', bench.scenarios.length + ' scenario(s), worst max ' + worst + 'ms (Node mock time)');
   } else {
      add('Performance', 'WARNING', 'no bench result');
   }
   if (leak) {
      add('Memory & Lifecycle', leak.ok ? 'PASS' : 'FAIL', leak.findings && leak.findings.length ? leak.findings.join('; ') : 'no growth over join-leave cycles');
   } else {
      add('Memory & Lifecycle', 'WARNING', 'no leakcheck result');
   }
   add('Multiplayer', (() => {
      // PASS needs evidence, not just a record file. Evidence: the bench
      // actually ran the 40- and 60-player mock scenarios with no problems,
      // and the multiplayer unit file passed in the record. This is mock
      // evidence only; real 40-player TPS is measured in-game (IngameQA BP).
      const names = bench && Array.isArray(bench.scenarios) ? bench.scenarios.map((s) => s.name) : [];
      const has40 = names.includes('players-40');
      const has60 = names.includes('players-60');
      const benchClean = bench && Array.isArray(bench.problems) && bench.problems.length === 0;
      const unitOk = recordFileOk(record, 'multiplayer.test.js');
      if (bench && (!benchClean || (bench.problems && bench.problems.length))) return 'FAIL';
      if (has40 && has60 && benchClean && unitOk) return 'PASS';
      return 'WARNING';
   })(), (() => {
      const names = bench && Array.isArray(bench.scenarios) ? bench.scenarios.map((s) => s.name) : [];
      const has40 = names.includes('players-40');
      const has60 = names.includes('players-60');
      const unitOk = recordFileOk(record, 'multiplayer.test.js');
      if (has40 && has60 && unitOk) return 'mock bench players-40/60 + multiplayer.test.js passed (not real-server TPS)';
      const missing = [];
      if (!has40) missing.push('no players-40 bench scenario');
      if (!has60) missing.push('no players-60 bench scenario');
      if (!unitOk) missing.push('multiplayer.test.js not passed in record');
      return missing.join('; ') + ' — run node test/bench.js and node test/unit.js --record';
   })());
   add('Regression', (() => {
      const prev = readPrevRecord();
      if (!record) return 'WARNING';
      if (!prev) return 'WARNING';
      if (!record.pass) return 'FAIL';
      const prevFailed = new Set(prev.failedFiles || []);
      const newFailures = (record.failedFiles || []).filter((f) => !prevFailed.has(f));
      return newFailures.length ? 'FAIL' : 'PASS';
   })(), (() => {
      const prev = readPrevRecord();
      if (!record) return 'no current record to compare';
      if (!prev) return 'no previous record (temp/test-record-prev.json); run node test/report.js --write twice';
      if (!record.pass) return 'current record failed: ' + (record.failedFiles || []).join(', ');
      const prevFailed = new Set(prev.failedFiles || []);
      const newFailures = (record.failedFiles || []).filter((f) => !prevFailed.has(f));
      return newFailures.length
         ? 'new failures vs previous record: ' + newFailures.join(', ')
         : 'no new failures vs previous record (' + (prev.startedAt || 'unknown time') + ')';
   })());

   const failed = sections.filter((s) => s.status === 'FAIL').length;
   const warned = sections.filter((s) => s.status === 'WARNING').length;
   const total = record ? record.files : sections.length;
   const verdict = failed ? 'FAIL' : warned ? 'WARNING' : 'PASS';
   const report = { verdict, total, sections, record, benchScenarios: bench ? bench.scenarios : null };

   const out = process.argv.find((a) => a.startsWith('--out='));
   if (process.argv.includes('--json')) {
      console.log(JSON.stringify(report, null, 2));
   } else {
      const lines = ['# Minecraft Script QA Report', ''];
      lines.push('**Verdict: ' + verdict + '**');
      lines.push('');
      lines.push('- Test files: ' + (record ? record.passedFiles + '/' + record.files : 'unknown') + ' passed');
      lines.push('- Sections: ' + sections.filter((s) => s.status === 'PASS').length + '/' + sections.length + ' PASS');
      lines.push('');
      lines.push('## Test Status', '');
      for (const s of sections) lines.push('- ' + s.status + ' ' + s.name + ' — ' + s.detail);
      if (bench && bench.scenarios && bench.scenarios.length) {
         lines.push('', '## Execution Benchmark (Node time under mocks, not game TPS/CPU)', '');
         lines.push('| Scenario | Avg (ms) | Max (ms) | P95 (ms) | Callbacks | Handlers | Ticks |');
         lines.push('|---|---|---|---|---|---|---|');
         for (const s of bench.scenarios) {
            lines.push('| ' + s.name + ' | ' + s.avgMs + ' | ' + s.maxMs + ' | ' + s.p95Ms + ' | ' + s.callbacks + ' | ' + s.handlers + ' | ' + s.ticks + ' |');
         }
      }
      lines.push('', 'Generated by `node test/report.js`. Performance numbers are Node mock time on this machine, not in-game TPS or CPU.');
      const text = lines.join('\n') + '\n';
      console.log(text);
      const dest = out ? path.resolve(ROOT, out.slice('--out='.length)) : path.join(ROOT, 'temp', 'qa-report.md');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, text);
      console.log('Report: ' + path.relative(ROOT, dest).split(path.sep).join('/'));
   }
   return verdict === 'PASS' ? 0 : 1;
}

process.exit(main());
