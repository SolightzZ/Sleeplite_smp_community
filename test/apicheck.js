#!/usr/bin/env node
'use strict';

/**
 * @file Check API names used in the add-on against the npm type definitions.
 *
 * Version source: https://solightzz.github.io/bedrocknpm/ (npm registry).
 * The Stable Beta build is used. If it does not exist, Stable is used.
 *
 *   node test/apicheck.js              per-pack check of every folder (default)
 *   node test/apicheck.js --latest     check every pack against the newest types
 *   node test/apicheck.js --stable     Stable only
 *   node test/apicheck.js --refresh    download the .d.ts again
 *   node test/apicheck.js --path=DIR   one folder to check
 *   node test/apicheck.js --json       machine readable result
 *   node test/apicheck.js --help       this text
 *
 * The default mode (and --per-pack) reads the @minecraft/server version
 * each pack declares in its manifest.json dependencies and loads that
 * exact type file. The exact
 * version is read first from test/bedrocknpm-data/server-<version>.d.ts;
 * if it is missing, it is downloaded from the npm registry once and kept
 * there. A version that cannot be loaded is reported as "not checked";
 * it never falls back to the newest types silently.
 *
 * Offline policy: the type files for the declared old versions are
 * committed in `test/bedrocknpm-data/` (only the beta builds that come
 * from `node_modules` stay git-ignored). A fresh clone therefore carries
 * every file needed and `npm run check` passes with no network and no
 * download step. A pack is reported as "not checked" and exits 1 only
 * when a declared version has no committed file and cannot be downloaded;
 * it is never checked against the newest types silently, because that
 * would hide exactly the version mismatch this check exists to catch.
 * To add a new declared version: run once with network so the file lands
 * in `test/bedrocknpm-data/`, then commit it.
 *
 * The installed `node_modules/@minecraft/server/index.d.ts` is read first, so
 * the check normally needs no network. Without it, the Stable Beta (or Stable)
 * package is downloaded and kept in `test/bedrocknpm-data/`.
 *
 * Four kinds of name are checked:
 *   1. `gameRules.NAME`  — must be a property of class GameRules.
 *   2. `EnumName.MEMBER` — must be a member of that enum.
 *   3. `world.NAME` / `system.NAME` — must be a member of class World / System.
 *   4. `@minecraft/server-ui` names — every imported name must be exported
 *      by the pack's declared server-ui types, enum members must exist,
 *      and calls on a form variable this file builds (`new ActionFormData()`,
 *      `new ModalFormData()`, `new MessageFormData()`) must be methods of
 *      that class. Only files that import server-ui are checked this way.
 *
 * Exit code: 0 = no problem, 1 = unknown name found or a pack was not
 * checked, 2 = setup problem.
 *
 * @typedef {Object} Finding  One unknown name.
 * @property {string} file    Path of the script.
 * @property {number} line    1-based line number.
 * @property {string} text    The matched code.
 * @property {string} reason  Why it is reported.
 * @property {string} [module] Module of the check, for example "server" or "server-ui".
 *
 * @typedef {Object} Options  Parsed command line options.
 * @property {boolean} stable   Force the Stable build.
 * @property {boolean} perPack  Check each pack against its declared version (default).
 * @property {boolean} latest   Check every pack against the newest types.
 * @property {boolean} refresh  Download the type file again.
 * @property {boolean} json     Print JSON.
 * @property {string[]} dirs    Folders that hold the scripts.
 *
 * @typedef {Object} Api      Names ready for the check.
 * @property {string} version Chosen package version.
 * @property {string} channel "Stable Beta" or "Stable".
 * @property {Map<string, Set<string>>} classes Class member names.
 * @property {Map<string, Set<string>>} enums   Enum member names.
 */

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const CACHE_DIR = path.join(__dirname, 'bedrocknpm-data');
const LOCAL_DIR = path.join(ROOT, 'node_modules', '@minecraft', 'server');
const UI_LOCAL_DIR = path.join(ROOT, 'node_modules', '@minecraft', 'server-ui');
const REGISTRY = 'https://registry.npmjs.org/@minecraft/server';
const PACKAGE_TGZ = 'https://registry.npmjs.org/@minecraft/server/-/server-';
const UI_REGISTRY = 'https://registry.npmjs.org/@minecraft/server-ui';
const UI_PACKAGE_TGZ = 'https://registry.npmjs.org/@minecraft/server-ui/-/server-ui-';
const FETCH_TIMEOUT_MS = 20000;
const SKIP_NAMES = new Set(['node_modules', '.git']);

