# Design — ถาม ChatGPT เรื่องรองรับ 50 คน (Javascript For Bedrock BP)

วันที่: 2026-12-13
สถานะ: อนุมัติแล้ว (ผู้ใช้เลือกวิธี A)

## เป้าหมาย

ปรับ `behavior_packs/Javascript For Bedrock BP` ให้รองรับ 50 คนได้ดีขึ้น
พิสูจน์ผลด้วยเครื่องมือในโปรเจกต์นี้ ไม่ใช่คำแนะนำลอย ๆ จาก ChatGPT

## สิ่งที่ตรวจพบก่อนออกแบบ

- แพ็กหลักมี 229 ไฟล์ JS (563.5 KB) — ส่งทั้งแพ็กให้ ChatGPT เว็บไม่ได้ผล
  ต้องส่งเฉพาะจุดร้อนที่ทำงานทุกติ๊ก
- งานทุกติ๊กอยู่ที่ `scripts/router/System.RunInterval.js:14-23`:
  `processJobs` และ `processVeinJobs` ทุก 1 ติ๊ก, cinematic scheduler ทุก 2,
  flashlight ทุก 4, `magnetTick` ตาม `MagnetConfig.TICK_SPEED`
- `scripts/events/registry.js:39-48` — `Registry.getPlayers()` คัดลอก array
  และเรียก `pcheck` ทุก entry ทุกครั้งที่เรียก
- `scripts/shared/cache.js` มี cache ต่อติ๊กแล้ว (`_ensureTick`) เช่น
  `getPlayers`, dynamic property, `isValid`
- ระบบไม้และแร่มีงบเวลาแยกตัวแล้ว (SOFTWAREDESIGN): treeCapitator 2 ms,
  veinMiner 3 ms, สแกนเส้นแร่แบ่งทำ 1 ms ต่อส่วน
- มี bench ใต้ mock สำหรับ 1/5/16/40/60 คนแล้ว
  (`test/units/Javascript For Bedrock BP/scripts/perf.bench.test.js:63-67`)
  แต่ยังไม่มีฉาก 50 คนตรง ๆ
- ตัวเลข bench/leak/report เป็นเวลา Node ใต้ mock เท่านั้น
  ห้ามอ้างเป็น TPS/CPU/RAM ในเกม การพิสูจน์ในเกมจริงต้องใช้
  `behavior_packs/IngameQA BP` บน BDS กับคนจริง

## วิธีที่เลือก (A): Prompt .md + Edge

ทางเลือกที่พิจารณาและไม่เลือก:

| ทางเลือก | ข้อดี | ข้อเสีย | ผล |
|---|---|---|---|
| A. Prompt .md + Edge (เลือก) | ไม่ต้อง API key, ทำซ้ำได้, โค้ดยังอยู่ในเครื่อง | ต้องมีขั้นวางข้อความเข้า ChatGPT เอง | เลือก |
| B. อัปโหลด zip ทั้งแพ็ก | ChatGPT เห็นโค้ดครบ | ไฟล์ใหญ่ ถูกตัดทิ้ง/อ่านไม่ครบ, UI อัปโหลดเปราะ | ไม่เลือก |
| C. OpenAI API key | อัตโนมัติทั้งหมด | ต้องมี key เสียเงิน, ไม่ใช้ login chatgpt.com | ไม่เลือก |

## งานที่จะทำ

### ขั้น 1 — เครื่องมือสร้าง prompt

ไฟล์ใหม่ `test/chatgpt-50p.js` (CommonJS ไม่มี dependency ใหม่ ตามแบบ
เครื่องมืออื่นใน `test/`):

- รัน `node test/chatgpt-50p.js` สร้าง `test/chatgpt-50p-prompt.md`
- เนื้อหาของไฟล์ prompt:
  - บริบทแพ็กสั้น ๆ: manifest dependency (`@minecraft/server 2.13.0-beta`),
    โครง `main.js` → router → module, กฎ `pcheck` ก่อนใช้ player,
    ใช้ `shared/cache.js` สำหรับ API ซ้ำในติ๊กเดียว
  - โค้ดจุดร้อนแบบเต็มไฟล์: `scripts/events/interval.js`,
    `scripts/events/registry.js`, `scripts/shared/cache.js`,
    `scripts/router/System.RunInterval.js`, `scripts/shared/jobQueue.js`
  - รายการไฟล์โมดูลที่ทำงานเป็นรอบ (poller/runner/puller/processor)
    พร้อมรอบติ๊กและงบ ms ที่ทราบแล้ว
  - คำสั่งให้รัน bench ก่อนส่งถาม และช่องวางผล bench ล่าสุด
  - คำถามหลัก: ปรับอย่างไรให้รองรับ 50 คน โดยให้ตอบเป็น P0/P1
    แต่ละข้อระบุไฟล์:บรรทัด, วิธีแก้, ผลที่คาด, ความเสี่ยง,
    และวิธีพิสูจน์ใต้ mock กับในเกมจริง
  - ข้อห้ามให้ ChatGPT: ห้ามอ้างเลข mock เป็น TPS, ห้ามเสนอ API ที่ไม่มี
    ใน `@minecraft/server 2.13.0-beta`, ห้ามแก้พฤติกรรมเกมที่มองไม่เห็น
    จากโค้ดที่ให้
