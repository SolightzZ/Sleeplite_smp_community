#!/usr/bin/env node
'use strict';

/**
 * @file Print a folder tree of a project folder.
 *
 *   node test/structure.js                          project overview
 *   node test/structure.js resource_packs           one folder
 *   node test/structure.js test --files --size      files only, with size
 *   node test/structure.js behavior_packs --keep=scripts,manifest.json
 *                                                  only scripts/ and manifest.json
 *   node test/structure.js --packs --save      every behavior pack scripts/,
 *                                             written to test/structure-data/
 *
 * The tool is read-only and offline: it needs no AbortController, no streaming
 * download and no worker thread. The only async work is file system I/O, which
 * runs on libuv's thread pool, so `await` already keeps the main thread free.
 *
 * @typedef {Object} Entry      One folder item, ready to print.
 * @property {string} name      File or folder name.
 * @property {boolean} isDir    True for a folder.
 * @property {number} bytes     File size; 0 for a folder or an unreadable file.
 *
 * @typedef {Object} Totals     Counts for one report.
 * @property {number} files     Files counted.
 * @property {number} dirs      Folders counted.
 * @property {number} bytes     Bytes counted.
 *
 * @typedef {Object} Options    Parsed command line options.
 * @property {number} depth     How many levels to print.
 * @property {boolean} dirs     Show folders.
 * @property {boolean} files    Show files.
 * @property {boolean} size     Show file size.
 * @property {boolean} fullPath Show the path of each entry.
 * @property {string[]|null} keep Show only entries with one of these names.
 * @property {boolean} save   Write each report to test/structure-data/.
 * @property {boolean} packs  Read every behavior_packs/<pack>/scripts folder.
 * @property {string|null} target Folder to read; null means the project root.
 */

const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');

// A closed pipe (for example `| head`) must end the run, not crash it.
process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_DEPTH = 3;
const ROOT_DEPTH = 1;
const OVERVIEW_DEPTH = 3;
const STAT_CONCURRENCY = 16;
const OVERVIEW_FOLDERS = ['behavior_packs', 'resource_packs', 'test'];
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const DATA_DIR = path.join(__dirname, 'structure-data');
const DEEP = 999;
const SKIP_NAMES = new Set(['.agents', 'db', '.cloud-attachments', 'node_modules', '.git']);

/** Lines of the report being printed, kept so --save can write the same text. */
let reportLines = [];

/**
 * Print one line and keep it for --save.
 * @param {string} text
 * @returns {void}
 */
function out(text) {
   console.log(text);
   reportLines.push(text);
}

/**
 * Write one report to test/structure-data/<pack>/<folder>.txt.
 * The last part of the title becomes the file name and the part before it
 * becomes the folder, so `Economy-Addon/scripts` gives
 * `test/structure-data/Economy-Addon/scripts.txt`.
 * @param {string} title
 * @param {string[]} lines
 * @returns {void}
 */
function saveReport(title, lines) {
   const parts = title.split('/');
   const name = parts.pop() || 'root';
   const folder = parts.length ? parts[parts.length - 1] : 'root';
   const dir = path.join(DATA_DIR, folder);
   fs.mkdirSync(dir, { recursive: true });
   const file = path.join(dir, name + '.txt');
   fs.writeFileSync(file, lines.join('\n').trimStart() + '\n');
   console.error('Wrote ' + toPosix(path.relative(ROOT, file)));
}

const HELP = [
   'Usage: node test/structure.js [path] [options]',
   '',
   '  path          folder to read (default: project root)',
   '  --depth=N     how deep to go (default 3, project root 1)',
   '  --size        show file size',
   '  --dirs        folders only',
   '  --files       files only',
   '  --all         folders and files (default)',
   '  --path        show the folder path of each entry',
   '  --keep=A,B    show only entries with these names',
   '                (for example --keep=scripts,manifest.json;',
   '                the walk still enters every folder to find them)',
   '  --packs       read every behavior_packs/<pack>/scripts folder',
   '                (deep by default, ignores path)',
   '  --save        write each report to test/structure-data/<pack>/<folder>.txt',
   '  --help        this text',
].join('\n');

/* ---------- helpers ---------- */

/**
 * Turn a byte count into a short human string.
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
   if (bytes < 1024) return bytes + ' B';
   if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB';
   if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + ' MB';
   return (bytes / 1024 ** 3).toFixed(1) + ' GB';
}

/**
 * Replace Windows separators with "/" so output is the same everywhere.
 * @param {string} value
 * @returns {string}
 */
function toPosix(value) {
   return value.split(path.sep).join('/');
}

/**
 * Run `task` over `items`, at most `limit` at a time.
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<R>} task
 * @returns {Promise<R[]>}
 */