const STABLE_RE = /^\d+\.\d+\.\d+$/;
const STABLE_BETA_RE = /^\d+\.\d+\.\d+.*stable$/;

const HELP = [
   'Usage: node test/apicheck.js [options]',
   '',
   '  --per-pack    check each pack against the @minecraft/server version',
   '                declared in its manifest.json (this is the default)',
   '  --latest      check every pack against the newest type file instead',
   '  --stable      force the Stable build (default: Stable Beta, else Stable)',
   '  --refresh     ignore node_modules and download the type file again',
   '                Note: the type files for the declared old versions',
   '                are committed in test/bedrocknpm-data/, so a fresh',
   '                clone passes offline with no download. NOT CHECKED',
   '                (exit 1) means a declared version has no committed',
   '                file and cannot be downloaded; run once with network',
   '                and commit the new file.',
   '  --path=DIR    one folder to check (default: every behavior_packs/*/scripts)',
   '  --json        print JSON',
   '  --help        this text',
].join('\n');

const GAME_RULE_RE = /gameRules\s*\.\s*([A-Za-z_$][\w$]*)/g;
const ENUM_RE = /\b([A-Z][A-Za-z0-9_]*)\s*\.\s*([A-Za-z_$][\w$]*)\b/g;
const WORLD_RE = /\bworld\s*\.\s*([A-Za-z_$][\w$]*)/g;
// `system.js` also appears as a file name in comments/imports; skip a match
// when the token after `system.` is a file extension of a path (e.g. `.js`).
const SYSTEM_RE = /\bsystem\s*\.\s*([A-Za-z_$][\w$]*)/g;
const UI_IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*['"]@minecraft\/server-ui['"]/g;
// Direct construction in the same file marks the variable as that form:
// `const form = new ActionFormData()` or `form = new ModalFormData()...`.
const UI_NEW_RE = /\b([A-Za-z_$][\w$]*)\s*=\s*new\s+(ActionFormData|ModalFormData|MessageFormData)\s*\(/g;
// A chain built on a literal also counts: `new ActionFormData().title(...).button(...)`.
const UI_CHAIN_RE = /new\s+(ActionFormData|ModalFormData|MessageFormData)\s*\([^)]*\)((?:\s*\.\s*[A-Za-z_$][\w$]*\s*\([^)]*\))+)/g;
const UI_CHAIN_CALL_RE = /\.\s*([A-Za-z_$][\w$]*)\s*\(/g;
const FILE_EXT_RE = /^(?:js|mjs|cjs|ts|json|md|png|jpg|jpeg|gif|svg|txt|html|css)$/i;

/* ---------- arguments ---------- */

/**
 * Read the command line.
 * @param {string[]} argv
 * @returns {{help: boolean, options: Options, errors: string[]}}
 */
function parseArgs(argv) {
   const pathArg = argv.find((arg) => arg.startsWith('--path='));
   const rawPath = pathArg ? pathArg.slice('--path='.length) : '';
   /** @type {string[]} */
   const errors = [];
   if (pathArg && !rawPath) errors.push('--path needs a folder');

   return {
      help: argv.includes('--help'),
      errors,
      options: {
         stable: argv.includes('--stable'),
         perPack: !argv.includes('--latest'),
         latest: argv.includes('--latest'),
         refresh: argv.includes('--refresh'),
         json: argv.includes('--json'),
         dirs: rawPath ? [path.resolve(ROOT, rawPath)] : defaultDirs(),
      },
   };
}

/**
 * Every `behavior_packs/<pack>/scripts` folder of this world.
 * @returns {string[]}
 */
function defaultDirs() {
   let entries = [];
   try {
      entries = fs.readdirSync(PACKS_DIR, { withFileTypes: true });
   } catch {
      return [];
   }

   /** @type {string[]} */
   const found = [];
   for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(PACKS_DIR, entry.name, 'scripts');
      if (fs.existsSync(dir)) found.push(dir);
   }
   return found.sort();
}

/**
 * The @minecraft/server version a pack declares in manifest.json.
 * The manifest may hold several @minecraft/server entries; every normal
 * form found is returned in order.
 * @param {string} packDir
 * @returns {string[]}
 */
function declaredVersions(packDir) {
   return declaredModuleVersions(packDir, '@minecraft/server');
}

/**
 * The versions one module has in manifest.json dependencies.
 * @param {string} packDir
 * @param {string} moduleName
 * @returns {string[]}
 */
