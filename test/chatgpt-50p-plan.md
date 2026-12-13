# แผนปรับรองรับ 50 คนผ่าน ChatGPT (Javascript For Bedrock BP) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** สร้างเครื่องมือใน `test/` ที่รวมโค้ดจุดร้อนของแพ็กหลักเป็น prompt `.md` สำหรับถาม ChatGPT เรื่องรองรับ 50 คน บันทึกและคัดกรองคำตอบ แล้วแก้เฉพาะจุดที่พิสูจน์ได้ในโปรเจกต์นี้

**Architecture:** เครื่องมือ `test/chatgpt-50p.js` อ่านไฟล์จุดร้อน 5 ไฟล์แบบ deterministic แล้วเขียน `test/chatgpt-50p-prompt.md` (ไม่รัน bench เอง, ไม่ยุ่ง browser) ผู้ใช้/Agent วาง prompt ใน chatgpt.com บน Edge แล้วเก็บคำตอบดิบลง `test/chatgpt-50p-answer.md` จากนั้นคัดกรองทุกข้อกับโค้ดและ API จริงก่อนแก้ และการแก้ทุกข้อต้องผ่าน unit test เดิม/ใหม่และ bench `players-50`

**Tech Stack:** Node.js CommonJS ไม่มี dependency ใหม่ (แบบเดียวกับ `test/bench.js`), Minecraft Bedrock Script API `@minecraft/server 2.13.0-beta`, เครื่องมือตรวจของโปรเจกต์ `npm run check` / `npm test` / `npm run bench` / `npm run leakcheck`

**Spec:** `test/chatgpt-50p-design.md`

## Global Constraints

- Engine `min_engine_version` = `[1, 26, 70]`; dependencies ของแพ็กหลัก: `@minecraft/server 2.13.0-beta`, `@minecraft/server-ui 2.5.0-beta`, `@minecraft/server-admin 1.0.0-beta` (ใช้ได้เฉพาะ BDS)
- ไฟล์ใน `test/*.js` เป็น CommonJS ห้ามเพิ่ม `"type": "module"` และห้ามเพิ่ม dependency ใหม่ใน `package.json`
- โค้ดในแพ็ก: ES module, ตรวจผู้เล่นด้วย `pcheck(player)` จาก `shared/player.js` ก่อนใช้, API ซ้ำในติ๊กเดียวให้ใช้ `shared/cache.js`, ห้ามเพิ่ม `world.afterEvents.subscribe` ใน `main.js`
- `isAdmin` มีที่เดียวใน `shared/player.js` ของแต่ละแพ็ก (tag `admin` หรือ `owner`) — ข้อเสนอ ChatGPT ที่สร้างตัวช่วยซ้ำให้คัดออก
- `shared/cache.js` และ `shared/player.js` ของ Economy-Addon ต้องเหมือนแพ็กหลักทุกไบต์ แก้ไฟล์หนึ่งให้ copy ไปอีกไฟล์ทันทีในขั้นเดียวกัน
- ตัวเลขจาก `test/bench.js`/`leakcheck.js`/`report.js` เป็นเวลา Node ใต้ mock เท่านั้น ห้ามอ้างเป็น TPS/CPU/RAM ในเกม และห้ามอ้างผล test ที่ไม่ได้รันจริง
- ห้ามแตะ `db/`, ห้ามแก้สคริปต์ obfuscated ใน `ArmoredElytras (Addon)/scripts/elytra/`

## Review Focus