async function mapLimit(items, limit, task) {
   const results = new Array(items.length);
   let next = 0;
   const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
         const index = next++;
         results[index] = await task(items[index]);
      }
   });
   await Promise.all(workers);
   return results;
}

/* ---------- arguments ---------- */

/**
 * Parse `--depth=N` and reject values that are not a positive whole number.
 * @param {string|null} raw
 * @returns {number|null} depth, or null when the value is invalid
 */
function parseDepth(raw) {
   if (raw === null) return DEFAULT_DEPTH;
   const value = Number(raw);
   if (!Number.isInteger(value) || value < 1) return null;
   return value;
}

/**
 * Read the command line. Options with no value are boolean switches.
 * @param {string[]} argv
 * @returns {{help: boolean, options: Options, errors: string[]}}
 */
function parseArgs(argv) {
   const switches = new Set(argv.filter((arg) => arg.startsWith('--') && !arg.includes('=')));
   const depthArg = argv.find((arg) => arg.startsWith('--depth='));
   const rawDepth = depthArg ? depthArg.slice('--depth='.length) : null;
   const depth = parseDepth(rawDepth);
   const keepArg = argv.find((arg) => arg.startsWith('--keep='));
   const rawKeep = keepArg ? keepArg.slice('--keep='.length) : null;
   const keep = rawKeep === null ? null : rawKeep.split(',').map((name) => name.trim()).filter(Boolean);

   /** @type {string[]} */
   const errors = [];
   if (depth === null) errors.push('Invalid --depth: use a whole number of 1 or more, got "' + rawDepth + '"');
   if (keep && !keep.length) errors.push('Invalid --keep: give at least one name, for example --keep=scripts,manifest.json');

   const showFiles = switches.has('--files') || !switches.has('--dirs');
   const showDirs = switches.has('--dirs') || !switches.has('--files');
   const packs = switches.has('--packs');

   /** @type {Options} */
   const options = {
      // --packs lists script trees, so it reads every level unless --depth is given.
      depth: rawDepth === null ? (packs ? DEEP : DEFAULT_DEPTH) : (depth ?? DEFAULT_DEPTH),
      dirs: showDirs,
      files: showFiles,
      size: switches.has('--size'),
      // A kept list hides its parent folders, so show the full path instead.
      fullPath: switches.has('--path') || !!keep,
      keep,
      save: switches.has('--save'),
      packs,
      target: argv.find((arg) => !arg.startsWith('--')) ?? null,
   };

   return { help: switches.has('--help'), options, errors };
}

/**
 * Find the folder to read: current working folder first, then project root.
 * @param {string|null} target
 * @returns {string|null}
 */
function resolveTarget(target) {
   if (!target) return null;
   for (const base of [process.cwd(), ROOT]) {
      const candidate = path.resolve(base, target);
      if (fs.existsSync(candidate)) return candidate;
   }
   return null;
}

/* ---------- file system ---------- */

/**
 * Read one folder and sort folders first. Folders stay in the list even when
 * they are hidden, because the walk must still enter them to find files.
 * @param {string} dir
 * @returns {Promise<Entry[]>}
 */
async function readEntries(dir) {
   /** @type {Entry[]} */
   const entries = [];
   try {
      for await (const dirent of await fsp.opendir(dir)) {
         if (SKIP_NAMES.has(dirent.name) || dirent.name.startsWith('.')) continue;
         entries.push({ name: dirent.name, isDir: dirent.isDirectory(), bytes: 0 });
      }
   } catch (error) {
      console.log('   (cannot read: ' + error.code + ')');
      return [];
   }

   entries.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));

   const files = entries.filter((entry) => !entry.isDir);
   await mapLimit(files, STAT_CONCURRENCY, async (entry) => {
      try {
         entry.bytes = (await fsp.stat(path.join(dir, entry.name))).size;
      } catch {
         entry.bytes = 0; // Gone or unreadable: show it, count nothing.
      }
   });

   return entries;
}

/* ---------- output ---------- */

/**
 * Build one printed line for an entry.
 * @param {Entry} entry
 * @param {string} fullPath
 * @param {Options} options
 * @returns {string}
 */
function describe(entry, fullPath, options) {
   let text = entry.name + (entry.isDir ? '/' : '');
   if (options.size && !entry.isDir) text += '  (' + formatBytes(entry.bytes) + ')';
   if (options.fullPath) {
      const relative = toPosix(path.relative(ROOT, fullPath)) || '.';
      text += '  ->  ' + relative;
   }
   return text;
}