function declaredModuleVersions(packDir, moduleName) {
   let manifest = null;
   try {
      manifest = JSON.parse(fs.readFileSync(path.join(packDir, 'manifest.json'), 'utf8'));
   } catch {
      return [];
   }
   /** @type {string[]} */
   const found = [];
   for (const dep of manifest.dependencies || []) {
      if (!dep || dep.module_name !== moduleName) continue;
      if (typeof dep.version === 'string' && dep.version) found.push(dep.version);
   }
   return found;
}

/**
 * Load the server-ui type text for one exact version: the cache first,
 * else the registry. A beta declaration such as 2.5.0-beta matches the
 * 2.5.0-beta.*-stable build. Returns null when it cannot be loaded.
 * @param {string} version
 * @param {boolean} refresh
 * @returns {Promise<string|null>}
 */
async function loadExactUiTypes(version, refresh) {
   const exact = path.join(CACHE_DIR, 'server-ui-' + version + '.d.ts');
   if (version.endsWith('-beta')) {
      const localFile = path.join(UI_LOCAL_DIR, 'index.d.ts');
      if (!refresh && fs.existsSync(localFile)) {
         let localVersion = '';
         try { localVersion = JSON.parse(fs.readFileSync(path.join(UI_LOCAL_DIR, 'package.json'), 'utf8')).version || ''; } catch { localVersion = ''; }
         if (localVersion.startsWith(version + '.')) return fs.readFileSync(localFile, 'utf8');
      }
      const prefix = 'server-ui-' + version + '.';
      let files = [];
      try { files = fs.readdirSync(CACHE_DIR).filter((f) => f.startsWith(prefix) && f.endsWith('.d.ts')); } catch { files = []; }
      if (files.length && !refresh) return fs.readFileSync(path.join(CACHE_DIR, files.sort().pop()), 'utf8');
      try {
         const response = await fetchJson(UI_REGISTRY);
         const versions = Object.keys(response.versions || {}).filter((v) => STABLE_BETA_RE.test(v) && v.startsWith(version + '.'));
         if (versions.length) return loadUiTypes(versions[versions.length - 1], refresh);
      } catch { /* reported by the caller as not checked */ }
      return null;
   }
   if (!refresh && fs.existsSync(exact)) return fs.readFileSync(exact, 'utf8');
   try {
      return await loadUiTypes(version, refresh);
   } catch {
      return null;
   }
}

/**
 * Return the cached server-ui type file, or download it.
 * @param {string} version
 * @param {boolean} refresh
 * @returns {Promise<string>} The text of index.d.ts.
 */
async function loadUiTypes(version, refresh) {
   const file = path.join(CACHE_DIR, 'server-ui-' + version + '.d.ts');
   if (!refresh && fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
   const gz = await fetchBuffer(UI_PACKAGE_TGZ + version + '.tgz');
   const text = readTarEntry(gz, 'package/index.d.ts');
   fs.mkdirSync(CACHE_DIR, { recursive: true });
   fs.writeFileSync(file, text);
   return text;
}

/**
 * Load the type text for one exact version: the cache first, else the
 * registry. Returns null when the version cannot be loaded.
 * @param {string} version
 * @param {boolean} refresh
 * @returns {Promise<string|null>}
 */
async function loadExactTypes(version, refresh) {
   const exact = path.join(CACHE_DIR, 'server-' + version + '.d.ts');
   // A beta declaration such as 2.13.0-beta means the 2.13.0-beta.*-stable
   // build; the cache and the registry use the full build name.
   if (version.endsWith('-beta')) {
      // The installed build matches the declaration; use it first so a
      // fresh clone needs no downloaded beta file after `npm install`.
      const localFile = path.join(LOCAL_DIR, 'index.d.ts');
      if (!refresh && fs.existsSync(localFile)) {
         let localVersion = '';
         try { localVersion = JSON.parse(fs.readFileSync(path.join(LOCAL_DIR, 'package.json'), 'utf8')).version || ''; } catch { localVersion = ''; }
         if (localVersion.startsWith(version + '.')) return fs.readFileSync(localFile, 'utf8');
      }
      const prefix = 'server-' + version + '.';
      let files = [];
      try { files = fs.readdirSync(CACHE_DIR).filter((f) => f.startsWith(prefix) && f.endsWith('.d.ts')); } catch { files = []; }
      if (files.length && !refresh) return fs.readFileSync(path.join(CACHE_DIR, files.sort().pop()), 'utf8');
      try {
         const picked = await resolveVersion(false);
         if (picked.version.startsWith(version + '.')) return loadTypes(picked.version, refresh);
      } catch { /* reported by the caller as not checked */ }
      return null;
   }
   if (!refresh && fs.existsSync(exact)) return fs.readFileSync(exact, 'utf8');
   try {
      return await loadTypes(version, refresh);
   } catch {
      return null;
   }
}

/* ---------- version lookup ---------- */

/**
 * Pick the highest version that matches one rule.
 * @param {string[]} versions
 * @param {RegExp} rule
 * @returns {string|null}
 */
function highest(versions, rule) {
   const picked = versions.filter((version) => rule.test(version));
   return picked.length ? picked[picked.length - 1] : null;
}

/**
 * Ask the registry for the newest Stable Beta, else the newest Stable.
 * @param {boolean} forceStable
 * @returns {Promise<{version: string, channel: string}>}
 */
async function resolveVersion(forceStable) {
   const response = await fetchJson(REGISTRY);
   const versions = Object.keys(response.versions || {});
   if (!versions.length) throw new Error('registry returned no versions');

   if (!forceStable) {
      const beta = highest(versions, STABLE_BETA_RE);
      if (beta) return { version: beta, channel: 'Stable Beta' };
   }
   const stable = highest(versions, STABLE_RE);
   if (stable) return { version: stable, channel: 'Stable' };
   throw new Error('no Stable or Stable Beta version found');
}

/**
 * GET a URL as JSON, with a timeout.
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchJson(url) {
   return JSON.parse((await fetchBuffer(url)).toString('utf8'));
}

/**
 * GET a URL as bytes, with a timeout.
 * @param {string} url
 * @returns {Promise<Buffer>}
 */
async function fetchBuffer(url) {
   const controller = new AbortController();
   const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
   try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
      return Buffer.from(await response.arrayBuffer());
   } finally {
      clearTimeout(timer);
   }
}