- Prompt ขาดไฟล์จุดร้อนไฟล์ใดไฟล์หนึ่ง → ChatGPT ตอบโดยไม่เห็นลูปจริง (Task 1 ตรวจหัวข้อครบ 5 ไฟล์)
- ข้อความที่วางในช่อง ChatGPT ถูกตัด → คำตอบขาดบริบทกลางทาง (Task 3 เทียบความยาวและมี fallback แบ่ง 2 ข้อความ)
- ChatGPT เสนอ API ที่ไม่มีใน `2.13.0-beta` หรือสร้าง `isAdmin` ซ้ำ → ใช้ไม่ได้/ชนกฎโปรเจกต์ (Task 4 คัดออก, Task 6 `npm run check` ยืนยัน)
- การทำ snapshot ผู้เล่นแบบคืน array ตัวเดิมที่ถูกแก้ภายหลัง → caller ที่เก็บผลไว้เห็นข้อมูลเปลี่ยน (Task 5 เขียน test ปักพฤติกรรมเดิมก่อนแก้ทุกข้อ)
- แก้ `shared/cache.js` ข้างเดียวแล้ว Economy copy ไม่ตรง → test ตรวจไบต์พัง (Task 5 copy ทันที, Task 6 รัน test แพ็ก Economy)

---

### Task 1: เครื่องมือสร้าง prompt + ไฟล์คำตอบโครงเปล่า

**Files:**
- Create: `test/chatgpt-50p.js`
- Create: `test/chatgpt-50p-answer.md` (โครงเปล่า เขียนครั้งนี้ งานขั้นอื่นเติมทีหลัง)
- Create: `test/chatgpt-50p-prompt.md` (ไฟล์ที่เครื่องมือสร้าง, commit เก็บไว้)

**Interfaces:**
- Consumes: ไฟล์จุดร้อน 5 ไฟล์ในแพ็ก:
  `behavior_packs/Javascript For Bedrock BP/scripts/events/interval.js`,
  `.../scripts/events/registry.js`, `.../scripts/shared/cache.js`,
  `.../scripts/shared/jobQueue.js`, `.../scripts/router/System.RunInterval.js`
- Produces: CLI `node test/chatgpt-50p.js [--out=PATH] [--help]` และไฟล์ prompt ที่มีหัวข้อเรียงตามนี้เป๊ะ:
  `## บริบทแพ็ก`, `## โค้ดจุดร้อน`, `### <relative path>` ต่อไฟล์ (5 หัวข้อ), `## ผล bench ล่าสุด`, `## คำถาม: รองรับ 50 คน`, `## ข้อห้าม`
  Task 3 ใช้ไฟล์นี้ทั้งไฟล์เป็นข้อความถาม, Task 4 อ่าน `test/chatgpt-50p-answer.md`

- [ ] **Step 1: ยืนยันว่ายังไม่มีเครื่องมือ**

Run: `node test/chatgpt-50p.js`
Expected: FAIL — `Cannot find module` (ไฟล์ยังไม่มี)

- [ ] **Step 2: เขียน `test/chatgpt-50p.js`**

