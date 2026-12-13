// Load test: import every script under behavior_packs/*/scripts/ once.
// This only proves a module loads under the mocks in test/units/mock/.
// It does NOT prove the values it exports are right; real checks live in
// the hand-written *.test.js files next to the pack folders.
// One test() per file, so a failing import names the file in the output.
//
// Run with: node test/unit.js imports

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)); // test/units/
const PACKS_DIR = path.resolve(HERE, '..', '..', 'behavior_packs');

/**
 * List every .js file under one folder, sorted.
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
         if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (entry.name.endsWith('.js')) found.push(full);
      }
   }
   return found.sort();
}

/** @type {string[]} */
const packs = [];
try {
   for (const entry of fs.readdirSync(PACKS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const scripts = path.join(PACKS_DIR, entry.name, 'scripts');
      if (fs.existsSync(scripts)) packs.push(scripts);
   }
} catch {
   // No behavior_packs/ folder: the assertion below fails with a clear name.
}
packs.sort();

const files = packs.flatMap((dir) => listScripts(dir));

test('behavior_packs/*/scripts has script files', () => {
   assert.ok(files.length > 0, 'no .js files found under ' + PACKS_DIR);
});

for (const file of files) {
   const rel = path.relative(PACKS_DIR, file).split(path.sep).join('/');
   test(rel + ' loads', async () => {
      const mod = await import(pathToFileURL(file).href);
      assert.ok(mod && typeof mod === 'object', rel + ' did not load as a module');
   });
}