/* ---------- type file ---------- */

/**
 * Read one file from a gzip tar archive.
 * @param {Buffer} gz  The .tgz bytes.
 * @param {string} wanted Entry name, for example "package/index.d.ts".
 * @returns {string}
 */
function readTarEntry(gz, wanted) {
   const tar = zlib.gunzipSync(gz);
   let offset = 0;
   while (offset + 512 <= tar.length) {
      const name = tar.toString('utf8', offset, offset + 100).replace(/\0.*$/, '');
      if (!name) break;
      const sizeText = tar.toString('utf8', offset + 124, offset + 136).replace(/[^0-7]/g, '');
      const size = sizeText ? parseInt(sizeText, 8) : 0;
      const start = offset + 512;
      if (name === wanted) return tar.toString('utf8', start, start + size);
      offset = start + Math.ceil(size / 512) * 512;
   }
   throw new Error('no ' + wanted + ' in the archive');
}

/**
 * Return the cached type file, or download it.
 * @param {string} version
 * @param {boolean} refresh
 * @returns {Promise<string>} The text of index.d.ts.
 */
async function loadTypes(version, refresh) {
   const file = path.join(CACHE_DIR, 'server-' + version + '.d.ts');
   if (!refresh && fs.existsSync(file)) return fs.readFileSync(file, 'utf8');

   const gz = await fetchBuffer(PACKAGE_TGZ + version + '.tgz');
   const text = readTarEntry(gz, 'package/index.d.ts');
   fs.mkdirSync(CACHE_DIR, { recursive: true });
   fs.writeFileSync(file, text);
   return text;
}

/**
 * The type file installed by `npm install`.
 * @returns {{version: string, text: string}|null}
 */
function localTypes() {
   const file = path.join(LOCAL_DIR, 'index.d.ts');
   if (!fs.existsSync(file)) return null;

   let version = '';
   try {
      version = JSON.parse(fs.readFileSync(path.join(LOCAL_DIR, 'package.json'), 'utf8')).version || '';
   } catch {
      version = '';
   }
   return { version: version || 'installed', text: fs.readFileSync(file, 'utf8') };
}

/**
 * Find the newest cached type file. Used when the network is down.
 * @returns {string|null}
 */
function cachedTypes() {
   let files = [];
   try {
      files = fs.readdirSync(CACHE_DIR);
   } catch {
      return null;
   }
   const picked = files.filter((file) => file.startsWith('server-') && file.endsWith('.d.ts')).sort().pop();
   if (!picked) return null;
   return path.join(CACHE_DIR, picked);
}

/* ---------- parsing ---------- */