รูปแบบเดียวกับ `test/bench.js` (`#!/usr/bin/env node`, `'use strict'`, อ่าน argv เอง):
- ไม่มี flag: อ่านไฟล์จุดร้อน 5 ไฟล์ข้างบนทั้งไฟล์, เขียน `test/chatgpt-50p-prompt.md` แล้วพิมพ์ `OK: wrote ...`
- `--out=PATH`: เขียนไป path นั้นแทน
- `--help`: พิมพ์ usage แล้วจบ ไม่เขียนไฟล์
- อ่านไฟล์ครบ 5 ไฟล์ก่อนแล้วค่อยเขียน (ไฟล์หายไฟล์ใดไฟล์หนึ่ง → `console.error` + exit 1 ไม่เขียนไฟล์ครึ่ง ๆ)
- ห้ามมี timestamp วันที่รันในไฟล์ผลลัพธ์ (รันซ้ำต้องได้ไฟล์เดิมเป๊ะ)
- ห้ามรันคำสั่งอื่น, ห้ามแตะไฟล์อื่น, ห้ามเขียนทับ `test/chatgpt-50p-answer.md`
- ส่วน `## บริบทแพ็ก` ระบุ: engine 1.26.70, `@minecraft/server 2.13.0-beta`, โครง `main.js` → router → module/plugin, กฎ `pcheck` ก่อนใช้ player, ใช้ `cache.js` สำหรับ API ซ้ำในติ๊กเดียว, โมดูลไม้/แร่มีงบเวลา treeCapitator 2 ms / veinMiner 3 ms / สแกน 1 ms
- ส่วน `## ผล bench ล่าสุด` มีคำสั่ง `npm run bench` และบล็อกว่างระหว่าง marker `<!-- BENCH OUTPUT: วางผลตรงนี้ -->` ให้ผู้ใช้วางผลจริงก่อนส่งถาม
- ส่วน `## คำถาม: รองรับ 50 คน` ตั้งคำถามเจาะจง 6 เรื่อง: งานต่อติ๊กที่วนผู้เล่นทุกคน, งานที่ชนกันทุกติ๊ก, การคัดลอก/`isValid` ซ้ำ, broadcast/form/runCommand ต่อผู้เล่น, การเติบโตของ queue งานไม้/แร่ที่ 50 คน, และวิธีลดงานโดยไม่เปลี่ยนพฤติกรรมเกม — ให้ตอบแบบ P0/P1 แต่ละข้อระบุไฟล์:บรรทัด, วิธีแก้, ผลที่คาด, ความเสี่ยง, วิธีตรวจใต้ mock
- ส่วน `## ข้อห้าม` มีข้อความ: ห้ามอ้างเลข mock เป็น TPS, ห้ามเสนอ API ที่ไม่มีใน `@minecraft/server 2.13.0-beta`, ห้ามเสนอให้เพิ่ม subscribe นอก router

- [ ] **Step 3: สร้างโครง `test/chatgpt-50p-answer.md`**

หัวข้อตามลำดับ: `# คำตอบ ChatGPT — รองรับ 50 คน`, `## Baseline (ก่อนแก้)`, `## สรุปคำตอบ`, `## คำตอบดิบ`, `## ข้อเสนอ P0/P1`, `## ตารางคัดกรอง`, `## ผลตรวจหลังแก้`

- [ ] **Step 4: รันและตรวจไฟล์ prompt**

Run: `node test/chatgpt-50p.js`
Expected: พิมพ์ `OK: wrote test/chatgpt-50p-prompt.md`

Run: `node -e "const s=require('fs').readFileSync('test/chatgpt-50p-prompt.md','utf8');const need=['## บริบทแพ็ก','## โค้ดจุดร้อน','events/interval.js','events/registry.js','shared/cache.js','shared/jobQueue.js','router/System.RunInterval.js','## ผล bench ล่าสุด','## คำถาม: รองรับ 50 คน','## ข้อห้าม','2.13.0-beta','ห้ามอ้างเลข mock เป็น TPS'];const miss=need.filter(x=>!s.includes(x));if(miss.length){console.error('MISSING',miss);process.exit(1)}console.log('OK prompt sections complete, chars='+s.length)"`
Expected: `OK prompt sections complete` ไม่มี MISSING

Run: แฮชไฟล์ prompt สองรอบติดกันต้องเท่ากัน (รันเครื่องมือซ้ำแล้วเทียบค่า hash จาก `node -e` อ่านไฟล์ด้วย `crypto`)
Expected: hash เท่ากันทั้งสองรอบ (ไม่มี timestamp)

- [ ] **Step 5: ตรวจว่าเครื่องมือไม่แตะไฟล์คำตอบ**

Run: `node -e` เทียบ hash ของ `test/chatgpt-50p-answer.md` ก่อน/หลังรันเครื่องมืออีกรอบ
Expected: hash เท่ากัน

- [ ] **Step 6: Commit**

```bash
git add -- test/chatgpt-50p.js test/chatgpt-50p-prompt.md test/chatgpt-50p-answer.md test/chatgpt-50p-design.md test/chatgpt-50p-plan.md
git commit -m "test: add chatgpt 50-player prompt generator"
```

