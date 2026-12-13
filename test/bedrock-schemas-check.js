#!/usr/bin/env node
'use strict';

/**
 * @file Check behavior and resource pack JSON files against the Mojang schemas.
 *
 *   node test/bedrock-schemas-check.js                 check every matched file
 *   node test/bedrock-schemas-check.js --list          schemas and file counts
 *   node test/bedrock-schemas-check.js --schema=Block  only one schema, by name
 *   node test/bedrock-schemas-check.js --path=behavior_packs/Items
 *   node test/bedrock-schemas-check.js --json          machine readable result
 *
 * The catalog comes from node_modules/@minecraft/bedrock-schemas/catalog.json.
 * Each catalog entry has file globs and one schema file. Relative $ref files
 * are loaded from the same package, so no network is needed.
 *
 * Validation uses ajv (draft-07). Exit code: 0 = clean, 1 = errors,
 * 2 = bad arguments or a missing package.
 *
 * Bedrock accepts line and block comments in pack JSON, so pack files are
 * parsed with comments stripped. Text inside a string is never touched.
 *
 * @typedef {Object} CatalogEntry One schema in the catalog.
 * @property {string} name
 * @property {string} description
 * @property {string[]} fileMatch
 * @property {string} url
 *
 * @typedef {Object} Problem     One validation error.
 * @property {string} path       JSON path such as /minecraft:block.
 * @property {string} message    Text from ajv.
 * @property {string} keyword    Failed rule, such as required.
 *
 * @typedef {Object} FileResult  Result for one JSON file.
 * @property {string} file       Path from the project root.
 * @property {string} schema     Catalog name, or "" when no schema matched.
 * @property {Problem[]} errors
 * @property {string} parseError JSON parse message, or "".
 */

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const Ajv = require('ajv');

const ROOT = path.resolve(__dirname, '..');
const PACKAGE_DIR = path.join(ROOT, 'node_modules', '@minecraft', 'bedrock-schemas');
const CATALOG_FILE = path.join(PACKAGE_DIR, 'catalog.json');
const DEFAULT_DIRS = ['behavior_packs', 'resource_packs'];
const DEFAULT_LIMIT = 5;

const HELP = [
   'Usage: node test/bedrock-schemas-check.js [options]',
   '',
   '  (none)              check every JSON file that has a schema',
   '  --path=PATH         limit to one file or folder',
   '  --schema=NAME       limit to schemas whose name contains NAME',
   '  --skip=NAME         skip a schema, by name; repeat or use commas',
   '  --list              list schemas and how many files each matches',
   '  --limit=N           most printed errors per file (default 5)',
   '  --all               print every error',
   '  --quiet             summary only',
   '  --json              JSON output',
   '  --help              this text',
   '',
   'Examples:',
   '  node test/bedrock-schemas-check.js --schema=Block',
   '  node test/bedrock-schemas-check.js --path=behavior_packs/Items --all',
].join('\n');

/* ---------- arguments ---------- */

/**
 * Read one "--name=value" argument.
 * @param {string[]} argv
 * @param {string} name
 * @returns {string|null}
 */
function valueOf(argv, name) {
   const prefix = '--' + name + '=';
   const hit = argv.find((arg) => arg.startsWith(prefix));
   return hit === undefined ? null : hit.slice(prefix.length);
}

/* ---------- JSON with comments ---------- */

/**
 * Remove line and block comments that sit outside strings. Bedrock reads
 * such files, but JSON.parse does not. Newlines inside comments stay, so a
 * later parse error still points at about the right line.
 * @param {string} text
 * @returns {string}
 */
function stripComments(text) {
   let out = '';
   let inString = false;
   let escaped = false;
   for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const next = text[i + 1] || '';
      if (inString) {
         out += char;
         if (escaped) escaped = false;
         else if (char === '\\') escaped = true;
         else if (char === '"') inString = false;
         continue;
      }
      if (char === '"') {
         inString = true;
         out += char;
         continue;
      }
      if (char === '/' && next === '/') {
         while (i < text.length && text[i] !== '\n') i++;
         if (i < text.length) out += '\n';
         continue;
      }
      if (char === '/' && next === '*') {
         i += 2;
         out += ' ';
         while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
            if (text[i] === '\n') out += '\n';
            i++;
         }
         i++;
         continue;
      }
      out += char;
   }
   return out;
}