/**
 * Lines of one `export class Name {` or `export enum Name {` block.
 * @param {string[]} lines
 * @param {string} kind  "class" or "enum"
 * @returns {Map<string, string[]>}
 */
function blocksOf(lines, kind) {
   /** @type {Map<string, string[]>} */
   const blocks = new Map();
   const start = new RegExp('^export ' + kind + ' ([A-Za-z_$][\\w$]*)[^\\{]*\\{');
   for (let index = 0; index < lines.length; index++) {
      const match = lines[index].match(start);
      if (!match) continue;

      const body = [];
      for (let inner = index + 1; inner < lines.length; inner++) {
         if (lines[inner] === '}') break;
         body.push(lines[inner]);
      }
      blocks.set(match[1], body);
   }
   return blocks;
}

/**
 * Property and method names inside a class body.
 * @param {string[]} body
 * @returns {Set<string>}
 */
function classMembers(body) {
   /** @type {Set<string>} */
   const names = new Set();
   for (const raw of body) {
      const line = raw.trim();
      if (!line || line.startsWith('*') || line.startsWith('/') || line.startsWith('//')) continue;
      if (line.startsWith('private') || line.startsWith('protected') || line.startsWith('constructor')) continue;

      const match = line.match(/^(?:static\s+)?(?:readonly\s+)?(?:get\s+|set\s+)?([A-Za-z_$][\w$]*)\s*[?(:<]/);
      if (match) names.add(match[1]);
   }
   return names;
}

/**
 * Member names inside an enum body.
 * @param {string[]} body
 * @returns {Set<string>}
 */
function enumMembers(body) {
   /** @type {Set<string>} */
   const names = new Set();
   for (const raw of body) {
      // Some members are quoted, for example `'void' = 'void'`.
      const match = raw.trim().match(/^(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))\s*=/);
      if (match) names.add(match[1] || match[2] || match[3]);
   }
   return names;
}

/**
 * Parse the type file text into class members, enum members and the set
 * of exported names (classes, enums, interfaces, consts and functions).
 * @param {string} text
 * @returns {{classes: Map<string, Set<string>>, enums: Map<string, Set<string>>, exports: Set<string>}}
 */
function parseTypes(text) {
   const lines = text.split(/\r?\n/);
   /** @type {Map<string, Set<string>>} */
   const classes = new Map();
   /** @type {Map<string, Set<string>>} */
   const enums = new Map();
   /** @type {Set<string>} */
   const exportsSet = new Set();

   for (const match of text.matchAll(/^export\s+(?:class|enum|interface|const|function|type|abstract\s+class)\s+([A-Za-z_$][\w$]*)/gm)) exportsSet.add(match[1]);
   for (const match of text.matchAll(/^export\s*\{([^}]*)\}/gm)) {
      for (const part of match[1].split(',')) {
         const name = part.trim().split(/\s+as\s+/).pop()?.trim();
         if (name) exportsSet.add(name);
      }
   }

   for (const [name, body] of blocksOf(lines, 'class')) classes.set(name, classMembers(body));
   for (const [name, body] of blocksOf(lines, 'enum')) enums.set(name, enumMembers(body));

   return { classes, enums, exports: exportsSet };
}

/* ---------- scripts ---------- */

/**
 * List every .js file under one folder.
 * @param {string} dir
 * @returns {string[]}
 */
function listScripts(dir) {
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
         if (SKIP_NAMES.has(entry.name) || entry.name.startsWith('.')) continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (entry.name.endsWith('.js')) found.push(full);
      }
   }
   return found.sort();
}

/**
 * Check one file for @minecraft/server-ui use: imported names must be
 * exported by that module, and calls on a form variable this file builds
 * must be methods of its class. Files that never import server-ui skip
 * this check entirely.
 * @param {string} file
 * @param {{classes: Map<string, Set<string>>, enums: Map<string, Set<string>>, exports: Set<string>}} types
 * @param {Finding[]} findings
 * @returns {void}
 */