### Task 2: Baseline bench 50 คน

**Files:**
- Modify: `test/units/Javascript For Bedrock BP/scripts/perf.bench.test.js`

**Interfaces:**
- Consumes: ฟังก์ชัน `scenario(count, label)` ในไฟล์เดิม (บรรทัด 44) และรูปแบบ test 1/5/16/40/60 คน (บรรทัด 63-67)
- Produces: bench scenario ชื่อ `players-50` ในผลของ `npm run bench` และบรรทัด baseline ใน `test/chatgpt-50p-answer.md` หัวข้อ `## Baseline (ก่อนแก้)` ที่ Task 5 ใช้เทียบก่อน/หลัง

- [ ] **Step 1: เพิ่มฉาก 50 คน**

เพิ่มบรรทัดระหว่างฉาก 40 กับ 60 คน โดยใช้รูปแบบเดิมเป๊ะ:

```js
test('bench target (50)', () => { scenario(50, '50'); });
```

- [ ] **Step 2: รันเฉพาะไฟล์เดิมให้ผ่าน**

Run: `node test/unit.js perf.bench`
Expected: ผ่านทุก test ในไฟล์ รวมถึง `bench target (50)` และไม่มี error

- [ ] **Step 3: รัน bench ทั้งชุดและบันทึก baseline**

Run: `npm run bench`
Expected: `OK: all scenarios measured.` และมีแถว `players-50`

บันทึกแถว `players-40`, `players-50`, `players-60` (avg/max/callbacks/handlers) ลง `## Baseline (ก่อนแก้)` ใน `test/chatgpt-50p-answer.md` พร้อมวันที่รัน และข้อความว่าเลขนี้เป็นเวลา Node ใต้ mock ไม่ใช่ TPS

- [ ] **Step 4: Commit**

```bash
git add -- "test/units/Javascript For Bedrock BP/scripts/perf.bench.test.js" test/chatgpt-50p-answer.md
git commit -m "test: add 50-player bench baseline"
```

### Task 3: ส่ง prompt ถาม ChatGPT ใน Edge และบันทึกคำตอบ

**Files:**
- Modify: `test/chatgpt-50p-answer.md` (เติม `## คำตอบดิบ` และ `## สรุปคำตอบ`)

**Interfaces:**
- Consumes: `test/chatgpt-50p-prompt.md` จาก Task 1 (วางทั้งไฟล์) หลังผู้ใช้เติมผล bench จริงในบล็อก marker แล้ว, browser ที่ login chatgpt.com ไว้
- Produces: คำตอบดิบแบบเต็มใน `## คำตอบดิบ` (วางตามตัวอักษร ห้ามสรุปทับ) และสรุป 5 บรรทัดใน `## สรุปคำตอบ` ที่ Task 4 ใช้คัดกรอง

- [ ] **Step 1: ตรวจสถานะ browser**

ใช้ `tools.browse.status` ผ่าน execute
Expected: มี browser ที่เชื่อมอยู่ ถ้า `connected: false` ให้หยุดทันทีและบอกผู้ใช้ให้เปิด Edge (extension ของ browse ต้องเชื่อม และ login chatgpt.com) ห้ามวนลองซ้ำในลูป

- [ ] **Step 2: เปิด chatgpt.com และวาง prompt**

เปิดแท็บใหม่ที่ `https://chatgpt.com/` ถ่าย snapshot หาช่องพิมพ์ ถ้าติดหน้า login/2FA ให้ส่งต่อผู้ใช้ด้วย handoff แล้วรอ
วางเนื้อหาไฟล์ prompt ทั้งไฟล์ ถ้าข้อความถูกตัด (ตรวจโดยคำตอบอ้างถึงโค้ดไม่ครบชุด) ให้แยกส่ง 2 ข้อความ: ข้อความแรกคือบริบท+โค้ดจุดร้อนปิดท้ายว่า “ตอบรับว่าพร้อม แล้วรอคำถามชุดที่ 2” ข้อความที่สองคือ `## คำถาม: รองรับ 50 คน` กับ `## ข้อห้าม`