- ตัวเลือก: `--out=PATH` เปลี่ยนไฟล์ปลายทาง, `--help`

### ขั้น 2 — ถามใน Edge (chatgpt.com)

- เปิด `https://chatgpt.com/` ใน Edge หลัง login ด้วยบัญชีของผู้ใช้
- วางเนื้อหา `test/chatgpt-50p-prompt.md` ทั้งไฟล์เป็นข้อความถาม
  (ถ้าใช้ผ่าน browser tool ได้ ให้ทำผ่านหน้านั้น ห้ามส่งข้อความลับใด ๆ —
  โค้ดนี้เป็นโค้ดของผู้ใช้เองจึงส่งได้)
- บันทึกคำตอบลง `test/chatgpt-50p-answer.md` โครง:
  - สรุปคำตอบ 5 บรรทัด
  - ข้อเสนอ P0/P1 (คัดลอกตามไฟล์:บรรทัดที่ ChatGPT อ้าง)
  - ข้อเสนอที่คัดออกและเหตุผล (ขัด API จริง, เสี่ยงพัง, ไม่คุ้ม)
  - ขั้นตอนตรวจหลังแก้แต่ละข้อ

### ขั้น 3 — ปรับโค้ดให้รองรับ 50 คน

- พิจารณาเฉพาะข้อเสนอที่ผ่านการตรวจกับโค้ดและ API จริงในโปรเจกต์
  (`npm run check` ต้องไม่เจอชื่อ API ผิด)
-  candidate ที่เห็นชัดจากโค้ดปัจจุบัน ให้ยืนยันอีกครั้งกับคำตอบ:
  - เพิ่มฉาก bench 50 คนใน `perf.bench.test.js` (ปัจจุบันมี 40/60 ไม่มี 50)
  - ลดงานซ้ำต่อติ๊กของ `Registry.getPlayers()` เช่น snapshot ต่อติ๊ก
    แทนการคัดลอก+`pcheck` ทุกรายทุกครั้งที่เรียก
  - งานรอบติ๊กควรแบ่งกระจาย tick offset ไม่ให้ชนกันทุกติ๊ก
- ถ้าแก้ `shared/cache.js` หรือ `shared/player.js` ในแพ็กหลัก
  ต้อง copy ไป `Economy-Addon` ให้เหมือนเดิมทุกไบต์ทันที
  (กฎโปรเจกต์: แพ็กแยกกัน import ข้ามไม่ได้, มี test ตรวจอยู่)
- ตรวจทุกครั้งก่อนส่งงาน:
  - `npm run check`
  - `npm test` (เฉพาะไฟล์ที่แก้ เก็บผลด้วย `--record` เมื่อส่งมอบ)
  - `npm run bench`
  - `npm run leakcheck`
  - `npm run mirror` ถ้าแตะโครง `test/units/`
- ห้ามอ้างผล test ที่ไม่ได้รันจริง และห้ามอ้าง TPS ในเกมจากเลข mock

### ขั้น 4 — พิสูจน์ในเกมจริง (นอกขอบเขตอัตโนมัติ)

- เปิด `IngameQA BP` แยกบน BDS แล้วทำ `!qa start` ต้องใช้คนจริง
  ขั้นตอนอยู่ใน `behavior_packs/IngameQA BP/README.md`
- งานนี้ไม่รวมการเปิดเซิร์ฟเวอร์จริง เป็นข้อจำกัดที่ต้องแจ้งผู้ใช้

## ข้อจำกัดและเงื่อนไข

- Edge/browse ต้องเชื่อมได้และ login chatgpt.com ด้วยบัญชีของผู้ใช้
  (ล็อกอิน/2FA ผู้ใช้ทำเอง) ณ เวลาเริ่มงาน browse ยัง `paired-offline`
- ChatGPT เว็บไม่มี API ให้เครื่องมือเรียกอัตโนมัติโดยไม่ใช้ key
  ขั้นส่งถามจึงเป็นกึ่งอัตโนมัติโดยตั้งใจ (วิธี A)
- ไม่แตะ `db/`, ไม่แก้ไฟล์ obfuscated ของ ArmoredElytras,
  ไม่เพิ่ม `world.afterEvents.subscribe` ใหม่ใน `main.js`

## เกณฑ์เสร็จขั้นแรก

1. `node test/chatgpt-50p.js` รันผ่านและได้ `test/chatgpt-50p-prompt.md`
2. ไฟล์ prompt มีโค้ดจุดร้อนครบ 5 ไฟล์และคำถาม P0/P1 ชัดเจน
3. มีไฟล์เปล่า `test/chatgpt-50p-answer.md` พร้อมโครงรอคำตอบ