function checkUiFile(file, types, findings) {
   let text = '';
   try { text = fs.readFileSync(file, 'utf8'); } catch { return; }
   if (!text.includes('@minecraft/server-ui')) return;

   const raw = path.relative(ROOT, file).split(path.sep).join('/');
   const relative = raw.startsWith('..') ? file.split(path.sep).join('/') : raw;
   const lines = text.split(/\r?\n/);

   // Imported names must exist in the declared server-ui types.
   for (let index = 0; index < lines.length; index++) {
      UI_IMPORT_RE.lastIndex = 0;
      let match;
      while ((match = UI_IMPORT_RE.exec(lines[index])) !== null) {
         for (const part of match[1].split(',')) {
            const name = part.trim().split(/\s+as\s+/).pop()?.trim();
            if (!name || types.exports.has(name)) continue;
            findings.push({ module: 'server-ui', file: relative, line: index + 1, text: match[0], reason: '@minecraft/server-ui has no export "' + name + '"' });
         }
      }
   }

   // Map each local variable to the form class built into it. Many files
   // reuse one name (`form`) for several different forms, so track the
   // latest construction before each line instead of one map per file.
   /** @type {Map<string, {line: number, cls: string}[]>} */
   const builds = new Map();
   UI_NEW_RE.lastIndex = 0;
   let nm;
   while ((nm = UI_NEW_RE.exec(text)) !== null) {
      const lineNo = text.slice(0, nm.index).split(/\r?\n/).length;
      if (!builds.has(nm[1])) builds.set(nm[1], []);
      builds.get(nm[1]).push({ line: lineNo, cls: nm[2] });
   }
   if (!builds.size) return;

   const callRe = new RegExp('\\b(' + [...builds.keys()].map((k) => k.replace(/[$]/g, '\\$&')).join('|') + ')\\s*\\.\\s*([A-Za-z_$][\\w$]*)\\s*\\(', 'g');
   const chainRe = new RegExp(UI_CHAIN_RE.source, 'g');
   for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      callRe.lastIndex = 0;
      let match;
      while ((match = callRe.exec(line)) !== null) {
         const history = builds.get(match[1]) || [];
         let cls;
         for (const entry of history) if (entry.line <= index + 1) cls = entry.cls;
         if (!cls) continue;
         const members = types.classes.get(cls);
         if (!members || members.has(match[2])) continue;
         findings.push({ module: 'server-ui', file: relative, line: index + 1, text: match[0], reason: 'class ' + cls + ' has no method "' + match[2] + '"' });
      }
      chainRe.lastIndex = 0;
      while ((match = chainRe.exec(line)) !== null) {
         const members = types.classes.get(match[1]);
         if (!members) continue;
         UI_CHAIN_CALL_RE.lastIndex = 0;
         let call;
         while ((call = UI_CHAIN_CALL_RE.exec(match[2])) !== null) {
            if (members.has(call[1])) continue;
            findings.push({ module: 'server-ui', file: relative, line: index + 1, text: 'new ' + match[1] + '().' + call[1], reason: 'class ' + match[1] + ' has no method "' + call[1] + '"' });
         }
      }
   }
}

/**
 * Check one file and add every problem to `findings`.
 * @param {string} file
 * @param {Map<string, Set<string>>} classes
 * @param {Map<string, Set<string>>} enums
 * @param {Finding[]} findings
 * @returns {void}
 */
function checkFile(file, classes, enums, findings) {
   let text = '';
   try {
      text = fs.readFileSync(file, 'utf8');
   } catch {
      return;
   }

   const gameRules = classes.get('GameRules');
   const worldMembers = classes.get('World');
   const systemMembers = classes.get('System');
   const raw = path.relative(ROOT, file).split(path.sep).join('/');
   const relative = raw.startsWith('..') ? file.split(path.sep).join('/') : raw;
   const lines = text.split(/\r?\n/);
   for (let index = 0; index < lines.length; index++) {
      const line = lines[index];

      GAME_RULE_RE.lastIndex = 0;
      let match;
      while ((match = GAME_RULE_RE.exec(line)) !== null) {
         if (gameRules && gameRules.has(match[1])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'class GameRules has no property "' + match[1] + '"',
         });
      }

      ENUM_RE.lastIndex = 0;
      while ((match = ENUM_RE.exec(line)) !== null) {
         const members = enums.get(match[1]);
         if (!members || members.has(match[2])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'enum ' + match[1] + ' has no member "' + match[2] + '"',
         });
      }

      WORLD_RE.lastIndex = 0;
      while ((match = WORLD_RE.exec(line)) !== null) {
         if (worldMembers && worldMembers.has(match[1])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'class World has no member "' + match[1] + '"',
         });
      }

      SYSTEM_RE.lastIndex = 0;
      while ((match = SYSTEM_RE.exec(line)) !== null) {
         if (FILE_EXT_RE.test(match[1])) continue;
         if (systemMembers && systemMembers.has(match[1])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'class System has no member "' + match[1] + '"',
         });
      }
   }
}

