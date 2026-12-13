// Read real API values from node_modules/@minecraft/*.
// The npm packages here ship only index.d.ts (types, no runnable JS),
// so this helper parses the enum values out of those files. No API
// value is invented in the mocks: same name + same value as the .d.ts.
//
// If node_modules is missing, `npm install --legacy-peer-deps` fixes it
// (see AGENTS.md section 9.2). This file fails with a clear message then.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)); // test/units/mock/
const ROOT = path.resolve(HERE, '..', '..', '..'); // project root
const MODULES_DIR = path.join(ROOT, 'node_modules', '@minecraft');

/**
 * Parse one `export enum Name { ... }` block from a .d.ts file.
 * @param {string} text full .d.ts text
 * @param {string} enumName e.g. "GameMode"
 * @returns {Record<string, string|number>} frozen values in file order
 */
function parseEnum(text, enumName) {
   const start = text.indexOf('export enum ' + enumName + ' ');
   if (start < 0) throw new Error('Enum ' + enumName + ' not found in node_modules/@minecraft/server/index.d.ts');
   const open = text.indexOf('{', start);
   const close = text.indexOf('\n}', open);
   if (open < 0 || close < 0) throw new Error('Enum ' + enumName + ' block not found');
   const body = text.slice(open + 1, close);
   const out = {};
   let auto = 0;
   for (const raw of body.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
      const m = line.match(/^([A-Za-z_]\w*)\s*(?:=\s*([^,]+))?,?\s*$/);
      if (!m) continue;
      const name = m[1];
      const value = (m[2] || '').trim();
      if (!value) out[name] = auto++;
      else if (/^-?\d+$/.test(value)) { out[name] = Number(value); auto = Number(value) + 1; }
      else if (/^'[^']*'$/.test(value) || /^"[^"]*"$/.test(value)) out[name] = value.slice(1, -1);
      else continue; // expression value (e.g. bit flags): skipped, see apicheck notes
   }
   return Object.freeze(out);
}

/**
 * Load every enum below from node_modules/@minecraft/server/index.d.ts.
 * @returns {Record<string, Readonly<Record<string, string|number>>>}
 */
export function loadServerEnums() {
   const file = path.join(MODULES_DIR, 'server', 'index.d.ts');
   if (!fs.existsSync(file)) throw new Error('Not found: ' + file + ' Run: npm install --legacy-peer-deps');
   const text = fs.readFileSync(file, 'utf8');
   const names = [
      'GameMode', 'Difficulty', 'InputPermissionCategory', 'CommandPermissionLevel',
      'CustomCommandStatus', 'DisplaySlotId', 'ObjectiveSortOrder', 'EntityDamageCause',
      'EquipmentSlot', 'ItemComponentTypes', 'BlockComponentTypes', 'EntityComponentTypes',
      'HudVisibility', 'HudElement', 'CustomCommandParamType', 'EasingType', 'PlayerWaypointsMode',
   ];
   const out = {};
   for (const n of names) out[n] = parseEnum(text, n);
   return out;
}

/**
 * Load FormCancelationReason from node_modules/@minecraft/server-ui/index.d.ts.
 * @returns {Readonly<Record<string, string>>}
 */
export function loadFormCancelationReason() {
   const file = path.join(MODULES_DIR, 'server-ui', 'index.d.ts');
   if (!fs.existsSync(file)) throw new Error('Not found: ' + file + ' Run: npm install --legacy-peer-deps');
   return parseEnum(fs.readFileSync(file, 'utf8'), 'FormCancelationReason');
}

/**
 * Names of the classes/functions the real @minecraft/server-admin exports,
 * from node_modules/@minecraft/server-admin/index.d.ts. The mock must
 * export exactly these (plus the test-only __test).
 * @returns {string[]}
 */
export function loadServerAdminExports() {
   const file = path.join(MODULES_DIR, 'server-admin', 'index.d.ts');
   if (!fs.existsSync(file)) throw new Error('Not found: ' + file + ' Run: npm install --legacy-peer-deps');
   const text = fs.readFileSync(file, 'utf8');
   const names = new Set();
   for (const m of text.matchAll(/export (?:declare )?(?:function|const|class) (\w+)/g)) names.add(m[1]);
   return [...names].sort();
}

/** Package version from node_modules/@minecraft/server/package.json. */
export function loadServerVersion() {
   const file = path.join(MODULES_DIR, 'server', 'package.json');
   return JSON.parse(fs.readFileSync(file, 'utf8')).version;
}
