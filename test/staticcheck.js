#!/usr/bin/env node
'use strict';

/**
 * @file Static checks that need no extra tool and no game.
 *
 *   node test/staticcheck.js            every scripts folder of every pack
 *   node test/staticcheck.js --json     machine readable result
 *
 * Checks:
 *   1. Syntax: every script parses (node --check on a temp copy).
 *   2. Duplicate component id: two scripts must not register the same
 *      custom component id.
 *
 * This is not a linter. It does not prove a name is defined or unused;
 * that needs a real parser (ESLint is not installed in this project).
 *
 * Exit code: 0 = no problem, 1 = problem found, 2 = setup problem.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const SKIP_NAMES = new Set(['node_modules', '.git']);

/** List every .js file under one scripts folder. */
function listScripts(dir) {
   const found = [];
   const queue = [dir];
   while (queue.length) {
      const current = queue.pop();
      let entries = [];
      try {
         entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
         continue;
      }
      for (const entry of entries) {
         if (SKIP_NAMES.has(entry.name) || entry.name.startsWith('.')) continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (entry.name.endsWith('.js')) found.push(full);
      }
   }
   return found.sort();
}

/** All scripts of every pack under behavior_packs/. */
function allScripts() {
   let packs = [];
   try {
      packs = fs.readdirSync(PACKS_DIR, { withFileTypes: true });
   } catch {
      return [];
   }
   const files = [];
   for (const entry of packs) {
      if (!entry.isDirectory()) continue;
      const scripts = path.join(PACKS_DIR, entry.name, 'scripts');
      if (fs.existsSync(scripts)) files.push(...listScripts(scripts));
   }
   return files.sort();
}

const REGISTER_RE = /registerComponent\s*\(\s*['"`]([^'"`]+)['"`]/g;

/** Map of component id -> first file that registers it, for `files`. */
function componentIdOwners(files) {
   const owners = new Map();
   const findings = [];
   for (const file of files) {
      let text = '';
      try {
         text = fs.readFileSync(file, 'utf8');
      } catch {
         continue;
      }
      const relative = path.relative(ROOT, file).split(path.sep).join('/');
      REGISTER_RE.lastIndex = 0;
      let match;
      while ((match = REGISTER_RE.exec(text)) !== null) {
         const id = match[1];
         const first = owners.get(id);
         if (first && first !== relative) {
            findings.push({
               file: relative,
               text: 'registerComponent("' + id + '")',
               reason: 'component id "' + id + '" is also registered in ' + first,
            });
         } else if (!first) {
            owners.set(id, relative);
         }
      }
   }
   return findings;
}

/** Syntax check each file with `node --check` on a temp copy. */
function syntaxFindings(files) {
   let tmpDir = '';
   try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'staticcheck-'));
   } catch {
      return [{ file: '', text: '', reason: 'cannot create a temp folder' }];
   }
   const findings = [];
   try {
      files.forEach((file, i) => {
         const copy = path.join(tmpDir, 'check-' + i + '.mjs');
         try {
            fs.copyFileSync(file, copy);
         } catch {
            findings.push({ file, text: '', reason: 'cannot read the file' });
            return;
         }
         const result = spawnSync(process.execPath, ['--check', copy], { encoding: 'utf8' });
         if (result.status !== 0) {
            const firstLine = String(result.stderr || result.stdout || 'syntax error')
               .split(/\r?\n/)
               .find((line) => line.trim());
            findings.push({
               file: path.relative(ROOT, file).split(path.sep).join('/'),
               text: firstLine || 'syntax error',
               reason: 'file does not parse',
            });
         }
      });
   } finally {
      try {
         fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {
         /* temp folder cleanup is best effort */
      }
   }
   return findings;
}

function main() {
   const json = process.argv.includes('--json');
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/staticcheck.js [--json]');
      return 0;
   }
   const files = allScripts();
   if (!files.length) {
      console.error('No behavior_packs/*/scripts folder with .js files found under ' + PACKS_DIR);
      return 2;
   }
   const findings = [...syntaxFindings(files), ...componentIdOwners(files)];
   if (json) {
      console.log(JSON.stringify({ files: files.length, findings }, null, 2));
   } else {
      for (const finding of findings) {
         console.log((finding.file || '?') + '  ' + finding.text + '  ->  ' + finding.reason);
      }
      console.log('Checked ' + files.length + ' file(s): syntax, duplicate component ids.');
      console.log(findings.length ? findings.length + ' problem(s).' : 'OK: no problem.');
   }
   return findings.length ? 1 : 0;
}

main();