- [ ] **Step 3: รอคำตอบและตรวจว่าครบ**

ถ่าย snapshot อ่านคำตอบ ตรวจว่าคำตอบอ้างไฟล์จุดร้อนอย่างน้อย 3 ไฟล์จาก 5 ไฟล์ใน prompt ถ้าไม่ครบ ส่งคำถามตามนี้ครั้งเดียวเท่านั้น: `ตอบอีกครั้งแบบ P0/P1 แต่ละข้อระบุไฟล์และบรรทัดจากโค้ดที่ให้ พร้อมความเสี่ยงและวิธีตรวจ ห้ามตอบกว้าง ๆ`

- [ ] **Step 4: บันทึกคำตอบ**

วางคำตอบดิบตามตัวอักษรใต้ `## คำตอบดิบ` และเขียนสรุปไม่เกิน 5 บรรทัดใต้ `## สรุปคำตอบ` ห้ามแก้คำในส่วนดิบ

Run: `node -e "const s=require('fs').readFileSync('test/chatgpt-50p-answer.md','utf8');if(s.length<2000||!s.includes('## คำตอบดิบ'))process.exit(1);console.log('OK answer saved')"`
Expected: `OK answer saved`

- [ ] **Step 5: Commit**

```bash
git add -- test/chatgpt-50p-answer.md test/chatgpt-50p-prompt.md
git commit -m "test: save ChatGPT 50-player answer"
```

### Task 4: คัดกรองข้อเสนอ

**Files:**
- Modify: `test/chatgpt-50p-answer.md` (เติม `## ข้อเสนอ P0/P1` และ `## ตารางคัดกรอง`)

**Interfaces:**
- Consumes: `## คำตอบดิบ` จาก Task 3
- Produces: ตารางคัดกรองคอลัมน์ `ข้อเสนอ | ไฟล์:บรรทัดจริง | ตัดสิน | เหตุผล | test ที่พิสูจน์ | ต้อง sync Economy copy` ทุกแถวตัดสินว่า `รับ` หรือ `คัดออก` — Task 5 ลงมือเฉพาะแถวที่ตัดสิน `รับ` เท่านั้น

- [ ] **Step 1: แตกข้อเสนอเป็นแถว**

คัดลอกทุกข้อเสนอจากคำตอบดิบลง `## ข้อเสนอ P0/P1` เรียง P0 ก่อน และเติมบรรทัดไฟล์:บรรทัดที่ ChatGPT อ้าง

- [ ] **Step 2: ตรวจทุกแถวกับโค้ดจริง**

เปิดไฟล์และบรรทัดที่อ้างตรวจว่ามีโค้ดนั้นจริงวันนี้ ถ้าบรรทัดไม่ตรงหรือไม่มีโค้ดนั้นให้ตัดสิน `คัดออก` พร้อมเหตุผล

- [ ] **Step 3: ตรวจ API กับ `2.13.0-beta`**

ข้อเสนอที่ใช้ชื่อ API ใหม่ ให้ค้นด้วย `node test/api.js <ชื่อ>` หรือเทียบไฟล์ `.d.ts` เส้นทาง beta ใน `node_modules/@minecraft/server` ถ้าไม่มีชื่อนั้นให้ตัดสิน `คัดออก`

- [ ] **Step 4: ตัดสินตามเกณฑ์ตายตัว**