/**
 * Gather one folder level, then print it and recurse.
 * @param {string} dir
 * @param {string} prefix
 * @param {number} levelsLeft
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function walk(dir, prefix, levelsLeft, options, totals) {
   const entries = await readEntries(dir);

   for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];
      const isLast = index === entries.length - 1;
      const fullPath = path.join(dir, entry.name);
      const branch = isLast ? '└── ' : '├── ';

      // --keep only hides names; the walk still enters every folder to find them.
      const shown = !options.keep || options.keep.includes(entry.name);
      // Hidden parent folders break the tree, so a kept list prints flat.
      const mark = options.keep ? '   ' : prefix + branch;

      if (entry.isDir) {
         if (shown) {
            totals.dirs++;
            out(mark + describe(entry, fullPath, options));
         }
         if (levelsLeft > 1) await walk(fullPath, prefix + (isLast ? '    ' : '│   '), levelsLeft - 1, options, totals);
      } else if (options.files && shown) {
         totals.files++;
         totals.bytes += entry.bytes;
         out(mark + describe(entry, fullPath, options));
      }
   }
}

/**
 * Folders-only mode still needs a tree, files-only mode reads better flat.
 * @param {string} dir
 * @param {string} base    Folder that paths are relative to.
 * @param {number} levelsLeft
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function walkFiles(dir, base, levelsLeft, options, totals) {
   const entries = await readEntries(dir);

   for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDir) {
         if (levelsLeft > 1) await walkFiles(fullPath, base, levelsLeft - 1, options, totals);
         continue;
      }
      if (options.keep && !options.keep.includes(entry.name)) continue;
      totals.files++;
      totals.bytes += entry.bytes;
      const relative = toPosix(path.relative(base, fullPath));
      out('   ' + relative + (options.size ? '  (' + formatBytes(entry.bytes) + ')' : ''));
   }
}

/**
 * Print one folder report and add its counts to the running totals.
 * @param {string} dir
 * @param {string} title
 * @param {number} depth
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function report(dir, title, depth, options, totals) {
   reportLines = [];
   out('\n== ' + title + '/');
   const before = { ...totals };
   if (options.dirs) await walk(dir, '   ', depth, options, totals);
   else await walkFiles(dir, dir, depth, options, totals);

   const files = totals.files - before.files;
   const dirs = totals.dirs - before.dirs;
   const bytes = totals.bytes - before.bytes;
   if (!files && !dirs) {
      out('   (empty)');
   } else {
      out('   -- ' + files + ' file(s), ' + dirs + ' folder(s)' + (options.size ? ', ' + formatBytes(bytes) : ''));
   }

   if (options.save) saveReport(title, reportLines);
}

/* ---------- main ---------- */

/**
 * Entry point.
 * @returns {Promise<number>} process exit code
 */
async function main() {
   const { help, options, errors } = parseArgs(process.argv.slice(2));

   if (help) {
      console.log(HELP);
      return 0;
   }
   if (errors.length) {
      for (const message of errors) console.error(message);
      return 2;
   }

   if (options.packs) {
      /** @type {Totals} */
      const packTotals = { files: 0, dirs: 0, bytes: 0 };
      let entries = [];
      try {
         entries = fs.readdirSync(PACKS_DIR, { withFileTypes: true });
      } catch {
         console.error('Not found: ' + toPosix(path.relative(ROOT, PACKS_DIR)));
         return 1;
      }

      const names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      for (const name of names) {
         const scriptsDir = path.join(PACKS_DIR, name, 'scripts');
         if (!fs.existsSync(scriptsDir)) continue;
         await report(scriptsDir, name + '/scripts', options.depth, options, packTotals);
      }

      console.log(
         '\nTotal: ' + packTotals.files + ' file(s), ' + packTotals.dirs + ' folder(s), ' + formatBytes(packTotals.bytes),
      );
      return 0;
   }

   const picked = resolveTarget(options.target);
   if (options.target && !picked) {
      console.error('Not found: ' + options.target);
      return 1;
   }
   if (picked && !fs.statSync(picked).isDirectory()) {
      console.error('Not a folder: ' + options.target);
      return 1;
   }

   /** @type {Totals} */
   const totals = { files: 0, dirs: 0, bytes: 0 };
   const depth = options.depth;

   if (picked) {
      const title = toPosix(path.relative(ROOT, picked)) || '.';
      await report(picked, title, depth, options, totals);
   } else if (!options.target && process.argv.length <= 2) {
      await report(ROOT, 'root', ROOT_DEPTH, options, totals);
      for (const name of OVERVIEW_FOLDERS) {
         const dir = path.join(ROOT, name);
         if (fs.existsSync(dir)) await report(dir, name, OVERVIEW_DEPTH, options, totals);
      }
   } else {
      await report(ROOT, 'root', depth, options, totals);
   }

   console.log(
      '\nTotal: ' + totals.files + ' file(s), ' + totals.dirs + ' folder(s), ' + formatBytes(totals.bytes),
   );
   return 0;
}

main().then(
   (code) => process.exit(code),
   (error) => {
      console.error('Error: ' + (error && error.message ? error.message : error));
      process.exit(1);
   },
);
