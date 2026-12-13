#!/usr/bin/env node
'use strict';

/**
 * @file Read bedrock.dev add-on docs and Mojang JSON schemas, offline-friendly.
 *
 *   node test/bedrockdev.js --files                  list docs pages
 *   node test/bedrockdev.js --versions               list game versions
 *   node test/bedrockdev.js Blocks                   outline one docs page
 *   node test/bedrockdev.js --search=destructible_by_mining
 *   node test/bedrockdev.js --page=Blocks --section="Block Components"
 *   node test/bedrockdev.js --schemas                list JSON schemas
 *   node test/bedrockdev.js --schema="Block Behavior" --path="minecraft:block/components/minecraft:tick"
 *
 * bedrock.dev serves every page as markdown when ".md" is added to the URL.
 * Pages are parsed once and saved under test/bedrockdev-data/<scope>/, one
 * raw file per page. The schema catalog and schema files come from the Mojang
 * bedrock-schemas repository and are saved under test/bedrockdev-data/schemas/.
 *
 * No game, dependency or node_modules is needed.
 *
 * @typedef {Object} Heading  One heading in a docs page.
 * @property {number} level   Heading level, 1 to 6.
 * @property {string} title   Heading text.
 * @property {string} id      Anchor id, or "" when the heading has none.
 * @property {number} start   Index of the heading tag in the page text.
 * @property {number} end     Index after the heading tag.
 *
 * @typedef {Object} Doc      One parsed docs page.
 * @property {string} title   Page title from the front matter.
 * @property {string} version Game version of the page, or "".
 * @property {string} channel stable, beta, or "".
 * @property {string} text    Page body as HTML-in-markdown text.
 * @property {Heading[]} headings
 *
 * @typedef {Object} Scope    Where docs are read from.
 * @property {string} name    stable, beta, or a version such as 1.26.70.3.
 * @property {string} folder  Cache folder name.
 * @property {string} urlBase URL path prefix, such as /docs/stable/.
 * @property {string} version Exact version when the user asked for one.
 * @property {string[]} files Page names for this scope.
 *
 * @typedef {Object} Hit      One search result.
 * @property {string} page    Page name.
 * @property {string} anchor  Section id or heading title.
 * @property {string} title   Section title.
 * @property {string} line    Matching text.
 */

const fs = require('node:fs');
const path = require('node:path');

const DOC_BASE = 'https://bedrock.dev';
const DOC_INDEX = DOC_BASE + '/static/docs.json';
const SCHEMA_BASE = 'https://raw.githubusercontent.com/Mojang/bedrock-schemas/main/';
const SCHEMA_CATALOG = SCHEMA_BASE + 'catalog.json';
const DATA_DIR = path.join(__dirname, 'bedrockdev-data');
const DOC_DIR = path.join(DATA_DIR, 'docs');
const SCHEMA_DIR = path.join(DATA_DIR, 'schemas');
const USER_AGENT =
   'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 30_000;
const FETCH_RETRIES = 1;
const DEFAULT_LIMIT = 40;
const SNIPPET_MAX = 420;

const HELP = [
   'Usage: node test/bedrockdev.js [page | text] [options]',
   '',
   '  --files                list docs pages for the scope',
   '  --versions             list game versions in the docs index',
   '  <Page>                 outline one page (Blocks, Entities, Item, ...)',
   '  --section=NAME         print one section of --page or the page',
   '  --search=TEXT          search all pages, or only --page',
   '  --limit=N              most search hits to show (default 40)',
   '  --page=NAME            use one page',
   '  --beta                 read the preview docs',
   '  --version=X.Y.Z.W      read one exact version',
   '  --json                 JSON output',
   '  --refresh              download again',
   '  --list                 local cache summary',
   '',
   '  --schemas              list JSON schemas',
   '  --schema=NAME          print one schema (for example "Block Behavior")',
   '  --path=a/b/c           print one node inside the schema',
   '  --sample               print a JSON sample of the schema node',
   '',
   'Examples:',
   '  node test/bedrockdev.js --search=minecraft:destructible_by_mining',
   '  node test/bedrockdev.js Blocks --section="Block Components"',
   '  node test/bedrockdev.js --schema="Block Behavior" --path=Minecraft:block',
].join('\n');

/* ---------- text helpers ---------- */

/**
 * Turn HTML entities into plain characters.
 * @param {string} input
 * @returns {string}
 */
