#!/usr/bin/env node
'use strict';

/**
 * @file Build the ChatGPT prompt for the "support 50 players" question.
 *
 *   node test/chatgpt-50p.js                    writes test/chatgpt-50p-prompt.md
 *   node test/chatgpt-50p.js --out=PATH         writes to PATH instead
 *   node test/chatgpt-50p.js --help             print usage, write nothing
 *
 * The prompt bundles the hot per-tick files of the main pack (interval loop,
 * registry, cache, job queue, run-interval registrations) plus the questions
 * to ask. It does not run bench itself and never touches
 * test/chatgpt-50p-answer.md. Output is deterministic: re-running produces
 * the identical file (no timestamp).
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_OUT = path.join(__dirname, 'chatgpt-50p-prompt.md');

// Hot files, in the order they appear in the prompt. All are read fully
// before anything is written, so a missing file fails without a partial
// prompt.
const HOT_FILES = [
   'behavior_packs/Javascript For Bedrock BP/scripts/events/interval.js',
   'behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js',
   'behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js',
   'behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js',
   'behavior_packs/Javascript For Bedrock BP/scripts/router/System.RunInterval.js',
];

function outPathArg() {
   const hit = process.argv.find((a) => a.startsWith('--out='));
   return hit ? hit.slice('--out='.length) : DEFAULT_OUT;
}

function buildPrompt(sources) {
   const lines = [];
   lines.push('# คำถาม: ปรับ Minecraft Bedrock addon ให้รองรับ 50 คนแบบนิ่งได้อย่างไร');
   lines.push('');
   lines.push('ตอบเป็นภาษาไทย โค้ดทั้งหมดอยู่ด้านล่าง เป็นแพ็กสคริปต์หลักของเซิร์ฟเวอร์เดียวกัน');
   lines.push('');
   lines.push('## บริบทแพ็ก');
   lines.push('');
   lines.push('- Engine: Minecraft Bedrock 1.26.70 (`min_engine_version` [1, 26, 70])');
   lines.push('- API: `@minecraft/server 2.13.0-beta`, `@minecraft/server-ui 2.5.0-beta`, `@minecraft/server-admin 1.0.0-beta` (server-admin ใช้ได้เฉพาะ BDS)');
   lines.push('- โครงแพ็ก: `scripts/main.js` import router ทุกตัว, router ลงทะเบียน handler กับ pub/sub กลางใน `events/` แล้วเรียกฟีเจอร์ใน `module/` หรือ `plugin/`');
   lines.push('- กฎบังคับในโค้ด: ตรวจผู้เล่นด้วย `pcheck(player)` ก่อนใช้งานเสมอ และเรียก API ซ้ำในติ๊กเดียวกันให้ผ่าน `shared/cache.js` (cache ต่อติ๊ก)');
   lines.push('- งานไม้/แร่มีงบเวลาแยกตัวอยู่แล้ว: treeCapitator 2 ms, veinMiner 3 ms, ตัวสแกนเส้นแร่แบ่งทำ 1 ms ต่อส่วน');
   lines.push('- เซิร์ฟเวอร์เป้าหมาย: BDS ผู้เล่นออนไลน์พร้อมกัน 50 คน');
   lines.push('');
   lines.push('## โค้ดจุดร้อน');
   lines.push('');
   lines.push('ไฟล์ข้างล่างนี้คือไฟล์ที่ทำงานทุกติ๊กหรือถูกเรียกวนซ้ำต่อผู้เล่นมากที่สุด:');
   lines.push('');
   for (const { rel, code } of sources) {
      lines.push('### ' + rel);
      lines.push('');
      lines.push('```js');
      lines.push(code.replace(/\n$/, ''));
      lines.push('```');
      lines.push('');
   }
   lines.push('## ผล bench ล่าสุด');
   lines.push('');
   lines.push('วัดด้วย `npm run bench` ในโปรเจกต์นี้ (เวลา Node ใต้ mock เท่านั้น ใช้เทียบกันเองระหว่างเวอร์ชัน)');
   lines.push('');
   lines.push('<!-- BENCH OUTPUT: วางผลตรงนี้ -->');
   lines.push('(ยังไม่ได้วางผล — รัน `npm run bench` แล้ววางตารางผลระหว่าง marker สองเส้นนี้ก่อนส่งถาม)');
   lines.push('<!-- /BENCH OUTPUT -->');
   lines.push('');
   lines.push('## คำถาม: รองรับ 50 คน');
   lines.push('');
   lines.push('แพ็กนี้ต้องนิ่งเมื่อมีผู้เล่นพร้อมกัน 50 คน ช่วยตอบคำถามเหล่านี้โดยอ้างไฟล์และบรรทัดจากโค้ดด้านบนเท่านั้น:');
   lines.push('');
   lines.push('1. งานต่อติ๊กที่ยังวนผู้เล่นทุกคนหรือวนซ้ำหลายรอบต่อติ๊กมีจุดไหนบ้าง ลดจำนวนรอบเหล่านี้ได้อย่างไรโดยไม่เปลี่ยนพฤติกรรมเกม');
   lines.push('2. งานรอบติ๊กหลายตัวชนกันในติ๊กเดียวกันไหม (ดูตารางรอบติ๊กใน `router/System.RunInterval.js`) ควรกระจาย offset อย่างไร และมีงานตัวไหนย้ายไปรอบที่ถี่น้อยลงได้โดยผู้ใช้ไม่รู้สึก');
   lines.push('3. การคัดลอกรายชื่อผู้เล่น (`Registry.getPlayers()`) และการตรวจ `isValid` ซ้ำทุกครั้งที่เรียกในติ๊กเดียวกัน ควรทำ snapshot ต่อติ๊กในลักษณะใดจึงปลอดภัย (caller บางตัวเก็บผลไว้ใช้นาน)');
   lines.push('4. โค้ดส่วนไหนที่ broadcast/form/runCommand ต่อผู้เล่นทีละคนซึ่งจะหนักขึ้นแบบเส้นตรงที่ 50 คน ควรเปลี่ยนวิธีส่งอย่างไร');
   lines.push('5. คิวงานไม้/แร่ (`shared/jobQueue.js` และงบ ms ของแต่ละโมดูล) จะโตอย่างไรเมื่อ 50 คนขุดพร้อมกัน มีจุดที่งานค้างหรือขาด timeout cleanup ไหม');
   lines.push('6. นอกจากจุดในโค้ดด้านบน ยังมีจุดคอขวดเชิงสถาปัตยกรรมอื่นในแพ็กนี้ที่ควรระวังเมื่อเพิ่มเป็น 50 คนหรือไม่ (ระบุว่าเป็นข้อสันนิษฐานที่ตรวจจากโค้ดนี้ไม่ได้ ถ้าไม่มีโค้ดส่วนนั้นให้)');
   lines.push('');
   lines.push('รูปแบบคำตอบที่ต้องการ: แยกข้อเสนอเป็น P0 (ควรทำก่อน) และ P1 (ทำทีหลัง) ทุกข้อต้องระบุ');
   lines.push('');
   lines.push('- ไฟล์:บรรทัดที่แก้ (อ้างบรรทัดจริงจากโค้ดด้านบน)');
   lines.push('- วิธีแก้แบบสั้นแต่ทำตามได้ทันที');
   lines.push('- ผลที่คาดเมื่อผู้เล่น 50 คน (เชิงปริมาณถ้าประเมินได้ พร้อมสมมติฐาน)');
   lines.push('- ความเสี่ยงและพฤติกรรมเกมที่อาจเปลี่ยน');
   lines.push('- วิธีตรวจใต้ mock ในโปรเจกต์นี้ (ชื่อไฟล์ test หรือคำสั่ง bench ที่เกี่ยวข้อง)');
   lines.push('');
   lines.push('## ข้อห้าม');
   lines.push('');
   lines.push('- ห้ามอ้างเลข mock เป็น TPS: ตัวเลข bench ในโปรเจกต์นี้เป็นเวลา Node ใต้ mock ใช้เทียบกันเองเท่านั้น');
   lines.push('- ห้ามเสนอ API ที่ไม่มีใน `@minecraft/server 2.13.0-beta` ให้ตรวจชื่อจากโค้ดด้านบนเป็นหลัก');
   lines.push('- ห้ามเสนอให้เพิ่มการสมัครรับ event นอก router กลางของแพ็ก');
   lines.push('- ห้ามสร้างตัวช่วยเช็คสิทธิ์ผู้ดูแลซ้ำนอก `shared/player.js`');
   lines.push('- ถ้าข้อมูลไม่พอให้ตอบตรง ๆ ว่าขาดข้อมูลส่วนไหน ห้ามเดาบรรทัดโค้ดที่ไม่ได้ให้มา');
   lines.push('');
   return lines.join('\n');
}

function main() {
   if (process.argv.includes('--help')) {
      console.log('Usage: node test/chatgpt-50p.js [--out=PATH]');
      console.log('Writes test/chatgpt-50p-prompt.md (or PATH with --out=).');
      return 0;
   }

   const sources = [];
   try {
      for (const rel of HOT_FILES) {
         sources.push({ rel, code: fs.readFileSync(path.join(ROOT, rel), 'utf8') });
      }
   } catch (err) {
      console.error('chatgpt-50p: cannot read hot file: ' + err.message);
      return 1;
   }

   const out = outPathArg();
   const answerPath = path.join(__dirname, 'chatgpt-50p-answer.md');
   if (path.resolve(out) === answerPath) {
      console.error('chatgpt-50p: refusing to overwrite test/chatgpt-50p-answer.md');
      return 1;
   }
   fs.writeFileSync(out, buildPrompt(sources));
   console.log('OK: wrote ' + path.relative(ROOT, path.resolve(out)).split(path.sep).join('/'));
   return 0;
}

process.exit(main());
