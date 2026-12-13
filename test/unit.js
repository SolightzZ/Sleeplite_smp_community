#!/usr/bin/env node
'use strict';

/**
 * @file Run the unit tests of this world with Node.js, without the game.
 *
 *   node test/unit.js              run every test/units/**\/*.test.js
 *   node test/unit.js chat         run the files whose path contains "chat"
 *   node test/unit.js --record     also save the result to temp/test-record.json
 *   node test/unit.js --list       show the test files, run nothing
 *   node test/unit.js --help       this text
 *
 * The runner adds `--import test/units/hooks.mjs`, which maps
 * `@minecraft/server`, `@minecraft/server-ui` and `@minecraft/server-admin`
 * to the stubs in `test/units/mock/`. A test file can therefore import a
 * script from `behavior_packs/` directly and drive it with `__test` helpers.
 * The stubs read real enum values from `node_modules/@minecraft/<module>/index.d.ts`
 * (see `test/units/mock/api-from-node-modules.js`); docs come from the
 * `test/bedrockdev-data/`, `test/changelog-data/`, `test/scriptapi-data/`
 * and `test/bedrocknpm-data/` caches, all offline and without the game.
 * `--record` writes one JSON note per run to `temp/test-record.json` plus a
 * readable `temp/test-record.md`, so the test code stays in the mirrored
 * `test/units/<pack>/scripts/` tree and only the run result goes to temp/.
 * `node test/index.js` is the fast door to all of the above: it lists the
 * packs, their tests, the data caches and the node_modules versions, and
 * checks that every test imports a real file from `behavior_packs/`.
 *
 * Exit code: 0 = all tests pass, 1 = a test failed or no file matches,
 * 2 = setup problem (no test folder, no test file at all).
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

// A closed pipe (for example `| head`) must end the run, not crash it.
process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const UNIT_DIR = path.join(__dirname, 'units');
const HOOKS = path.join(UNIT_DIR, 'hooks.mjs');
const TEST_RE = /\.test\.(?:js|mjs)$/;

const HELP = [
   'Usage: node test/unit.js [name] [options]',
   '',
   '  name        run only the test files whose path contains this text',
   '  --record    save the run to temp/test-record.json and temp/test-record.md',
   '  --list      list the test files and exit',
   '  --tap       one `ok`/`not ok` line per test file (used by --record)',
   '  --help      this text',
   '',
   'Test files: test/units/**/*.test.js (or .mjs).',
   'Mock modules: @minecraft/server, @minecraft/server-ui, @minecraft/server-admin',
   '  (stubs in test/units/mock/, wired by test/units/hooks.mjs).',
].join('\n');

/**
 * List every test file under `dir`, sorted, with forward slashes.
 * @param {string} dir
 * @returns {string[]}
 */
function listTests(dir) {
   /** @type {string[]} */
   const found = [];
   /** @type {string[]} */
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
         if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'mock') continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (TEST_RE.test(entry.name)) found.push(full);
      }
   }

   return found.sort();
}

/**
 * Entry point.
 * @returns {number} process exit code
 */