/**
 * Parse pack JSON as Bedrock reads it: comments allowed, strings untouched.
 * @param {string} text
 * @returns {any}
 */
function parseJson(text) {
   return JSON.parse(stripComments(text));
}

/* ---------- paths and globs ---------- */

/**
 * Path from the project root, with forward slashes.
 * @param {string} full
 * @returns {string}
 */
function relative(full) {
   return path.relative(ROOT, full).split(path.sep).join('/');
}

/**
 * True when a path is inside the project.
 * @param {string} full
 * @returns {boolean}
 */
function insideProject(full) {
   const rel = path.relative(ROOT, full);
   return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/**
 * Turn a catalog glob into a regular expression for a relative path.
 * `**` crosses folders, `*` stops at a slash.
 * @param {string} glob
 * @returns {RegExp}
 */
function globToRegex(glob) {
   let out = '';
   for (let index = 0; index < glob.length; index++) {
      const char = glob[index];
      if (char === '*') {
         if (glob[index + 1] === '*') {
            index++;
            if (glob[index + 1] === '/') {
               index++;
               out += '(?:.*/)?';
            } else {
               out += '.*';
            }
         } else {
            out += '[^/]*';
         }
      } else if (char === '?') {
         out += '[^/]';
      } else {
         out += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      }
   }
   return new RegExp('^' + out + '$');
}

/**
 * Collect JSON files below one folder. Scripts are code, not pack data.
 * @param {string} dir
 * @param {string[]} out
 * @returns {void}
 */
function collectJson(dir, out) {
   if (!fs.existsSync(dir)) return;
   for (const name of fs.readdirSync(dir).sort()) {
      if (name === 'node_modules' || name === 'scripts' || name.startsWith('.')) continue;
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) collectJson(full, out);
      else if (name.toLowerCase().endsWith('.json')) out.push(full);
   }
}

/* ---------- schemas ---------- */

/**
 * Read one schema file and drop its relative $id, so ajv resolves $ref
 * against the real file URL. Nothing in the package refs those ids.
 * @param {string} file
 * @returns {any}
 */
function readSchema(file) {
   const data = JSON.parse(fs.readFileSync(file, 'utf8'));
   delete data.$id;
   delete data.$schema;
   return data;
}

/** Face names that `allowed_faces` accepts in the 1.26.70 engine. */
const ALLOWED_FACES = ['up', 'down', 'north', 'south', 'east', 'west', 'side'];

/**
 * 1.26.70 accepts `minecraft:collision_box` as an object { origin, size }, but
 * bp/blocks/block_components.schema.json (used by the block document) lists
 * only boolean, array and string. The same package documents the object form
 * in block_components_components.schema.json, so copy that branch into the
 * older schema. Only one allowed shape is added: origin and size keep the
 * copied rules, so a wrong type still fails. The package marks neither
 * property required, so an empty object is not rejected by this branch.
 * @param {string} file
 * @param {any} data
 * @returns {void}
 */
function fixCollisionBox(file, data) {
   const component = data && data.properties && data.properties['minecraft:collision_box'];
   if (!component || !Array.isArray(component.anyOf)) return;
   if (component.anyOf.some((branch) => branch && branch.type === 'object')) return;
   const newer = path.join(path.dirname(file), 'block_components_components.schema.json');
   if (!fs.existsSync(newer)) return;
   try {
      const source = JSON.parse(fs.readFileSync(newer, 'utf8'));
      const newerComponent = source && source.properties && source.properties['minecraft:collision_box'];
      const list = newerComponent && newerComponent.anyOf;
      const objectBranch = Array.isArray(list)
         ? list.find(
              (branch) => branch && branch.type === 'object' && branch.properties && branch.properties.origin && branch.properties.size,
           )
         : null;
      if (objectBranch) component.anyOf.push(objectBranch);
   } catch {
      /* leave the schema as shipped */
   }
}

