// Checks recipe item identifiers against items/blocks declared in this world.
// Vanilla ids (minecraft:) are collected from @minecraft/vanilla-data when installed,
// otherwise only ids referenced by recipes are trusted as vanilla (no false failures
// for the huge vanilla set). Custom ids must resolve to a declared item/block.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bpDir = path.join(root, 'behavior_packs');

function walk(dir, exts) {
   const out = [];
   if (!fs.existsSync(dir)) return out;
   for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...walk(p, exts));
      else if (exts.includes(path.extname(e.name))) out.push(p);
   }
   return out;
}
function readJson(p) {
   try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}
function declaredIds() {
   const ids = new Set();
   for (const f of walk(bpDir, ['.json'])) {
      const j = readJson(f);
      if (!j || typeof j !== 'object') continue;
      for (const key of Object.keys(j)) {
         if (key === 'minecraft:item' || key === 'minecraft:block') {
            const id = j[key]?.description?.identifier;
            if (typeof id === 'string') ids.add(id);
         }
      }
   }
   return ids;
}
function vanillaIds() {
   const ids = new Set();
   try {
      const vd = path.join(root, 'node_modules', '@minecraft', 'vanilla-data');
      if (!fs.existsSync(vd)) return ids;
      const files = walk(vd, ['.json']);
      for (const f of files) {
         const j = readJson(f);
         if (!j || typeof j !== 'object') continue;
         const stack = [j];
         while (stack.length) {
            const v = stack.pop();
            if (typeof v === 'string' && v.startsWith('minecraft:')) ids.add(v);
            else if (v && typeof v === 'object') stack.push(...Object.values(v));
         }
      }
   } catch { /* vanilla set optional */ }
   return ids;
}

const declared = declaredIds();
const vanilla = vanillaIds();
const problems = [];
let checked = 0;

function checkId(id, file) {
   if (typeof id !== 'string' || !id.includes(':')) return;
   checked++;
   if (id.startsWith('minecraft:')) {
      if (vanilla.size && !vanilla.has(id)) problems.push(`${file}: unknown vanilla id ${id}`);
      return;
   }
   if (!declared.has(id)) problems.push(`${file}: unknown custom id ${id}`);
}

function scan(node, file) {
   if (!node || typeof node !== 'object') return;
   if (Array.isArray(node)) { node.forEach((n) => scan(n, file)); return; }
   for (const [k, v] of Object.entries(node)) {
      // Recipe's own description.identifier is the recipe id, not an item id. Only check item fields.
      if (k === 'item' && typeof v === 'string') checkId(v, file);
      else if (k === 'description') continue;
      else scan(v, file);
   }
}

for (const f of walk(bpDir, ['.json'])) {
   const rel = path.relative(root, f).split(path.sep).join('/');
   if (!rel.includes('/recipes/')) continue;
   const j = readJson(f);
   if (!j) { problems.push(`${rel}: invalid JSON`); continue; }
   scan(j, rel);
}

if (problems.length) {
   console.error(`Recipe check failed: ${problems.length} problem(s), ${checked} ids checked, ${declared.size} declared, ${vanilla.size} vanilla known.`);
   for (const p of problems.slice(0, 100)) console.error('  ' + p);
   process.exit(1);
}
console.log(`Recipe check ok: ${checked} ids, ${declared.size} declared custom ids, ${vanilla.size} vanilla ids known.`);