function main() {
   const argv = process.argv.slice(2);
   if (argv.includes('--help')) {
      console.log(HELP);
      return 0;
   }

   const unknown = argv.find((arg) => arg.startsWith('--') && !['--list', '--record', '--tap'].includes(arg));
   if (unknown) {
      console.error('Unknown option: ' + unknown);
      console.error('Run `node test/unit.js --help` to see the options.');
      return 2;
   }

   if (!fs.existsSync(UNIT_DIR)) {
      console.error('Not found: test/units');
      return 2;
   }

   const all = listTests(UNIT_DIR);
   if (!all.length) {
      console.error('No test file in test/units/ (a name like *.test.js is needed).');
      return 2;
   }

   const filter = argv.find((arg) => !arg.startsWith('--'));
   const picked = filter ? all.filter((file) => file.includes(filter)) : all;

   if (!picked.length) {
      console.error('No test file matches "' + filter + '".');
      console.error('Available: ' + all.map((file) => path.basename(file)).join(', '));
      return 1;
   }

   if (argv.includes('--list')) {
      for (const file of picked) console.log(path.relative(ROOT, file).split(path.sep).join('/'));
      return 0;
   }

   // Windows limits the length of a command line, so run the files in batches.
   const BATCH = 40;
   const record = argv.includes('--record');
   const tap = argv.includes('--tap');
   const startedAt = new Date();
   let status = 0;
   /** @type {{file: string, ok: boolean, output: string}[]} */
   const notes = [];
   for (let i = 0; i < picked.length; i += BATCH) {
      const batch = picked.slice(i, i + BATCH);
      // --record/--tap capture output so the note can hold it; the child
      // still prints to the terminal, so nothing is hidden from the user.
      const capture = record || tap;
      const result = spawnSync(process.execPath, ['--import', pathToFileURL(HOOKS).href, '--test', ...batch], {
         cwd: ROOT,
         stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
         encoding: capture ? 'utf8' : undefined,
         maxBuffer: 64 * 1024 * 1024,
      });

      if (result.error) {
         console.error('Cannot start Node: ' + result.error.message);
         return 2;
      }
      if (capture) {
         const out = String(result.stdout || '');
         const err = String(result.stderr || '');
         process.stdout.write(out);
         if (err) process.stderr.write(err);
         if (result.status === 0) {
            for (const file of batch) {
               const relFile = path.relative(ROOT, file).split(path.sep).join('/');
               notes.push({ file: relFile, ok: true, output: '' });
               if (tap) console.log('ok - ' + relFile);
            }
         } else {
            // A failed batch only says "some file failed". Re-run its files
            // one by one so the record names the exact failing file.
            console.error('Batch failed; re-running ' + batch.length + ' file(s) one by one to find the failing file(s).');
            for (const file of batch) {
               const relFile = path.relative(ROOT, file).split(path.sep).join('/');
               const one = spawnSync(process.execPath, ['--import', pathToFileURL(HOOKS).href, '--test', file], {
                  cwd: ROOT,
                  stdio: ['ignore', 'pipe', 'pipe'],
                  encoding: 'utf8',
                  maxBuffer: 64 * 1024 * 1024,
               });
               if (one.error) {
                  notes.push({ file: relFile, ok: false, output: 'Cannot start Node: ' + one.error.message });
                  if (tap) console.log('not ok - ' + relFile);
                  continue;
               }
               const oneOut = String(one.stdout || '');
               const oneErr = String(one.stderr || '');
               if (oneOut.trim()) process.stdout.write(oneOut);
               if (oneErr) process.stderr.write(oneErr);
               const ok = one.status === 0;
               notes.push({ file: relFile, ok, output: ok ? '' : (oneOut + oneErr).trim() });
               if (tap) console.log((ok ? 'ok' : 'not ok') + ' - ' + relFile);
            }
         }
      }
      if (result.status !== 0 && !status) status = result.status === null ? 1 : result.status;
   }

   if (record) {
      const finishedAt = new Date();
      const dataDir = (relDir) => {
         const full = path.join(ROOT, relDir);
         const dir = relDir.split(path.sep).join('/');
         let files = 0;
         try {
            const walk = (d) => {
               for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                  if (e.name.startsWith('.')) continue;
                  if (e.isDirectory()) walk(path.join(d, e.name));
                  else files++;
               }
            };
            walk(full);
         } catch {
            /* missing cache: files stays 0, the note still explains the run */
         }
         return { dir, files };
      };
      const recordObj = {
         startedAt: startedAt.toISOString(),
         finishedAt: finishedAt.toISOString(),
         pass: status === 0,
         command: 'node test/unit.js' + (filter ? ' ' + filter : '') + ' --record',
         filter: filter || null,
         files: picked.length,
         passedFiles: notes.filter((n) => n.ok).length,
         failedFiles: notes.filter((n) => !n.ok).map((n) => n.file),
         sources: ['node_modules/@minecraft', 'test/bedrockdev-data', 'test/bedrocknpm-data', 'test/changelog-data', 'test/scriptapi-data']
            .map(dataDir),
         note: 'Test code is NOT copied here: it lives in test/units/<pack>/scripts/ and imports the real file from behavior_packs/<pack>/scripts/. This note only records the run. A failed batch is re-run file by file, so results[].ok names the exact failing file and only failing files keep output. Index: node test/index.js',
         results: notes,
      };
      const tempDir = path.join(ROOT, 'temp');
      fs.mkdirSync(tempDir, { recursive: true });
      fs.writeFileSync(path.join(tempDir, 'test-record.json'), JSON.stringify(recordObj, null, 2) + '\n');
      const md = [
         '# Test record',
         '',
         '- Started: ' + recordObj.startedAt,
         '- Finished: ' + recordObj.finishedAt,
         '- Result: ' + (recordObj.pass ? 'PASS' : 'FAIL') + ' (' + recordObj.passedFiles + '/' + recordObj.files + ' files)',
         '- Command: `' + recordObj.command + '`',
         '- Sources: ' + recordObj.sources.map((s) => s.dir + ' (' + s.files + ' files)').join(', '),
         '',
         'Test code stays in `test/units/<pack>/scripts/` and imports the real code from `behavior_packs/<pack>/scripts/`. This file is only the run note.',
         '',
         '| Result | Test file |',
         '|---|---|',
         ...notes.map((n) => '| ' + (n.ok ? 'PASS' : 'FAIL') + ' | `' + n.file + '` |'),
         '',
      ].join('\n');
      fs.writeFileSync(path.join(tempDir, 'test-record.md'), md);
      console.log('\nRecord: temp/test-record.json, temp/test-record.md');
   }
   return status;
}

process.exit(main());