function decode(input) {
   return input
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

/**
 * HTML fragment to one line of plain text.
 * @param {string} html
 * @returns {string}
 */
function inline(html) {
   return decode(html.replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .replace(/\s*Name \| Type \| Default Value \| Description\s*/g, ' ')
      .trim();
}

/**
 * One section of HTML to readable lines. Table cells become "name | type | ..."
 * lines, because JSON docs are mostly tables.
 * @param {string} html
 * @returns {string[]}
 */
function toLines(html) {
   const text = decode(
      html
         .replace(/>\s+</g, '><')
         .replace(/<br\s*\/?>/gi, '\n')
         .replace(/<t[dh][^>]*>/gi, '')
         .replace(/<\/t[dh]>/gi, ' | ')
         .replace(/<\/tr>/gi, '\n')
         .replace(/<li[^>]*>/gi, '\n- ')
         .replace(/<\/p>/gi, '\n')
         .replace(/<[^>]+>/g, ''),
   );
   return text
      .split('\n')
      .map((line) =>
         line
            .replace(/\s+/g, ' ')
            .replace(/Name \| Type \| Default Value \| Description/g, ' ')
            .replace(/(\s*\|\s*)+$/, '')
            .trim(),
      )
      .filter(Boolean);
}

/* ---------- network and cache ---------- */

/**
 * Read a JSON file, or null when it is missing or damaged.
 * @param {string} file
 * @returns {any|null}
 */
function readJson(file) {
   try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
   } catch {
      return null;
   }
}

/**
 * Fetch text with a timeout and one retry.
 * @param {string} url
 * @returns {Promise<string>}
 */
async function fetchText(url) {
   let lastError = null;
   for (let attempt = 0; attempt <= FETCH_RETRIES; attempt++) {
      try {
         const response = await fetch(url, {
            headers: { 'user-agent': USER_AGENT },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
         });
         if (!response.ok) throw new Error('HTTP ' + response.status + ' — ' + url);
         return await response.text();
      } catch (error) {
         lastError = error;
         if (attempt < FETCH_RETRIES) await new Promise((resolve) => setTimeout(resolve, 400));
      }
   }
   throw lastError;
}

/**
 * Cache name for a page. Spaces and slashes cannot be file names.
 * @param {string} name
 * @returns {string}
 */
function safeName(name) {
   return name.replace(/[^\w.-]+/g, '_');
}

/**
 * Load the version and file manifest. It is small and changes with each release.
 * @param {boolean} refresh
 * @returns {Promise<any>}
 */
async function loadManifest(refresh) {
   const file = path.join(DATA_DIR, 'manifest.json');
   if (!refresh) {
      const saved = readJson(file);
      if (saved && saved.versions && saved.versions.en) return saved;
   }
   const data = JSON.parse(await fetchText(DOC_INDEX));
   if (!data.versions || !data.versions.en) throw new Error('docs.json has no versions.en');
   fs.mkdirSync(DATA_DIR, { recursive: true });
   fs.writeFileSync(file, JSON.stringify(data));
   return data;
}

/**
 * Numeric sort key for a version such as 1.26.70.3.
 * @param {string} version
 * @returns {number[]}
 */
function rank(version) {
   return version.split('.').map((part) => Number(part) || 0);
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function compareVersions(a, b) {
   const left = rank(a);
   const right = rank(b);
   for (let index = 0; index < Math.max(left.length, right.length); index++) {
      const diff = (left[index] || 0) - (right[index] || 0);
      if (diff) return diff;
   }
   return 0;
}

/**
 * Newest version in the manifest.
 * @param {any} manifest
 * @returns {string}
 */
function latestVersion(manifest) {
   const versions = [];
   for (const major of Object.keys(manifest.versions.en)) {
      versions.push(...Object.keys(manifest.versions.en[major]));
   }
   versions.sort(compareVersions);
   return versions[versions.length - 1] || '';
}

/**
 * Find one version and the docs files it has.
 * @param {any} manifest
 * @param {string} wanted
 * @returns {{major: string, version: string, files: string[]}|null}
 */
function findVersion(manifest, wanted) {
   const en = manifest.versions.en;
   for (const major of Object.keys(en)) {
      if (en[major][wanted]) return { major, version: wanted, files: en[major][wanted] };
   }
   return null;
}

/**
 * Pages to read for a scope.
 * @param {any} manifest
 * @param {string} version
 * @returns {string[]}
 */
function filesForVersion(manifest, version) {
   const found = findVersion(manifest, version);
   return found ? found.files : [];
}

/**
 * Build the scope for the arguments.
 * @param {any} manifest
 * @param {{beta: boolean, version: string}} options
 * @returns {Scope}
 */
function makeScope(manifest, options) {
   if (options.version) {
      const found = findVersion(manifest, options.version);
      if (!found) {
         const near = [];
         for (const major of Object.keys(manifest.versions.en)) {
            for (const version of Object.keys(manifest.versions.en[major])) {
               if (version.includes(options.version) || options.version.includes(version)) near.push(version);
            }
         }
         near.sort(compareVersions);
         const hint = near.length ? ' Try: ' + near.slice(-8).join(', ') : '';
         throw new Error('Version not found: ' + options.version + '.' + hint);
      }
      return {
         name: found.version,
         folder: found.version,
         urlBase: '/docs/' + found.major + '/' + found.version + '/',
         version: found.version,
         files: found.files,
      };
   }

   const name = options.beta ? 'beta' : 'stable';
   return {
      name,
      folder: name,
      urlBase: '/docs/' + name + '/',
      version: '',
      files: filesForVersion(manifest, latestVersion(manifest)),
   };
}

/**
 * Pick a page name from user text, ignoring case and spaces.
 * @param {string[]} files
 * @param {string} wanted
 * @returns {string|null}
 */
function matchPage(files, wanted) {
   const clean = wanted.trim().toLowerCase();
   const tight = clean.replace(/\s+/g, '');
   return (
      files.find((file) => file.toLowerCase() === clean) ||
      files.find((file) => file.toLowerCase().replace(/\s+/g, '') === tight) ||
      null
   );
}

/**
 * Keep only the documentation part of a versioned HTML page. Versioned pages
 * have no .md twin, so the HTML is cut down to the same shape as a .md page.
 * @param {string} html
 * @param {string} pageName
 * @param {string} version
 * @returns {string}
 */
function extractContent(html, pageName, version) {
   const start = html.search(/<div class="docs-content/);
   const body = start >= 0 ? html.slice(start) : html;
   const end = body.search(/<footer\b/i);
   const content = (end > 0 ? body.slice(0, end) : body).replace(/<script[\s\S]*?<\/script>/gi, '');
   return '# title: "' + pageName + '"\nversion: ' + version + '\n\n' + content;
}

/**
 * Read one docs page from the cache, or download and save it.
 * @param {Scope} scope
 * @param {string} pageName
 * @param {boolean} refresh
 * @returns {Promise<string>} raw markdown or extracted HTML
 */
async function loadPage(scope, pageName, refresh) {
   const file = path.join(DOC_DIR, safeName(scope.folder), safeName(pageName) + '.md');
   if (!refresh && fs.existsSync(file)) return fs.readFileSync(file, 'utf8');

   const suffix = scope.version ? '' : '.md';
   const url = DOC_BASE + scope.urlBase + encodeURIComponent(pageName) + suffix;
   let raw = await fetchText(url);
   if (scope.version) raw = extractContent(raw, pageName, scope.version);

   fs.mkdirSync(path.dirname(file), { recursive: true });
   fs.writeFileSync(file, raw);
   return raw;
}

/* ---------- docs parsing ---------- */

/**
 * Remove the front matter and the metadata lines that the .md export repeats
 * inside long pages.
 * @param {string} raw
 * @returns {string}
 */
function stripMeta(raw) {
   return raw
      .split('\n')
      .filter((line) => {
         const text = line.trim();
         if (/^#\s*title:/i.test(text)) return false;
         if (/^(version|channel|source):\s/i.test(text)) return false;
         if (/^>\s*(Documentation index|Append `\.md`)/i.test(text)) return false;
         return true;
      })
      .join('\n');
}

/**
 * Read one page: front matter, headings and body.
 * @param {string} raw
 * @returns {Doc}
 */
function parseDoc(raw) {
   const titleLine = raw.match(/^#\s*title:\s*"?(.*?)"?\s*$/m);
   const versionLine = raw.match(/^version:\s*(\S+)/m);
   const channelLine = raw.match(/^channel:\s*(\S+)/m);
   const text = stripMeta(raw);

   /** @type {Heading[]} */
   const headings = [];
   const headingRe = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
   let match;
   while ((match = headingRe.exec(text))) {
      const inner = match[2].replace(/<a[^>]*class="hash-link"[^>]*>[\s\S]*?<\/a>/gi, '');
      const id = (inner.match(/\bid="([^"]+)"/) || [, ''])[1];
      const headingTitle = inline(inner);
      if (!headingTitle) continue;
      const previous = headings[headings.length - 1];
      if (previous && previous.title === headingTitle && previous.end >= match.index) continue;
      headings.push({ level: Number(match[1]), title: headingTitle, id, start: match.index, end: headingRe.lastIndex });
   }

   return {
      title: titleLine ? titleLine[1] : '',
      version: versionLine ? versionLine[1] : '',
      channel: channelLine ? channelLine[1] : '',
      text,
      headings,
   };
}

/**
 * The heading that owns an offset. A shallow heading gives a better anchor
 * than a field heading such as "table_name", so level 1 and 2 win.
 * @param {Doc} doc
 * @param {number} at
 * @returns {Heading|null}
 */
function headingAt(doc, at) {
   let found = null;
   let shallow = null;
   for (const heading of doc.headings) {
      if (heading.start > at) break;
      found = heading;
      if (heading.level <= 2) shallow = heading;
   }
   return shallow || found;
}

/**
 * Body of one heading, until the next heading.
 * @param {Doc} doc
 * @param {Heading} heading
 * @returns {string}
 */
function headingBody(doc, heading) {
   const index = doc.headings.indexOf(heading);
   const next = doc.headings[index + 1];
   return doc.text.slice(heading.end, next ? next.start : doc.text.length);
}

/**
 * Find a heading by id, exact title, then part of the title.
 * @param {Doc} doc
 * @param {string} wanted
 * @returns {Heading|null}
 */
function findHeading(doc, wanted) {
   const clean = wanted.trim().toLowerCase();
   return (
      doc.headings.find((heading) => heading.id.toLowerCase() === clean) ||
      doc.headings.find((heading) => heading.title.toLowerCase() === clean) ||
      doc.headings.find((heading) => heading.title.toLowerCase().includes(clean)) ||
      null
   );
}

/**
 * Search lines in one page. Each hit keeps the nearest heading as its anchor.
 * @param {Doc} doc
 * @param {string} pageName
 * @param {string} needle
 * @returns {Hit[]}
 */
function searchPage(doc, pageName, needle) {
   const want = needle.toLowerCase();
   const hits = [];
   let offset = 0;
   for (const raw of doc.text.split('\n')) {
      const line = inline(raw);
      if (line && line.toLowerCase().includes(want)) {
         const heading = headingAt(doc, offset);
         hits.push({
            page: pageName,
            anchor: heading ? heading.id || heading.title : '',
            title: heading ? heading.title : doc.title,
            line: line.length > SNIPPET_MAX ? line.slice(0, SNIPPET_MAX) + '...' : line,
         });
      }
      offset += raw.length + 1;
   }
   return hits;
}

/**
 * Print the heading tree of one page.
 * @param {Doc} doc
 * @param {string} pageName
 * @param {Scope} scope
 * @returns {void}
 */
function printOutline(doc, pageName, scope) {
   const version = doc.version || scope.name;
   console.log('== ' + pageName + ' (' + version + ')  ' + DOC_BASE + scope.urlBase + encodeURIComponent(pageName));
   for (const heading of doc.headings) {
      const pad = '  '.repeat(Math.max(0, heading.level - 1));
      const id = heading.id && heading.id !== heading.title ? '  #' + heading.id : '';
      console.log(pad + heading.title + id);
   }
}

/**
 * Print one section and its subsections.
 * @param {Doc} doc
 * @param {string} pageName
 * @param {Scope} scope
 * @param {string} wanted
 * @returns {number} exit code
 */
function printSection(doc, pageName, scope, wanted) {
   const heading = findHeading(doc, wanted);
   if (!heading) {
      console.error('Section not found: ' + wanted);
      const near = doc.headings
         .filter((item) => item.title.toLowerCase().includes(wanted.toLowerCase().slice(0, 4)))
         .slice(0, 10);
      if (near.length) console.error('Try: ' + near.map((item) => item.title).join(', '));
      return 1;
   }

   const version = doc.version || scope.name;
   const anchor = heading.id || heading.title;
   console.log('== ' + pageName + ' — ' + heading.title + '  (' + version + ')');
   console.log('   ' + DOC_BASE + scope.urlBase + encodeURIComponent(pageName) + '#' + encodeURIComponent(anchor));
   console.log('');

   const start = doc.headings.indexOf(heading);
   for (let index = start; index < doc.headings.length; index++) {
      const current = doc.headings[index];
      if (index > start && current.level <= heading.level) break;
      const pad = '  '.repeat(Math.max(0, current.level - heading.level));
      if (index > start) console.log('\n' + pad + '# ' + current.title);
      for (const line of toLines(headingBody(doc, current))) console.log(pad + line);
   }
   return 0;
}

/* ---------- schema helpers ---------- */

/**
 * Cache file for one schema URL.
 * @param {string} url
 * @returns {string}
 */
function schemaFile(url) {
   const key = url.replace(SCHEMA_BASE, '').replace(/[?#].*$/, '').replace(/[^\w.-]+/g, '_');
   return path.join(SCHEMA_DIR, key);
}

/**
 * Read one schema file from the cache, or download it.
 * @param {string} url
 * @param {boolean} refresh
 * @returns {Promise<any>}
 */
async function loadSchemaUrl(url, refresh) {
   const file = schemaFile(url);
   if (!refresh && fs.existsSync(file)) {
      const saved = readJson(file);
      if (saved) return saved;
   }
   const raw = await fetchText(url);
   const data = JSON.parse(raw);
   fs.mkdirSync(SCHEMA_DIR, { recursive: true });
   fs.writeFileSync(file, JSON.stringify(data, null, 1));
   return data;
}

/**
 * Read one "#/a/b" pointer from a schema.
 * @param {any} root
 * @param {string} fragment
 * @returns {any}
 */
function pointer(root, fragment) {
   let node = root;
   for (const part of fragment.replace(/^\//, '').split('/')) {
      if (!part) continue;
      const key = decodeURIComponent(part).replace(/~1/g, '/').replace(/~0/g, '~');
      if (node == null) return null;
      node = node[key];
   }
   return node;
}

/**
 * Follow $ref, also when the reference has sibling keys.
 * @param {any} node
 * @param {string} baseUrl
 * @param {number} depth
 * @returns {Promise<{node: any, url: string}>}
 */
async function resolveNode(node, baseUrl, depth = 0) {
   if (!node || typeof node !== 'object' || depth > 12 || typeof node.$ref !== 'string') {
      return { node, url: baseUrl };
   }
   const [target, fragment] = node.$ref.split('#');
   const url = target ? new URL(target, baseUrl).href : baseUrl;
   const root = target ? await loadSchemaUrl(url, false) : null;
   const picked = root && fragment ? pointer(root, fragment) : root;
   const siblings = { ...node };
   delete siblings.$ref;
   if (!picked || typeof picked !== 'object') return { node: siblings, url };
   return resolveNode({ ...picked, ...siblings }, url, depth + 1);
}

/**
 * Walk a slash-separated path through a schema.
 * @param {any} root
 * @param {string} baseUrl
 * @param {string[]} segments
 * @returns {Promise<{node: any, url: string, at: string, available: string[]}|{error: string}>}
 */
async function walkSchema(root, baseUrl, segments) {
   let current = { node: root, url: baseUrl };
   for (const segment of segments) {
      current = await resolveNode(current.node, current.url);
      if (current.node && Array.isArray(current.node.items)) {
         current = await resolveNode(current.node.items[0], current.url);
      }
      if (current.node && current.node.items) {
         current = await resolveNode(current.node.items, current.url);
      }
      const properties = (current.node && current.node.properties) || {};
      const next = properties[segment];
      if (!next) {
         let available = Object.keys(properties);
         if (current.node && current.node.patternProperties) {
            available = available.concat(Object.keys(current.node.patternProperties));
         }
         return {
            error: 'Path not found at "' + segment + '"',
            at: segment,
            available: available.slice(0, 60),
         };
      }
      current = { node: next, url: current.url };
   }
   return { ...current, at: segments[segments.length - 1] || '', available: [] };
}

/**
 * A short type label for one schema node.
 * @param {any} node
 * @returns {string}
 */
function typeOf(node) {
   if (!node || typeof node !== 'object') return '?';
   if (node.$ref) return 'ref:' + node.$ref.split('/').pop().replace(/\.schema\.json$/, '');
   if (Array.isArray(node.type)) return node.type.join('|');
   if (node.type) return node.type;
   if (node.oneOf) return 'oneOf';
   if (node.anyOf) return 'anyOf';
   if (node.allOf) return 'allOf';
   if (node.enum) return 'enum';
   if (node.properties) return 'object';
   return '?';
}

/**
 * Resolve the alternatives of an anyOf or oneOf node.
 * @param {any} node
 * @param {string} baseUrl
 * @returns {Promise<{node: any, url: string}[]>}
 */
async function variantsOf(node, baseUrl) {
   const list = node && (node.anyOf || node.oneOf);
   if (!Array.isArray(list)) return [];
   const out = [];
   for (const item of list) {
      const resolved = await resolveNode(item, baseUrl);
      if (resolved.node) out.push(resolved);
   }
   return out;
}

/**
 * Print the properties of one schema node.
 * @param {any} node
 * @param {string} prefix
 * @returns {void}
 */
function printProperties(node, prefix = '  ') {
   const properties = (node && node.properties) || {};
   const required = new Set((node && node.required) || []);
   const names = Object.keys(properties);
   if (!names.length) {
      console.log(prefix + '(no properties)');
      return;
   }
   for (const name of names) {
      const child = properties[name];
      const marks = [];
      if (required.has(name)) marks.push('required');
      if (child.default !== undefined) marks.push('= ' + JSON.stringify(child.default));
      if (child.enum) marks.push('enum: ' + child.enum.slice(0, 10).join(', '));
      if (child.minimum !== undefined) marks.push('min ' + child.minimum);
      if (child.maximum !== undefined) marks.push('max ' + child.maximum);
      if (child.deprecated) marks.push('deprecated');
      const doc = child.description ? '  — ' + inline(String(child.description).split('\n')[0]) : '';
      console.log(prefix + name + '  ' + typeOf(child) + (marks.length ? '  [' + marks.join(', ') + ']' : '') + doc);
   }
}

/**
 * Build a JSON sample from a schema node. Follows refs and uses defaults.
 * @param {any} node
 * @param {string} baseUrl
 * @param {number} depth
 * @returns {Promise<any>}
 */
async function sampleOf(node, baseUrl, depth = 0) {
   if (!node || typeof node !== 'object' || depth > 5) return null;
   if (node.default !== undefined) return node.default;
   if (node.const !== undefined) return node.const;
   if (node.enum && node.enum.length) return node.enum[0];
   const resolved = await resolveNode(node, baseUrl);
   if (resolved.node !== node) return sampleOf(resolved.node, resolved.url, depth + 1);

   const type = Array.isArray(node.type) ? node.type.find((item) => item !== 'null') : node.type;
   if (node.oneOf || node.anyOf) {
      // A boolean alternative is common. Use the object alternative for a
      // useful sample when there is one.
      let pick = (node.oneOf || node.anyOf)[0];
      for (const item of node.oneOf || node.anyOf) {
         const resolved = await resolveNode(item, baseUrl);
         if (resolved.node && (resolved.node.properties || resolved.node.type === 'object')) {
            pick = item;
            break;
         }
      }
      return sampleOf(pick, baseUrl, depth + 1);
   }
   if (type === 'object' || node.properties) {
      const out = {};
      const properties = node.properties || {};
      for (const name of Object.keys(properties).slice(0, 24)) {
         out[name] = await sampleOf(properties[name], baseUrl, depth + 1);
      }
      return out;
   }
   if (type === 'array') return node.items ? [await sampleOf(node.items, baseUrl, depth + 1)] : [];
   if (type === 'integer' || type === 'number') return 0;
   if (type === 'boolean') return false;
   if (type === 'string') return '';
   return null;
}

/**
 * Print one schema node and its JSON sample.
 * @param {string} name
 * @param {string} schemaUrl
 * @param {any} node
 * @param {boolean} withSample
 * @param {string} pathText
 * @returns {Promise<number>}
 */
async function printSchemaNode(name, schemaUrl, node, withSample, pathText) {
   const resolved = await resolveNode(node, schemaUrl);
   const target = resolved.node || node;
   console.log('== ' + name + (pathText ? ' — ' + pathText : ''));
   if (target.title) console.log('   ' + target.title);
   console.log('   type: ' + typeOf(target));
   if (target.description) {
      for (const line of String(target.description).split('\n')) console.log('   ' + line);
   }
   if (target.enum) console.log('   enum: ' + target.enum.join(', '));
   if (target.default !== undefined) console.log('   default: ' + JSON.stringify(target.default));

   const required = target.required;
   if (Array.isArray(required) && required.length) console.log('   required: ' + required.join(', '));
   console.log('');

   const variants = await variantsOf(target, resolved.url);
   if (variants.length) {
      console.log('   variants: ' + variants.map((variant) => typeOf(variant.node)).join(', '));
      console.log('');
      variants.forEach((variant, index) => {
         if (!variant.node.properties) return;
         console.log('  variant ' + (index + 1) + ' (' + typeOf(variant.node) + '):');
         printProperties(variant.node);
         console.log('');
      });
      if (!variants.some((variant) => variant.node.properties)) printProperties(target);
   } else {
      printProperties(target);
   }

   if (withSample) {
      console.log('\nJSON sample:');
      console.log(JSON.stringify(await sampleOf(target, resolved.url), null, 2));
   }
   return 0;
}

/* ---------- cache and output ---------- */

/**
 * Size of a file in KB, or 0 when it does not exist.
 * @param {string} file
 * @returns {number}
 */
function sizeKb(file) {
   try {
      return fs.statSync(file).size / 1024;
   } catch {
      return 0;
   }
}

/**
 * Print the cache summary.
 * @returns {number} exit code
 */
function listCache() {
   if (!fs.existsSync(DATA_DIR)) {
      console.log('No cache yet: ' + DATA_DIR);
      return 0;
   }
   const manifest = readJson(path.join(DATA_DIR, 'manifest.json'));
   console.log('Docs cache: ' + DATA_DIR);
   if (manifest && manifest.versions) {
      const latest = latestVersion(manifest);
      console.log('  manifest: latest ' + latest + ', ' + sizeKb(path.join(DATA_DIR, 'manifest.json')).toFixed(1) + ' KB');
   } else {
      console.log('  manifest: not saved');
   }
   if (!fs.existsSync(DOC_DIR)) {
      console.log('  pages: none');
   } else {
      for (const folder of fs.readdirSync(DOC_DIR).sort()) {
         const dir = path.join(DOC_DIR, folder);
         const files = fs.readdirSync(dir).filter((name) => name.endsWith('.md')).sort();
         const total = files.reduce((sum, name) => sum + sizeKb(path.join(dir, name)), 0);
         console.log('  ' + folder + ': ' + files.length + ' page(s), ' + total.toFixed(1) + ' KB');
      }
   }
   const schemas = fs.existsSync(SCHEMA_DIR) ? fs.readdirSync(SCHEMA_DIR).filter((name) => name.endsWith('.json')) : [];
   console.log('  schemas: ' + schemas.length + ' file(s)');
   return 0;
}

/**
 * Read one long value flag.
 * @param {string[]} argv
 * @param {string} name
 * @returns {string|null}
 */
function valueOf(argv, name) {
   const prefix = '--' + name + '=';
   const hit = argv.find((arg) => arg.startsWith(prefix));
   return hit === undefined ? null : hit.slice(prefix.length);
}

/* ---------- main ---------- */

/**
 * Run the command line.
 * @param {string[]} argv
 * @returns {Promise<number>} exit code
 */
async function main(argv) {
   const has = (flag) => argv.includes(flag);

   if (has('--help')) {
      console.log(HELP);
      return 0;
   }
   if (has('--list')) return listCache();

   const limitText = valueOf(argv, 'limit');
   let limit = DEFAULT_LIMIT;
   if (limitText !== null) {
      limit = Number(limitText);
      if (!Number.isInteger(limit) || limit < 1) {
         console.error('Invalid --limit: use a whole number of 1 or more, got "' + limitText + '"');
         return 2;
      }
   }

   const refresh = has('--refresh');
   const json = has('--json');
   const manifest = await loadManifest(refresh);

   if (has('--versions')) {
      const en = manifest.versions.en;
      if (json) {
         console.log(JSON.stringify({ latest: latestVersion(manifest), versions: en }, null, 2));
         return 0;
      }
      let count = 0;
      console.log('== Game versions (' + latestVersion(manifest) + ' latest)');
      for (const major of Object.keys(en)) {
         const versions = Object.keys(en[major]).sort(compareVersions);
         count += versions.length;
         console.log('  ' + major + ': ' + versions.join(', '));
      }
      console.log('  ' + count + ' version(s)');
      return 0;
   }

   const scope = makeScope(manifest, { beta: has('--beta'), version: valueOf(argv, 'version') || '' });

   if (has('--files')) {
      if (json) {
         console.log(JSON.stringify({ scope: scope.name, files: scope.files }, null, 2));
         return 0;
      }
      console.log('== ' + scope.name + ' docs (' + scope.files.length + ' page(s))');
      for (const file of scope.files) console.log('  ' + file);
      return 0;
   }

   /* ---------- schema mode ---------- */

   if (has('--schemas')) {
      const catalog = await loadSchemaUrl(SCHEMA_CATALOG, refresh);
      const schemas = catalog.schemas || [];
      if (json) {
         console.log(JSON.stringify(schemas, null, 2));
         return 0;
      }
      console.log('== JSON schemas (' + schemas.length + ')');
      for (const schema of schemas) {
         console.log('  ' + schema.name + '  — ' + (schema.description || ''));
         console.log('    ' + (schema.fileMatch || []).join(', '));
      }
      return 0;
   }

   const schemaName = valueOf(argv, 'schema');
   if (schemaName !== null) {
      if (!schemaName) {
         console.error('--schema needs a name, for example "Block Behavior"');
         return 2;
      }
      const catalog = await loadSchemaUrl(SCHEMA_CATALOG, refresh);
      const schemas = catalog.schemas || [];
      const wanted = schemaName.toLowerCase();
      const found =
         schemas.find((schema) => schema.name.toLowerCase() === wanted) ||
         schemas.find((schema) => schema.name.toLowerCase().includes(wanted));
      if (!found) {
         console.error('Schema not found: ' + schemaName);
         console.error('Try: ' + schemas.map((schema) => schema.name).join(', '));
         return 1;
      }

      const schemaUrl = new URL(found.url, SCHEMA_BASE).href;
      const root = await loadSchemaUrl(schemaUrl, refresh);
      const pathText = valueOf(argv, 'path') || '';
      const segments = pathText.split('/').map((part) => part.trim()).filter(Boolean);
      const result = await walkSchema(root, schemaUrl, segments);

      if (result.error) {
         console.error(result.error + ' (schema: ' + found.name + ')');
         if (result.available && result.available.length) console.error('Available: ' + result.available.join(', '));
         return 1;
      }
      if (json) {
         console.log(JSON.stringify({ schema: found.name, url: schemaUrl, path: pathText, node: result.node }, null, 2));
         return 0;
      }
      console.log('   source: ' + schemaUrl);
      console.log('');
      return printSchemaNode(found.name, result.url, result.node, has('--sample'), pathText);
   }

   /* ---------- docs mode ---------- */

   const positional = argv.filter((arg) => !arg.startsWith('--'));
   const pageArg = valueOf(argv, 'page');
   const sectionArg = valueOf(argv, 'section');
   const searchArg = valueOf(argv, 'search');

   let pageName = pageArg ? matchPage(scope.files, pageArg) : null;
   if (pageArg && !pageName) {
      console.error('Page not found: ' + pageArg);
      console.error('Pages: ' + scope.files.join(', '));
      return 1;
   }
   if (!pageName && positional[0]) pageName = matchPage(scope.files, positional[0]);
   const searchText = searchArg !== null ? searchArg : pageName ? '' : positional[0] || '';

   if (searchArg === '') {
      console.error('--search needs text');
      return 2;
   }
   if (sectionArg === '') {
      console.error('--section needs a name');
      return 2;
   }

   if (searchText && !pageName) {
      const hits = [];
      const pages = scope.files;
      for (const page of pages) {
         const doc = parseDoc(await loadPage(scope, page, refresh));
         hits.push(...searchPage(doc, page, searchText));
      }
      const shown = hits.slice(0, limit);
      if (json) {
         console.log(JSON.stringify({ query: searchText, scope: scope.name, total: hits.length, hits: shown }, null, 2));
         return hits.length ? 0 : 1;
      }
      console.log('Search "' + searchText + '" — ' + hits.length + ' hit(s) in ' + scope.name);
      for (const hit of shown) {
         console.log('  ' + hit.page + (hit.anchor ? '#' + hit.anchor : '') + '  [' + hit.title + ']');
         console.log('    ' + hit.line);
      }
      if (!hits.length) {
         console.error('No match. Try a shorter word, or --page=Blocks.');
         return 1;
      }
      if (hits.length > limit) console.log('  showing first ' + limit + ' — use --limit=N for more');
      return 0;
   }

   if (!pageName) {
      if (json) {
         console.log(JSON.stringify({ scope: scope.name, pages: scope.files }, null, 2));
         return 0;
      }
      console.log('== ' + scope.name + ' docs (' + scope.files.length + ' page(s))');
      for (const page of scope.files) console.log('  ' + page);
      return 0;
   }

   const doc = parseDoc(await loadPage(scope, pageName, refresh));
   const section = sectionArg !== null ? sectionArg : positional[1] || '';

   if (section) {
      if (json) {
         const heading = findHeading(doc, section);
         if (!heading) {
            console.error('Section not found: ' + section);
            return 1;
         }
         const start = doc.headings.indexOf(heading);
         const lines = [];
         for (let index = start; index < doc.headings.length; index++) {
            const current = doc.headings[index];
            if (index > start && current.level <= heading.level) break;
            lines.push(...toLines(headingBody(doc, current)));
         }
         console.log(
            JSON.stringify(
               {
                  page: pageName,
                  version: doc.version || scope.name,
                  section: { title: heading.title, id: heading.id, level: heading.level },
                  lines,
               },
               null,
               2,
            ),
         );
         return 0;
      }
      return printSection(doc, pageName, scope, section);
   }

   if (json) {
      console.log(
         JSON.stringify(
            {
               page: pageName,
               title: doc.title,
               version: doc.version || scope.name,
               channel: doc.channel,
               url: DOC_BASE + scope.urlBase + encodeURIComponent(pageName),
               headings: doc.headings.map((heading) => ({
                  level: heading.level,
                  id: heading.id,
                  title: heading.title,
               })),
            },
            null,
            2,
         ),
      );
      return 0;
   }
   printOutline(doc, pageName, scope);
   return 0;
}

if (require.main === module) {
   main(process.argv.slice(2)).then(
      (code) => {
         process.exitCode = code;
      },
      (error) => {
         console.error('Error: ' + (error && error.message ? error.message : error));
         process.exitCode = 1;
      },
   );
}

module.exports = {
   decode,
   inline,
   toLines,
   stripMeta,
   parseDoc,
   findHeading,
   searchPage,
   matchPage,
   makeScope,
   latestVersion,
   findVersion,
   typeOf,
   sampleOf,
};