`รับ` ต้องครบทุกข้อ: ไฟล์:บรรทัดมีจริงวันนี้, API ผ่าน Step 3, พฤติกรรมเกมไม่เปลี่ยนแบบที่ test ใต้ mock ตรวจไม่ได้, ระบุไฟล์ test ที่พิสูจน์ได้
`คัดออก` ทันทีถ้าข้อใดข้อหนึ่ง: เสนอ `isAdmin`/ตัวช่วยซ้ำนอก `shared/player.js`, เสนอเพิ่ม `world.afterEvents.subscribe` ใน `main.js`, เสนอแตะ `db/` หรือไฟล์ obfuscated, เสนอเปลี่ยนเลข mock เป็นข้ออ้าง TPS, ไม่ระบุไฟล์:บรรทัด

- [ ] **Step 5: Commit**

```bash
git add -- test/chatgpt-50p-answer.md
git commit -m "test: triage ChatGPT 50-player suggestions"
```

ถ้าไม่มีแถวไหนตัดสิน `รับ` ให้ข้าม Task 5 ไป Task 6 และบันทึกเหตุผลไว้ในตาราง

### Task 5: แก้โค้ดตามข้อที่รับ (ทำทีละแถว)

**Files:** ระบุในตารางคัดกรองแต่ละแถว (ไฟล์แพ็ก + ไฟล์ test ใน `test/units/`) — ห้ามแก้ไฟล์อื่นนอกแถวนั้น

**Interfaces:**
- Consumes: แถวที่ตัดสิน `รับ` ใน Task 4 พร้อมไฟล์ test ที่ระบุไว้
- Produces: โค้ดที่แก้ + test ผ่าน + บรรทัดผล bench 50 คนก่อน/หลังในตารางคัดกรอง

- [ ] **Step 1: ทำทีละแถว เริ่มจาก P0**

- [ ] **Step 2: ปักพฤติกรรมเดิมด้วย test ก่อนแก้**

เขียนหรือขยาย test ในไฟล์ test mirror ของไฟล์ที่จะแก้ ให้ครอบคลุมพฤติกรรมที่แถวนั้นต้องไม่เปลี่ยน (เช่น ถ้าแตะ `Registry.getPlayers()` ต้องมี test: ผลที่เรียกเก็บไว้แล้วไม่เปลี่ยนเมื่อผู้เล่นออกหรือเรียกซ้ำ) รัน `node test/unit.js <ชื่อไฟล์ test>` ต้องผ่านบนโค้ดเดิมก่อน

- [ ] **Step 3: แก้ขั้นต่ำตามข้อเสนอ**

แก้เฉพาะจุดตามไฟล์:บรรทัดในแถว ทำตามกฎใน `IMPLEMENTATION/Javascript For Bedrock BP/IMPLEMENTATION.md`: ES module, `pcheck` ก่อนใช้ player, งานซ้ำในติ๊กใช้ `shared/cache.js`, ไม่เพิ่ม subscribe ใหม่ใน `main.js`

- [ ] **Step 4: รัน test เฉพาะไฟล์ให้ผ่าน**

Run: `node test/unit.js <ชื่อไฟล์ test>`
Expected: ผ่านทั้งหมด ถ้า test ใหม่ต้องแก้พฤติกรรมให้ตรงเพราะ test เดิมผิด ให้แก้ test เฉพาะจุดที่พฤติกรรมตั้งใจเปลี่ยนและบันทึกเหตุผลในตารางคัดกรอง

- [ ] **Step 5: sync Economy ทันทีถ้าแตะ shared**

ถ้าแถวแตะ `Javascript For Bedrock BP/scripts/shared/cache.js` หรือ `shared/player.js` ให้ copy ไฟล์ไป `Economy-Addon/scripts/shared/` ไฟล์เดียวกันทันทีในขั้นนี้

Run: `node -e "const fs=require('fs');const pairs=[['behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js','behavior_packs/Economy-Addon/scripts/shared/cache.js'],['behavior_packs/Javascript For Bedrock BP/scripts/shared/player.js','behavior_packs/Economy-Addon/scripts/shared/player.js']];for(const[a,b]of pairs){if(fs.readFileSync(a).equals(fs.readFileSync(b)))console.log('OK identical',a)}"`
Expected: `OK identical` ทั้งคู่ที่แตะ

