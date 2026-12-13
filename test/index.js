#!/usr/bin/env node
'use strict';

/**
 * @file Fast index of this project for tests: one door to every folder.
 *
 *   node test/index.js                      build temp/index.json, print a summary
 *   node test/index.js --search=cache       find files by name (fast, no content scan)
 *   node test/index.js --pack=Economy-Addon detail for one pack
 *   node test/index.js --mirror             only the test <-> behavior_packs mirror check
 *   node test/index.js --json               print the index as JSON (no save)
 *
 * Sources (read-only, no game needed):
 *   behavior_packs/<pack>/scripts    real code under test
 *   test/units/<pack>/scripts/**    tests, mirroring the same path in the pack
 *   node_modules/@minecraft/*       real API types/versions (mock values come from here)
 *   test/bedrockdev-data/           bedrock.dev docs + Mojang schemas cache
 *   test/bedrocknpm-data/           downloaded .d.ts cache (apicheck fallback)
 *   test/changelog-data/            Bedrock changelog cache
 *   test/flowchart-data/            import graphs (mermaid/markdown)
 *   test/scriptapi-data/            Script API docs cache
 *   test/structure-data/            folder trees per pack
 *
 * The *-data folders stay where they are: six tools hard-code those paths,
 * so this index points to them instead of moving them.
 * Output goes to temp/index.json (temp/ is git-ignored test output).
 *
 * Exit code: 0 ok, 1 = search/pack not found or mirror drift with --mirror, 2 = bad args.
 */

const fs = require('node:fs');
const path = require('node:path');

process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const UNITS_DIR = path.join(__dirname, 'units');
const OUT_FILE = path.join(ROOT, 'temp', 'index.json');
const DATA_DIRS = ['bedrockdev-data', 'bedrocknpm-data', 'changelog-data', 'flowchart-data', 'scriptapi-data', 'structure-data'];

const HELP = [
   'Usage: node test/index.js [options]',
   '',
   '  --search=TEXT   find files by name in behavior_packs/, test/units/, test/*-data/, temp/',
   '  --pack=NAME     detail for one pack (name may be part of it)',
   '  --mirror        only the mirror check: every test must map to a real pack file',
   '  --json          print the index as JSON, do not save',
   '  --help          this text',
   '',
   'Default: build temp/index.json and print a short summary.',
].join('\n');

/** @param {string} p @returns {string} path with forward slashes, relative to root */
function rel(p) {
   return path.relative(ROOT, p).split(path.sep).join('/');
}

/**
 * List files under dir (skips hidden folders and node_modules), sorted.
 * @param {string} dir
 * @param {string[]} [found]
 * @returns {string[]}
 */
function walk(dir, found = []) {
   let entries = [];
   try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
   } catch {
      return found;
   }
   for (const e of entries) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, found);
      else found.push(full);
   }
   return found.sort();
}

/** @param {string} dir @returns {{files:number, bytes:number}} */
function dirStat(dir) {
   let bytes = 0;
   const files = walk(dir);
   for (const f of files) {
      try {
         bytes += fs.statSync(f).size;
      } catch {
        /* gone between walk and stat: count the file, not the size */
      }
   }
   return { files: files.length, bytes };
}

/** @param {string} label @param {string[]} args @returns {string|null} */
function valueOf(args, label) {
   const hit = args.find((a) => a.startsWith('--' + label + '='));
   return hit === undefined ? null : hit.slice(label.length + 3);
}