/**
 * The package describes `allowed_faces` as a list of face names but types it
 * as `object`. 1.26.70 reads an array. Accept the array and check each entry
 * against the face names; the old object branch stays, as before.
 * @param {any} data
 * @returns {void}
 */
function fixAllowedFaces(data) {
   const allowed = data && data.properties && data.properties.allowed_faces;
   if (!allowed || allowed.type !== 'object') return;
   delete allowed.type;
   allowed.anyOf = [
      {
         type: 'array',
         minItems: 1,
         items: { type: 'string', enum: ALLOWED_FACES },
      },
      { type: 'object' },
   ];
}

/**
 * `minecraft:loot` is typed as `object`, but the package description says it
 * is a path string and 1.26.70 reads that string. Accept both forms; the
 * string keeps the 1-256 character limit from the description.
 * @param {any} data
 * @returns {void}
 */
function fixLoot(data) {
   const loot = data && data.properties && data.properties['minecraft:loot'];
   if (!loot || loot.type !== 'object') return;
   delete loot.type;
   loot.anyOf = [{ type: 'string', minLength: 1, maxLength: 256 }, { type: 'object' }];
}

/**
 * A `sounds` array holds file paths and sound objects. The schema types every
 * entry as an object, but vanilla and the engine also accept a plain path
 * string. Accept both; the object branch keeps its own checks.
 * @param {any} container
 * @returns {void}
 */
function fixSoundItems(container) {
   const sounds = container;
   const items = sounds && sounds.items;
   if (!items || items.type !== 'object') return;
   sounds.items = { anyOf: [items, { type: 'string', minLength: 1 }] };
}

/**
 * @param {any} data
 * @returns {void}
 */
function fixSoundDefinitions(data) {
   const props = data && data.properties;
   if (!props) return;
   fixSoundItems(props.sounds);
   const defs = props.sound_definitions && props.sound_definitions.additionalProperties;
   if (defs && defs.properties) fixSoundItems(defs.properties.sounds);
}

/**
 * Apply the schema gaps that 1.26.70 no longer matches. Each fix only adds or
 * widens an allowed shape; it never drops an error after validation.
 * @param {string} file
 * @param {any} data
 * @returns {void}
 */
function applySchemaGaps(file, data) {
   const name = path.basename(file);
   const posix = file.split(path.sep).join('/');
   if (name === 'block_components.schema.json') {
      fixCollisionBox(file, data);
      fixLoot(data);
   }
   if (name === 'block_components_components.schema.json') fixLoot(data);
   if (name === 'block_placement_condition.schema.json' || name === 'block_components_placement_condition.schema.json') {
      fixAllowedFaces(data);
   }
   if (posix.endsWith('schemas/rp/sounds/index.schema.json')) fixSoundDefinitions(data);
}

/**
 * Find $ref files that the package does not contain. The package ships one
 * broken ref (common/expression.schema.json), so a permissive stub keeps the
 * rest of the schema usable.
 * @param {string[]} files
 * @returns {string[]} file URLs
 */