/**
 * Run the per-pack check: group script folders by their declared
 * @minecraft/server version and check each group against that version.
 * A group whose type file cannot be loaded is reported, not checked
 * against the newest types.
 * @param {Options} options
 * @returns {Promise<number>} process exit code
 */
async function runPerPack(options) {
   /** @type {Map<string, {dirs: string[], pack: string, versions: string[], uiVersions: string[], files: number}>} */
   const groups = new Map();
   /** @type {{pack: string, reason: string}[]} */
   const skipped = [];

   for (const dir of options.dirs) {
      const packDir = path.dirname(dir);
      const pack = path.relative(PACKS_DIR, packDir).split(path.sep).join('/');
      const versions = declaredVersions(packDir);
      if (!versions.length) {
         skipped.push({ pack, reason: 'no @minecraft/server version in manifest.json' });
         continue;
      }
      if (versions.length > 1) {
         skipped.push({ pack, reason: 'several @minecraft/server versions in manifest.json: ' + versions.join(', ') });
         continue;
      }
      const version = versions[0];
      const uiVersions = declaredModuleVersions(packDir, '@minecraft/server-ui');
      if (!groups.has(version)) groups.set(version, { dirs: [], pack: '', versions: [], uiVersions: [], files: 0 });
      const group = groups.get(version);
      group.dirs.push(dir);
      group.pack = group.pack ? group.pack + ', ' + pack : pack;
      group.versions.push(version);
      if (uiVersions.length > 1) {
         skipped.push({ pack, reason: 'several @minecraft/server-ui versions in manifest.json: ' + uiVersions.join(', ') });
      } else if (uiVersions.length === 1 && !group.uiVersions.includes(uiVersions[0])) {
         group.uiVersions.push(uiVersions[0]);
      }
   }

   /** @type {Finding[]} */
   const allFindings = [];
   /** @type {{version: string, channel: string, files: number, gameRules: number, world: number, system: number, enums: number, packs: string, findings: Finding[], uiVersion?: string, uiExports?: number, uiFindings?: number, uiList?: Finding[]}[]} */
   const results = [];
   let totalFiles = 0;
   let totalUiFiles = 0;

   for (const [version, group] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const text = await loadExactTypes(version, options.refresh);
      if (text === null) {
                     skipped.push({ pack: group.pack, reason: 'type file for @minecraft/server ' + version + ' is not available (no cache in test/bedrocknpm-data and no network; run once with network to fill the cache)' });
         continue;
      }
      const { classes, enums } = parseTypes(text);
      if (!classes.has('GameRules') || !classes.has('World') || !classes.has('System')) {
         skipped.push({ pack: group.pack, reason: 'GameRules, World or System not found in the type file for ' + version });
         continue;
      }
      const files = group.dirs.flatMap((dir) => listScripts(dir));
      totalFiles += files.length;
      /** @type {Finding[]} */
      const findings = [];
      for (const file of files) checkFile(file, classes, enums, findings);
      allFindings.push(...findings);

      // The packs in this group may declare a server-ui version. Check the
      // files that import it against that version's types.
      let uiVersion;
      let uiExports;
      let uiFindings = 0;
      /** @type {Finding[]} */
      let uiList = [];
      const uiFiles = files.filter((f) => { try { return fs.readFileSync(f, 'utf8').includes('@minecraft/server-ui'); } catch { return false; } });
      if (uiFiles.length) {
         totalUiFiles += uiFiles.length;
         if (group.uiVersions.length === 1) {
            uiVersion = group.uiVersions[0];
            const uiText = await loadExactUiTypes(uiVersion, options.refresh);
            if (uiText === null) {
               skipped.push({ pack: group.pack, reason: 'type file for @minecraft/server-ui ' + uiVersion + ' is not available (no cache in test/bedrocknpm-data and no network; run once with network to fill the cache)' });
            } else {
               const uiTypes = parseTypes(uiText);
               uiExports = uiTypes.exports.size;
               /** @type {Finding[]} */
               const uiLocal = [];
               for (const file of uiFiles) checkUiFile(file, uiTypes, uiLocal);
               uiFindings = uiLocal.length;
               uiList = uiLocal;
               allFindings.push(...uiLocal);
            }
         } else if (!group.uiVersions.length) {
            skipped.push({ pack: group.pack, reason: 'files import @minecraft/server-ui but the manifest declares no server-ui version' });
         }
      }
      results.push({
         version,
         channel: version.endsWith('-beta') ? 'declared beta (cached build)' : 'declared',
         files: files.length,
         gameRules: classes.get('GameRules').size,
         world: classes.get('World')?.size ?? 0,
         system: classes.get('System')?.size ?? 0,
         enums: enums.size,
         packs: group.pack,
         findings,
         uiVersion,
         uiExports,
         uiFindings,
         uiList,
      });
   }

   if (options.json) {
      console.log(JSON.stringify({ mode: 'per-pack', files: totalFiles, uiFiles: totalUiFiles, results, skipped, findings: allFindings }, null, 2));
   } else {
      for (const r of results) {
         for (const f of r.findings) console.log(f.file + ':' + f.line + '  ' + f.text + '  ->  ' + f.reason);
         for (const f of r.uiList || []) console.log(f.file + ':' + f.line + '  ' + f.text + '  ->  ' + f.reason);
         let line = 'Checked ' + r.files + ' file(s) [' + r.packs + '] against @minecraft/server ' + r.version +
            ': ' + r.gameRules + ' GameRules, ' + r.world + ' World, ' + r.system + ' System, ' + r.enums + ' enum(s).';
         if (r.uiVersion) line += ' server-ui ' + r.uiVersion + ' (' + (r.uiExports ?? 0) + ' exports, ' + (r.uiFindings ?? 0) + ' unknown).';
         console.log(line);
      }
      for (const s of skipped) console.log('NOT CHECKED  ' + s.pack + '  ->  ' + s.reason);
      if (allFindings.length) console.log(allFindings.length + ' unknown name(s).');
      else if (results.length) console.log('OK: no unknown name in the checked packs.');
   }
   return allFindings.length || skipped.length ? 1 : 0;
}