- [ ] **Step 6: เทียบ bench 50 คน**

Run: `npm run bench`
Expected: `OK: all scenarios measured.` บันทึกแถว `players-50` ใหม่ลงตารางคัดกรองแถวนั้น ถ้า avg แย่ลงเกินผล baseline แบบเห็นชัดในสามรอบรัน ให้ถือว่าแถวนั้นไม่คุ้มและ revert การแก้ของแถวนั้น (บันทึกเหตุผล)

- [ ] **Step 7: Commit ต่อแถวหลังผ่าน Step 4**

```bash
git add -- <ไฟล์ที่แถวนี้แตะตามตารางคัดกรอง>
git commit -m "fix(perf): <ชื่อสั้น ๆ ของแถวข้อเสนอ>"
```

งานแก้ที่อาจถูกเสนอและต้องผ่านการคัดกรองใน Task 4 ก่อนเท่านั้น: snapshot ผู้เล่นต่อติ๊กใน registry/cache, กระจาย offset รอบติ๊กใน `System.RunInterval.js`, ให้ลูปที่วนผู้เล่นใช้ snapshot เดียวต่อรอบ — ห้ามลงมือ 3 เรื่องนี้ถ้าตารางคัดกรองไม่ได้ตัดสิน `รับ`

### Task 6: ตรวจทั้งชุดและสรุปผล

**Files:**
- Modify: `test/chatgpt-50p-answer.md` (เติม `## ผลตรวจหลังแก้`)

**Interfaces:**
- Consumes: ผลจาก Task 1-5
- Produces: บันทึกหลักฐานการตรวจใน `## ผลตรวจหลังแก้` และคำเตือนว่ายังไม่ได้พิสูจน์ในเกมจริง

- [ ] **Step 1: รันชุดตรวจตาม AGENTS.md ข้อ 8**

Run: `npm run check`
Expected: `OK: no unknown name.`

Run: `npm run mirror`
Expected: ผ่าน (แตะโครง `test/units/` เฉพาะเพิ่มฉากในไฟล์เดิมและ test แก้ไข)

Run: `npm run leakcheck`
Expected: `OK: no leak.`

- [ ] **Step 2: รัน unit ทั้งชุดและเก็บผล**

Run: `node test/unit.js --record`
Expected: ผ่านทุกไฟล์ ผลบันทึกไว้ที่ `temp/test-record.json` และ `temp/test-record.md` (ไฟล์ใน `temp/` เป็นผลรันไม่ใช่โค้ด ไม่ commit)

- [ ] **Step 3: รัน bench อีกครั้งหลังแก้ครบ**

Run: `npm run bench`
Expected: `OK: all scenarios measured.` แถว `players-50` เทียบ baseline จาก Task 2

- [ ] **Step 4: เขียนผลตรวจและข้อจำกัด**

ใน `## ผลตรวจหลังแก้` ระบุคำสั่งที่รันจริงและผลลัพธ์ต่อคำสั่ง พร้อมประโยค: “ยังไม่ได้ทดสอบในเกมจริงด้วย 50 คน ตัวเลข mock ไม่ใช่ TPS การพิสูจน์สุดท้ายต้องใช้ IngameQA BP บน BDS ตาม `behavior_packs/IngameQA BP/README.md`”

- [ ] **Step 5: Commit**

```bash
git status --short
git add -- test/chatgpt-50p-answer.md
git commit -m "test: record 50-player verification results"
```

ก่อน add ให้ดู `git status --short` ว่าไม่มีไฟล์นอกแผนถูกเหมารวม ให้ add เฉพาะ path ระบุมาในแต่ละขั้นเท่านั้นเสมอ