function missingRefs(files) {
   const missing = new Set();
   for (const file of files) {
      let data;
      try {
         data = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch {
         continue;
      }
      const base = pathToFileURL(file);
      const visit = (node) => {
         if (Array.isArray(node)) {
            for (const item of node) visit(item);
            return;
         }
         if (!node || typeof node !== 'object') return;
         for (const [key, value] of Object.entries(node)) {
            if (key === '$ref' && typeof value === 'string' && !value.startsWith('#')) {
               const url = new URL(value, base).href.split('#')[0];
               if (url.startsWith('file:') && !fs.existsSync(fileURLToPath(url))) missing.add(url);
            }
            visit(value);
         }
      };
      visit(data);
   }
   return [...missing];
}

/**
 * Load every schema file once and build one ajv instance.
 * @returns {{ajv: any, version: string, errors: string[], missing: string[]}}
 */
function buildValidator() {
   const version = JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8')).version;
   const ajv = new Ajv({
      allErrors: true,
      strict: false,
      validateFormats: false,
      allowUnionTypes: true,
      messages: true,
   });
   const errors = [];
   const seen = [];

   const schemaRoot = path.join(PACKAGE_DIR, 'schemas');
   collectJson(schemaRoot, seen);
   const schemaFiles = seen.filter((file) => path.basename(file) !== 'catalog.json');
   const missing = missingRefs(schemaFiles);
   for (const url of missing) ajv.addSchema({}, url);
   for (const file of schemaFiles) {
      try {
         const data = readSchema(file);
         applySchemaGaps(file, data);
         ajv.addSchema(data, pathToFileURL(file).href);
      } catch (error) {
         errors.push(relative(file) + ': ' + error.message);
      }
   }
   return { ajv, version, errors, missing };
}

/**
 * Collect the catalog and compile every glob. The filter only selects which
 * schemas are reported; matching always uses the whole catalog, so a recipe
 * under recipes/items/ is never checked as an item.
 * @param {string} filter
 * @returns {{entries: CatalogEntry[], selected: Set<string>, matchers: {entry: CatalogEntry, glob: string, regex: RegExp}[]}}
 */
function loadCatalog(filter) {
   const catalog = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
   const all = catalog.schemas || [];
   const entries = all.filter((entry) => !filter || entry.name.toLowerCase().includes(filter.toLowerCase()));
   const selected = new Set(entries.map((entry) => entry.name));
   const matchers = [];
   for (const entry of all) {
      for (const glob of entry.fileMatch || []) matchers.push({ entry, glob, regex: globToRegex(glob) });
   }
   return { entries, selected, matchers };
}

/**
 * The catalog entry that owns a file. Several globs can match, so the one with
 * the most literal text wins: recipes/items/x.json is a recipe, not an item,
 * because "recipes" is more specific than "items". On a tie, the entry whose
 * description names the same pack type wins: models/blocks/x.json is a model
 * in a resource pack, not a block from a behavior pack.
 * @param {{entry: CatalogEntry, glob: string, regex: RegExp}[]} matchers
 * @param {string} file relative path
 * @returns {CatalogEntry|null}
 */
function schemaFor(matchers, file) {
   const packType = file.startsWith('behavior_packs/')
      ? 'behavior pack'
      : file.startsWith('resource_packs/')
         ? 'resource pack'
         : '';
   let best = null;
   let bestScore = -1;
   let bestPack = false;
   for (const matcher of matchers) {
      if (!matcher.regex.test(file)) continue;
      const score = matcher.glob.replace(/[?*]/g, '').length;
      const samePack = Boolean(packType) && String(matcher.entry.description || '').toLowerCase().includes(packType.toLowerCase());
      if (score > bestScore || (score === bestScore && samePack && !bestPack)) {
         best = matcher.entry;
         bestScore = score;
         bestPack = samePack;
      }
   }
   return best;
}

/**
 * Validate one value against one catalog schema.
 * @param {any} ajv
 * @param {CatalogEntry} entry
 * @param {any} value
 * @returns {{errors: Problem[], fatal: string}}
 */
function validate(ajv, entry, value) {
   const schemaFile = path.resolve(PACKAGE_DIR, entry.url);
   const uri = pathToFileURL(schemaFile).href;
   let check;
   try {
      check = ajv.getSchema(uri) || ajv.compile(readSchema(schemaFile));
   } catch (error) {
      return { errors: [], fatal: 'Cannot compile schema: ' + error.message };
   }
   let ok;
   try {
      ok = check(value);
   } catch (error) {
      return { errors: [], fatal: 'Cannot validate: ' + error.message };
   }
   if (ok) return { errors: [], fatal: '' };
   const errors = (check.errors || []).map((error) => ({
      path: error.instancePath || '/',
      message: error.message || 'invalid',
      keyword: error.keyword || '',
   }));
   return { errors, fatal: '' };
}

/* ---------- output ---------- */

/**
 * Short JSON path for an ajv error.
 * @param {Problem} problem
 * @returns {string}
 */
function problemLine(problem) {
   const where = problem.path === '/' ? '(root)' : problem.path;
   return where + ': ' + problem.message;
}

/**
 * Print the file results as text.
 * @param {FileResult[]} results
 * @param {number} limit
 * @param {boolean} quiet
 * @returns {void}
 */
function printResults(results, limit, quiet) {
   let files = 0;
   for (const result of results) {
      if (!result.parseError && !result.errors.length) continue;
      files++;
      if (quiet) continue;
      console.log('\n' + result.file + (result.schema ? '  [' + result.schema + ']' : ''));
      if (result.parseError) console.log('  invalid JSON: ' + result.parseError);
      const shown = limit >= 0 ? result.errors.slice(0, limit) : result.errors;
      for (const problem of shown) console.log('  ' + problemLine(problem));
      if (limit >= 0 && result.errors.length > limit) {
         console.log('  ... ' + (result.errors.length - limit) + ' more error(s)');
      }
   }
   if (quiet && files) console.log(files + ' file(s) with problems; run without --quiet to see them');
}

/* ---------- main ---------- */

/**
 * Run the command line.
 * @param {string[]} argv
 * @returns {number} exit code
 */
function main(argv) {
   const has = (flag) => argv.includes(flag);

   if (has('--help')) {
      console.log(HELP);
      return 0;
   }
   if (!fs.existsSync(CATALOG_FILE)) {
      console.error('Package not found: ' + CATALOG_FILE);
      console.error('Run: npm install --legacy-peer-deps');
      return 2;
   }

   const limitText = valueOf(argv, 'limit');
   let limit = has('--all') ? -1 : DEFAULT_LIMIT;
   if (limitText !== null) {
      limit = Number(limitText);
      if (!Number.isInteger(limit) || limit < 0) {
         console.error('Invalid --limit: use a whole number of 0 or more, got "' + limitText + '"');
         return 2;
      }
   }

   const filter = (valueOf(argv, 'schema') || '').trim();
   if (valueOf(argv, 'schema') === '') {
      console.error('--schema needs part of a schema name');
      return 2;
   }
   const skipped = argv
      .filter((arg) => arg.startsWith('--skip='))
      .flatMap((arg) => arg.slice('--skip='.length).split(','))
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean);
   const pathArg = valueOf(argv, 'path');
   if (pathArg === '') {
      console.error('--path needs a file or folder');
      return 2;
   }

   const { entries, selected, matchers } = loadCatalog(filter);
   const useEntry = (entry) => !skipped.some((name) => entry.name.toLowerCase().includes(name));
   for (const name of [...selected]) {
      const entry = entries.find((item) => item.name === name);
      if (entry && !useEntry(entry)) selected.delete(name);
   }
   if (!selected.size) {
      console.error('No schema selected' + (filter ? ' by: ' + filter : ''));
      return 1;
   }

   /* Input files. */
   let targets = [];
   if (pathArg) {
      const full = path.resolve(ROOT, pathArg);
      if (!insideProject(full)) {
         console.error('Path is outside the project: ' + pathArg);
         return 2;
      }
      if (!fs.existsSync(full)) {
         console.error('Path not found: ' + pathArg);
         return 2;
      }
      if (fs.statSync(full).isDirectory()) collectJson(full, targets);
      else targets.push(full);
   } else {
      for (const dir of DEFAULT_DIRS) collectJson(path.join(ROOT, dir), targets);
   }

   const files = targets.map((full) => ({ full, name: relative(full) }));
   const assigned = files.map((item) => ({ ...item, schema: schemaFor(matchers, item.name) }));
   const matched = assigned.filter((item) => item.schema && selected.has(item.schema.name));

   /* --list only counts files. */
   if (has('--list')) {
      console.log('Schemas: ' + entries.length + ' catalog entry(ies), package ' + JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8')).version);
      for (const entry of entries.filter(useEntry)) {
         const count = files.filter((item) => schemaFor(matchers, item.name) === entry).length;
         console.log('  ' + String(count).padStart(5) + '  ' + entry.name + '  (' + (entry.fileMatch || []).join(', ') + ')');
      }
      const noSchema = assigned.filter((item) => !item.schema).length;
      console.log('  ' + String(noSchema).padStart(5) + '  no schema matched');
      return 0;
   }

   if (!fs.existsSync(PACKAGE_DIR)) {
      console.error('Package not found: ' + PACKAGE_DIR);
      return 2;
   }
   const validator = buildValidator();
   if (validator.errors.length) {
      console.error('Schema load errors:');
      for (const message of validator.errors.slice(0, 20)) console.error('  ' + message);
      return 1;
   }
   if (validator.missing.length && !has('--json') && !has('--quiet')) {
      for (const url of validator.missing) {
         console.log('[note] package has no ' + relative(fileURLToPath(url)) + '; that branch accepts any value');
      }
   }

   /** @type {FileResult[]} */
   const results = [];
   const schemaErrors = new Map();
   let unchecked = 0;
   let checked = 0;
   let ok = 0;

   for (const item of matched) {
      checked++;
      let value;
      try {
         value = parseJson(fs.readFileSync(item.full, 'utf8'));
      } catch (error) {
         results.push({ file: item.name, schema: item.schema.name, errors: [], parseError: error.message });
         continue;
      }
      const outcome = validate(validator.ajv, item.schema, value);
      if (outcome.fatal) {
         if (!schemaErrors.has(item.schema.name)) schemaErrors.set(item.schema.name, outcome.fatal);
         unchecked++;
         continue;
      }
      results.push({ file: item.name, schema: item.schema.name, errors: outcome.errors, parseError: '' });
      if (!outcome.errors.length) ok++;
   }

   const broken = results.filter((result) => result.parseError || result.errors.length);
   const errorCount = results.reduce((sum, result) => sum + result.errors.length, 0);
   const badJson = results.filter((result) => result.parseError).length;
   const noSchema = assigned.filter((item) => !item.schema).length;

   /** @type {Map<string, {files: number, errors: number}>} */
   const bySchema = new Map();
   for (const result of results) {
      if (!result.schema || (!result.parseError && !result.errors.length)) continue;
      const row = bySchema.get(result.schema) || { files: 0, errors: 0 };
      row.files++;
      row.errors += result.errors.length;
      bySchema.set(result.schema, row);
   }

   if (has('--json')) {
      console.log(
         JSON.stringify(
            {
               package: validator.version,
               schemas: entries.length,
               checked,
               ok,
               filesWithErrors: broken.length,
               errors: errorCount,
               invalidJson: badJson,
               withoutSchema:                noSchema,
               unchecked,
               missingRefs: validator.missing.map((url) => relative(fileURLToPath(url))),
               schemaErrors: [...schemaErrors].map(([schema, message]) => ({ schema, message })),
               bySchema: Object.fromEntries(bySchema),
               files: results.filter((result) => result.parseError || result.errors.length),
            },
            null,
            2,
         ),
      );
      return broken.length ? 1 : 0;
   }

   printResults(results, limit, has('--quiet'));
   if (bySchema.size) {
      console.log('\nBy schema:');
      for (const [name, row] of [...bySchema].sort((a, b) => b[1].errors - a[1].errors)) {
         const entry = entries.find((item) => item.name === name);
         const keys = entry ? Object.keys(readSchema(path.resolve(PACKAGE_DIR, entry.url)).properties || {}).filter((key) => key.startsWith('minecraft:')) : [];
         const only = keys.length === 1 ? ' (schema covers only ' + keys[0] + ')' : '';
         console.log('  ' + name + ': ' + row.files + ' file(s), ' + row.errors + ' error(s)' + only);
      }
   }
   if (schemaErrors.size) {
      console.log('\nSchema errors:');
      for (const [schema, message] of schemaErrors) console.log('  ' + schema + ': ' + message);
   }
   console.log(
      '\nSchemas ' +
         validator.version +
         ': checked ' +
         checked +
         ' file(s), ' +
         ok +
         ' ok, ' +
         broken.length +
         ' with error(s), ' +
         errorCount +
         ' error(s), ' +
         noSchema +
         ' without schema' +
         (unchecked ? ', ' + unchecked + ' unchecked (schema error)' : ''),
   );
   return broken.length || schemaErrors.size ? 1 : 0;
}

if (require.main === module) {
   process.exitCode = main(process.argv.slice(2));
}

module.exports = {
   globToRegex,
   collectJson,
   loadCatalog,
   schemaFor,
   readSchema,
   stripComments,
   parseJson,
};