/* ---------- main ---------- */

/**
 * Run the check.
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
   if (!options.dirs.length) {
      console.error('No behavior_packs/*/scripts folder found under ' + PACKS_DIR);
      return 2;
   }
   for (const dir of options.dirs) {
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
         console.error('Not a folder: ' + dir);
         return 2;
      }
   }

   if (options.perPack) return runPerPack(options);

   let version = '';
   let channel = '';
   let text = '';

   const local = options.refresh ? null : localTypes();
   const localIsBeta = !!local && STABLE_BETA_RE.test(local.version);
   const localFits = !!local && (!options.stable || !localIsBeta);

   if (local && localFits) {
      version = local.version;
      channel = localIsBeta ? 'Stable Beta' : 'Stable';
      text = local.text;
   } else {
      try {
         const picked = await resolveVersion(options.stable);
         version = picked.version;
         channel = picked.channel;
         text = await loadTypes(version, options.refresh);
      } catch (error) {
         const cached = cachedTypes();
         if (!cached) {
            console.error('Cannot read @minecraft/server types: ' + error.message);
            return 2;
         }
         version = path.basename(cached, '.d.ts').replace('server-', '');
         channel = 'cached';
         text = fs.readFileSync(cached, 'utf8');
         console.error('Network failed (' + error.message + '), using cached ' + version);
      }
   }

   const { classes, enums } = parseTypes(text);
   if (!classes.has('GameRules') || !classes.has('World') || !classes.has('System')) {
      console.error('GameRules, World or System not found in the type file for ' + version);
      return 2;
   }

   const files = options.dirs.flatMap((dir) => listScripts(dir));
   /** @type {Finding[]} */
   const findings = [];
   for (const file of files) checkFile(file, classes, enums, findings);

   if (options.json) {
      console.log(
         JSON.stringify(
            { version, channel, files: files.length, gameRules: classes.get('GameRules').size, world: classes.get('World')?.size ?? 0, system: classes.get('System')?.size ?? 0, enums: enums.size, findings },
            null,
            2,
         ),
      );
   } else {
      for (const finding of findings) {
         console.log(finding.file + ':' + finding.line + '  ' + finding.text + '  ->  ' + finding.reason);
      }
      console.log(
         'Checked ' + files.length + ' file(s) against @minecraft/server ' + version + ' (' + channel + '): ' +
            classes.get('GameRules').size + ' GameRules properties, ' + (classes.get('World')?.size ?? 0) + ' World member(s), ' + (classes.get('System')?.size ?? 0) + ' System member(s), ' + enums.size + ' enum(s).',
      );
      if (findings.length) console.log(findings.length + ' unknown name(s).');
      else console.log('OK: no unknown name.');
   }

   return findings.length ? 1 : 0;
}

main().then(
   (code) => process.exit(code),
   (error) => {
      console.error('Error: ' + (error && error.message ? error.message : error));
      process.exit(2);
   },
);