/** Build the whole index object. */
function buildIndex() {
   const packs = [];
   let names = [];
   try {
      names = fs.readdirSync(PACKS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
   } catch {
      /* no behavior_packs/: packs stays empty, summary says so */
   }

   for (const name of names) {
      const scriptsDir = path.join(PACKS_DIR, name, 'scripts');
      const testScriptsDir = path.join(UNITS_DIR, name, 'scripts');
      const scriptFiles = fs.existsSync(scriptsDir) ? walk(scriptsDir).filter((f) => f.endsWith('.js')) : [];
      const testFiles = fs.existsSync(testScriptsDir) ? walk(testScriptsDir).filter((f) => /\.test\.(js|mjs)$/.test(f)) : [];

      // Mirror rule: a test in test/units/<pack>/scripts/... must import the
      // real code in behavior_packs/<pack>/scripts/... (never a copy of it).
      // Checked from the test's own import lines, so a test may cover a file
      // with a different name (simulation.test.js drives main.js, for example).
      const scriptRel = new Set(scriptFiles.map((f) => rel(f)));
      const mirrorBroken = [];
      const noRealImport = [];
      const covered = new Set();
      for (const t of testFiles) {
         let text = '';
         try {
            text = fs.readFileSync(t, 'utf8');
         } catch {
            /* unreadable test: the import check below reports it */
         }
         const sources = [...text.matchAll(/from\s+['"]([^'"]*behavior_packs\/[^'"]+)['"]|import\s+['"]([^'"]*behavior_packs\/[^'"]+)['"]/g)]
            .map((m) => m[1] || m[2]);
         const resolved = sources
            .map((s) => rel(path.resolve(path.dirname(t), s)))
            .filter((s) => s.endsWith('.js'));
         if (!resolved.length) noRealImport.push(rel(t));
         let sawReal = false;
         for (const source of resolved) {
            if (scriptRel.has(source)) {
               covered.add(source);
               sawReal = true;
            } else {
               mirrorBroken.push({ test: rel(t), expectedSource: source });
            }
         }
         if (resolved.length && !sawReal) {
            // Already listed in mirrorBroken with the missing path.
         }
      }

      packs.push({
         name,
         manifest: fs.existsSync(path.join(PACKS_DIR, name, 'manifest.json')) ? rel(path.join(PACKS_DIR, name, 'manifest.json')) : null,
         scripts: scriptFiles.length,
         tests: testFiles.length,
         testFiles: testFiles.map(rel),
         // No hand-written test: still load-checked by test/units/imports.test.js.
         withoutTest: scriptFiles.map(rel).filter((f) => !covered.has(f)),
         mirrorBroken,
         noRealImport,
      });
   }

   const modules = {};
   const mcDir = path.join(ROOT, 'node_modules', '@minecraft');
   if (fs.existsSync(mcDir)) {
      for (const e of fs.readdirSync(mcDir, { withFileTypes: true })) {
         if (!e.isDirectory()) continue;
         try {
            modules[e.name] = JSON.parse(fs.readFileSync(path.join(mcDir, e.name, 'package.json'), 'utf8')).version || '';
         } catch {
            modules[e.name] = '';
         }
      }
   }

   const data = {};
   for (const d of DATA_DIRS) {
      const dir = path.join(__dirname, d);
      data[d] = fs.existsSync(dir) ? { path: rel(dir), ...dirStat(dir) } : { path: rel(dir), files: 0, bytes: 0, missing: true };
   }

   const tools = walk(__dirname).filter((f) => f.endsWith('.js') && path.dirname(f) === __dirname).map(rel);

   return {
      generatedAt: new Date().toISOString(),
      rule: 'tests in test/units/<pack>/scripts/** import the real file in behavior_packs/<pack>/scripts/**; never copy pack code into a test',
      sources: { nodeModules: modules, dataDirs: data },
      tools,
      packs,
      totals: {
         packs: packs.length,
         scripts: packs.reduce((s, p) => s + p.scripts, 0),
         tests: packs.reduce((s, p) => s + p.tests, 0),
         mirrorBroken: packs.reduce((s, p) => s + p.mirrorBroken.length + p.noRealImport.length, 0),
      },
   };
}

/** @param {string} needle @returns {string[]} matching file paths, relative */
function search(needle) {
   const want = needle.toLowerCase();
   const roots = [PACKS_DIR, UNITS_DIR, path.join(ROOT, 'temp')];
   for (const d of DATA_DIRS) roots.push(path.join(__dirname, d));
   const hits = [];
   for (const r of roots) {
      for (const f of walk(r)) {
         if (rel(f).toLowerCase().includes(want)) hits.push(rel(f));
      }
   }
   return hits.sort();
}

/** @param {any} index */
function printSummary(index) {
   console.log('Index: temp/index.json  (' + index.generatedAt + ')');
   console.log('Packs: ' + index.totals.packs + '  Scripts: ' + index.totals.scripts + '  Tests: ' + index.totals.tests +
      '  Mirror broken: ' + index.totals.mirrorBroken);
   console.log('');
   for (const p of index.packs) {
      console.log('  ' + p.name + '  scripts=' + p.scripts + ' tests=' + p.tests +
         ' no-hand-test=' + p.withoutTest.length + (p.mirrorBroken.length ? ' BROKEN=' + p.mirrorBroken.length : ''));
   }
   console.log('');
   console.log('Data sources (offline, no game):');
   for (const s of Object.values(index.sources.dataDirs)) {
      console.log('  ' + s.path + '  ' + s.files + ' file(s), ' + (s.bytes / 1024).toFixed(0) + ' KB' + (s.missing ? '  MISSING' : ''));
   }
   console.log('  node_modules/@minecraft: ' + Object.entries(index.sources.nodeModules).map(([k, v]) => k + '@' + v).join(', '));
}

/** @param {any} index @param {string} wanted @returns {number} */
function printPack(index, wanted) {
   const p = index.packs.find((x) => x.name.toLowerCase() === wanted.toLowerCase()) ||
      index.packs.find((x) => x.name.toLowerCase().includes(wanted.toLowerCase()));
   if (!p) {
      console.error('Pack not found: ' + wanted);
      console.error('Packs: ' + index.packs.map((x) => x.name).join(', '));
      return 1;
   }
   console.log('Pack: ' + p.name);
   console.log('  manifest: ' + (p.manifest || '(none)'));
   console.log('  scripts: ' + p.scripts + '  tests: ' + p.tests);
   console.log('  test files:');
   for (const t of p.testFiles) console.log('    ' + t);
   if (p.mirrorBroken.length || p.noRealImport.length) {
      console.log('  mirror broken (test does not import a real pack file):');
      for (const b of p.mirrorBroken) console.log('    ' + b.test + '  ->  missing ' + b.expectedSource);
      for (const t of p.noRealImport) console.log('    ' + t + '  ->  imports no behavior_packs/ file');
   }
   console.log('  scripts without a hand-written test (' + p.withoutTest.length + ', load-checked by imports.test.js):');
   for (const f of p.withoutTest) console.log('    ' + f);
   return p.mirrorBroken.length || p.noRealImport.length ? 1 : 0;
}

function main() {
   const args = process.argv.slice(2);
   if (args.includes('--help')) {
      console.log(HELP);
      return 0;
   }
   const unknown = args.find((a) => a.startsWith('--') && !['--mirror', '--json', '--search', '--pack'].includes(a.split('=')[0]));
   if (unknown) {
      console.error('Unknown option: ' + unknown);
      console.error('Run `node test/index.js --help` to see the options.');
      return 2;
   }

   const needle = valueOf(args, 'search');
   if (needle !== null) {
      if (!needle) {
         console.error('--search needs text');
         return 2;
      }
      const hits = search(needle);
      for (const h of hits) console.log(h);
      console.log(hits.length + ' file(s) match "' + needle + '"');
      return hits.length ? 0 : 1;
   }

   const index = buildIndex();

   const packName = valueOf(args, 'pack');
   if (packName !== null) {
      if (!packName) {
         console.error('--pack needs a name');
         return 2;
      }
      return printPack(index, packName);
   }

   if (args.includes('--mirror')) {
      let broken = 0;
      for (const p of index.packs) {
         for (const b of p.mirrorBroken) {
            broken++;
            console.log('BROKEN  ' + b.test + '  ->  missing ' + b.expectedSource);
         }
         for (const t of p.noRealImport) {
            broken++;
            console.log('BROKEN  ' + t + '  ->  imports no file from behavior_packs/<pack>/scripts/');
         }
      }
      console.log(broken ? broken + ' mirror problem(s)' : 'Mirror ok: every test imports a real behavior_packs/ file.');
      return broken ? 1 : 0;
   }

   if (args.includes('--json')) {
      console.log(JSON.stringify(index, null, 2));
      return 0;
   }

   fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
   fs.writeFileSync(OUT_FILE, JSON.stringify(index, null, 2) + '\n');
   printSummary(index);
   return index.totals.mirrorBroken ? 1 : 0;
}

process.exit(main());
