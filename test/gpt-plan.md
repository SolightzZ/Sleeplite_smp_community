# แผนสร้าง `test/gpt.js` คุย ChatGPT ผ่าน Edge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** เครื่องมือ `test/gpt.js` รับ `--prompt` ส่งคำถามเข้า chatgpt.com บน Edge ที่ login ไว้ผ่าน `browse` CLI รอคำตอบ แล้วเซฟคำถาม/คำตอบเป็นไฟล์ `.md` ใหม่ใน `test/gpt-data/` ทุกครั้ง ต่อแชทเดิมได้จาก `session.json`

**Architecture:** Node stdlib ล้วน `spawnSync` เรียก `browse` CLI ทีละคำสั่งแบบมี args array (ไม่มี shell จึงไม่มีปัญหากับคำพูด/อักขระพิเศษ) ลำดับงาน navigate → snapshot หาช่องพิมพ์ → (upload ไฟล์ถ้ามี) → fill → click ปุ่มส่ง → poll eval จนคำตอบนิ่ง → ดึงข้อความคำตอบล่าสุด → เขียนไฟล์ + อัปเดต session → ปิดแท็บ

**Tech Stack:** Node.js CommonJS ไม่มี dependency ใหม่, `browse` CLI (`C:\Users\User\.local\bin\browse.exe`), Edge + ส่วนขยาย browse, chatgpt.com

**Spec:** `test/gpt-design.md`

## Global Constraints

- ห้ามเพิ่ม dependency ใน `package.json` เพิ่มได้เฉพาะบรรทัด script `"gpt": "node test/gpt.js"`
- ห้ามเขียนทับไฟล์ใด ๆ ที่มีอยู่แล้วใน `test/gpt-data/` และห้ามเก็บ token/cookie ลงไฟล์ที่เซฟ
- ห้ามส่งคำถามซ้ำอัตโนมัติเมื่อสถานะส่งไม่ชัด ให้หยุดและพิมพ์ข้อความบอกผู้ใช้
- ไฟล์ใน `test/*.js` เป็น CommonJS และต้องผ่าน eslint ใน `npm run check`
- Commit ใช้ `git commit --only` เฉพาะ path ของงานนี้เท่านั้น (working tree มีงานอื่นของผู้ใช้ค้างอยู่มาก)

## Review Focus

- Edge ไม่ได้เชื่อมหรือหลุดระหว่างรอคำตอบ → ต้องหยุดพร้อมข้อความเปิด Edge ห้ามค้าง loop ไม่สิ้นสุดและห้ามเซฟไฟล์ครึ่ง ๆ เป็นคำตอบสำเร็จ
- หน้า login โผล่แทนช่องพิมพ์ → ต้องจบแบบ error บอกให้ login แล้วรันใหม่ภายในเวลารอที่กำหนด ไม่ใช่รอจน timeout ยาวแบบเงียบ
- อ่านคำตอบขณะที่ยัง generate ไม่เสร็จ → ต้องรอปุ่มหยุดหายและข้อความล่าสุดเท่าเดิม 2 รอบติดกันก่อนเซฟ
- `session.json` ชี้ไปแชทที่ถูกลบ/เข้าไม่ได้ → ต้องเตือนและตกไปแชทใหม่แทนการพัง
- คำถามมีเครื่องหมายคำพูดหรือภาษาไทยผ่าน `npm run gpt -- --prompt ...` → ต้องถึงเว็บครบถ้วน (ห้ามผ่าน shell string)

---

### Task 1: โครง CLI + ตัวเรียก browse + ตรวจสถานะ

**Files:**
- Create: `test/gpt.js`
- Create: `test/gpt-data/` (สร้างตอนรันครั้งแรก ไม่ต้องสร้างในโค้ดล่วงหน้า)

**Interfaces:**
- Produces:
  - `parseArgs(argv)` → `{prompt, newChat, chatUrl, files, outName, timeoutSec, help}`
  - `browseBin()` → env `BROWSE_BIN` ถ้ามี ไม่งั้น `browse` ใน PATH ถ้า spawn ไม่เจอให้ fallback `path.join(os.homedir(), '.local', 'bin', 'browse.exe')`
  - `runBrowse(argsArray)` → stdout ข้อความดิบ; `runBrowseJson(argsArray)` → parse JSON จาก stdout (ถ้า parse ตรง ๆ ไม่ได้ให้หา `{...}` ก้อนแรกท้ายสุด)
  - `isConnected(statusObj)` → เช็คแบบทนทานหลายรูป: `extension.connected === true` หรือ `connected === true` หรือมี browser ตัวใด `connected === true`
  - `sleepMs(n)` ด้วย `Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, n)`

- [ ] **Step 1: รันดูก่อนว่ามีไฟล์ไหม**

Run: `node test/gpt.js --help`
Expected: FAIL — `Cannot find module '...test\gpt.js'`

- [ ] **Step 2: ดูรูปผลลัพธ์จริงของ CLI สองคำสั่ง**

Run: `browse status --json` และ `browse upload --help`
Expected: เห็นโครงสร้าง JSON ของ status (มี `extension.connected` หรือ `browsers[].connected`) และเห็นวิธีส่ง `files` ให้ upload ผ่าน CLI (positional หรือ `--json`) ให้ใช้ตามนั้นเป๊ะในโค้ด

- [ ] **Step 3: เขียนโครง `test/gpt.js`**

- shebang `#!/usr/bin/env node`, `'use strict'`, header `@file` แบบเดียวกับ `test/chatgpt-50p.js`
- `parseArgs`: รับทั้ง `--flag=value` และ `--flag value` สำหรับ `--prompt`, `--chat`, `--file` (ซ้ำได้ เก็บ array), `--out`, `--timeout`; `--new` และ `--help` เป็น boolean; ไม่รู้จัก flag ให้ error exit 1 พร้อม usage บรรทัดเดียว
- ไม่มี `--prompt` และไม่ได้ `--help` → พิมพ์ usage สั้นไป stderr แล้ว exit 1
- `--help` → พิมพ์ usage แล้ว exit 0 ไม่เรียก browse
- `main()` ขั้นนี้ทำแค่: parse args → ถ้า `--help`/ขาด prompt จบตามด้านบน → `browse status --json` → ถ้าไม่เชื่อม พิมพ์ `error: Edge browser is not connected - เปิด Edge และต่อส่วนขยาย browse แล้วรันใหม่` ไป stderr exit 1 → ถ้าเชื่อม พิมพ์ `OK: browser connected` (เวอร์ชันเต็มต่อใน Task 2)
- ทุกการเรียก browse ใช้ `spawnSync(bin, argsArray, {encoding:'utf8'})` ห้าม shell

- [ ] **Step 4: รันตรวจโครง**

Run: `node test/gpt.js --help`
Expected: พิมพ์ usage มีคำว่า `--prompt` exit 0

Run: `node test/gpt.js`
Expected: exit 1 มี usage สั้น

Run: `node test/gpt.js --prompt=test`
Expected: พิมพ์ `OK: browser connected` (เครื่องนี้ Edge เชื่อมอยู่) หรือข้อความ error เปิด Edge ถ้าหลุด — อย่างใดอย่างหนึ่งจบในไม่กี่วินาที ห้ามค้าง

- [ ] **Step 5: Commit**

```bash
git commit --only -m "test: add gpt cli skeleton with browse status check" -- test/gpt-design.md test/gpt-plan.md test/gpt.js
```

### Task 2: คุยแชทใหม่จนได้คำตอบและเซฟ `.md`

**Files:**
- Modify: `test/gpt.js`
- Create: `test/gpt-data/session.json` + ไฟล์คำตอบไฟล์แรก (ผลจากการรันจริง)

**Interfaces:**
- Consumes: `parseArgs`, `runBrowse`, `runBrowseJson`, `sleepMs` จาก Task 1
- Produces:
  - เว็บ URL เริ่มต้น: เรียก `browse navigate --json {"url":<url>,"group":"gpt","waitUntil":"settle"}` ได้ `{tab}`
  - รอช่องพิมพ์: snapshot (ข้อความดิบไม่ใช้ `--json`) หา regex `/textbox "(Ask ChatGPT|ถาม ChatGPT)" \[ref=(e\d+)/` วนสูงสุด 30 วินาที ถ้าไม่เจอให้หยุดด้วยข้อความ login
  - ส่งคำถาม: `fill --tab <tab> --ref <ref> --value <prompt>` แล้ว snapshot หา `/button "(Send|ส่ง)" \[ref=(e\d+)\]/` ที่บรรทัดไม่มี `disabled` แล้ว `click`
  - ดึงสถานะ/คำตอบด้วย eval นิพจน์ `STATUS_EXPR` (ด้านล่าง) คืน `{generating, lastText, url}`
  - `uniqueOutPath(name)` → `test/gpt-data/<name>.md` ถ้าชนเติม `-2`, `-3`...
  - ไฟล์ `.md` โครง: `# <เวลา ISO>` / `- Prompt:` / `- Files:` / `- Chat:` / `## คำตอบ` / เนื้อคำตอบดิบ

- [ ] **Step 1: รันคำสั่งเดิมของ Task 1 ซ้ำให้เห็นจุดที่ต้องต่อ**

Run: `node test/gpt.js --prompt=test`
Expected: ยังจบที่ `OK: browser connected` (ฟังก์ชันคุยยังไม่มี)

- [ ] **Step 2: เพิ่มขั้นตอนคุยใน `main()`**

นิพจน์ eval สำหรับเช็คสถานะและดึงคำตอบ ใช้ตัวนี้เป๊ะ:

```js
() => {
   const pressed = [...document.querySelectorAll('button')].some((b) =>
      /หยุด|Stop generating/i.test(b.getAttribute('aria-label') || b.title || ''));
   const heads = [...document.querySelectorAll('h4')]
      .filter((h) => /ChatGPT พูดว่า|ChatGPT said/.test(h.innerText || ''));
   let lastText = '';
   if (heads.length) {
      const parent = heads[heads.length - 1].parentElement;
      lastText = parent ? parent.innerText || '' : '';
   }
   return { generating: pressed, lastText, url: location.href };
}
```

ลำดับในโค้ด: เลือก URL เริ่มต้น (`--chat` ถ้ามี ไม่งั้น session ถ้ามีและไม่ `--new` ไม่งั้น `https://chatgpt.com/`) → navigate → รอช่องพิมพ์สูงสุด 30 วิ (ถ้าไม่เจอ: ปิดแท็บ จบ error ข้อความ `composer not found - ถ้ายังไม่ login ให้ login chatgpt.com ในแท็บที่เปิดไว้แล้วรันใหม่`) → fill → รอปุ่มส่งไม่ disabled สูงสุด 15 วิ → click → poll `STATUS_EXPR` ทุก 3 วิ: เงื่อนไขจบคือ generating เป็นเท็จและ `lastText` เท่าเดิม 2 รอบติดกันและไม่ว่าง เกิน `--timeout` วินาทีให้ break ด้วย flag timeout → เขียนไฟล์ (ถ้า timeout และมี lastText ให้เขียนพร้อมบรรทัด `> หมายเหตุ: รอคำตอบเกินเวลา...` บนสุดของส่วนคำตอบ ถ้าไม่มี lastText เลยให้ error ไม่เขียนไฟล์คำตอบแต่ยังอัปเดต session ถ้า URL มี `/c/` แล้ว) → อัปเดต `session.json` ด้วย `{conversationUrl: <url จาก eval ล่าสุด>, updatedAt}` เฉพาะเมื่อ url มี `/c/` → ปิดแท็บด้วย `browse tabs close --tab <tab>` ใน finally เสมอ → พิมพ์ `OK: saved test/gpt-data/<file>.md`

ชื่อไฟล์ดีฟอลต์: `<YYYYMMDD-HHmmss>-<slug>` โดย slug มาจาก prompt 40 ตัวอักษรแรก แปลงเป็นตัวเล็ก ตัดอักษรไม่ใช่ a-z0-9-ไทยไม่ได้ใช้เก็บเป็น `chat` แทนถ้าว่าง (slug ไทยล้วนให้ใช้ `chat`) — ง่ายกว่า: ตัดทุกอักษรที่ไม่ใช่ `[a-z0-9-]` และอักษรไทยออกจาก slug

- [ ] **Step 3: รันจริงแชทใหม่คำถามสั้น**

Run: `node test/gpt.js --new --prompt="ตอบสั้น ๆ ว่า 2+2 ได้เท่าไหร่"`
Expected: จบในกรอบ timeout พิมพ์ `OK: saved test/gpt-data/<ไฟล์>.md` ไฟล์มีส่วนคำตอบไม่ใช่ค่าว่างและบรรทัด Chat มี `/c/`

- [ ] **Step 4: ตรวจไฟล์ที่เซฟ**

Run: `node -e` อ่านไฟล์ล่าสุดใน `test/gpt-data/` (ไม่รวม `session.json`) เช็คว่ามีสตริง prompt คำถามและหัวข้อ `## คำตอบ` และเนื้อหลังหัวข้อนั้นยาวกว่า 0
Expected: พิมพ์ `OK saved file complete`

- [ ] **Step 5: Commit**

```bash
git commit --only -m "test: ask chatgpt via edge and save markdown" -- test/gpt.js test/gpt-data/session.json
```

(ไฟล์คำตอบจากรันจริงไม่ commit — เป็นผลลัพธ์การใช้งาน อยู่ใน working tree ให้ผู้ใช้เห็น)

### Task 3: ต่อแชทเดิม + แนบไฟล์

**Files:**
- Modify: `test/gpt.js`

**Interfaces:**
- Consumes: session/`STATUS_EXPR`/`uniqueOutPath` จาก Task 2
- Produces:
  - ต่อแชทเดิมเป็นดีฟอลต์เมื่อมี `session.json` และไม่มี `--new`/`--chat`
  - `--file=PATH`: eval หา index ของ file input ที่ `accept==='' && multiple` แล้ว upload ด้วย selector `input[type=file] >> nth=<index>` (รูปแบบ args ตามที่เห็นจาก `browse upload --help` ใน Task 1 Step 2) รอชื่อไฟล์โผล่ใน snapshot/eval สูงสุด 30 วิก่อน fill

- [ ] **Step 1: รันแบบไม่ใส่ `--new` บนโค้ดของ Task 2 (baseline ก่อนเพิ่ม fallback)**

Run: `node test/gpt.js --prompt="เมื่อกี้ผมถามอะไรไป"`
Expected: ต่อแชทเดิมจาก session ได้แล้วตาม Task 2 (URL ไฟล์ที่เซฟตรงกับไฟล์แรก) แต่ยังไม่มี fallback กรณีแชทเดิมเข้าไม่ได้และยังไม่มี `--file`

- [ ] **Step 2: เพิ่ม session-aware URL และการแนบไฟล์ใน `main()`**

- เลือก URL: `--chat` ชนะสุด ถัดมา session (ถ้าไม่ `--new`) ไม่งั้น `https://chatgpt.com/`
- ถ้า navigate ไป session URL แล้วกลับมาเป็นหน้าใหม่ไม่มีหัวข้อแชทเดิม (eval `STATUS_EXPR.lastText` ว่างหลังโหลดเสร็จและ url ไม่ตรง session) ให้พิมพ์เตือน `warning: saved chat unavailable, starting a new chat` แล้ว navigate ไป `https://chatgpt.com/` แทนในรอบเดียวกัน
- แนบไฟล์ทำก่อน fill เสมอ: อ่าน path ให้เป็น absolute ด้วย `path.resolve` ตรวจไฟล์มีอยู่จริงก่อน navigate ไม่งั้น error exit 1 ทันทีไม่เสียเวลาเปิดแท็บ
- ชื่อไฟล์แนบที่แสดงใน `.md` ใช้ basename

- [ ] **Step 3: รันต่อแชทเดิมจริง**

Run: `node test/gpt.js --prompt="เมื่อกี้ผมถามอะไรไป ให้ตอบคำถามนั้นซ้ำ"`
Expected: ไฟล์ `.md` ใหม่มี Chat URL เดียวกับไฟล์แรกของ Task 2 และคำตอบพูดถึง 2+2 ได้

- [ ] **Step 4: รันแนบไฟล์จริง**

สร้างไฟล์ทดสอบสั้น `test/gpt-data/sample-attach.txt` เนื้อหา `รหัสลับทดสอบคือ 7391`
Run: `node test/gpt.js --new --file=test/gpt-data/sample-attach.txt --prompt="อ่านไฟล์ที่แนบมาแล้วบอกว่ารหัสลับทดสอบคืออะไร"`
Expected: ไฟล์ `.md` มีรายการ Files เป็น `sample-attach.txt` และคำตอบมีเลข `7391`

- [ ] **Step 5: Commit**

```bash
git commit --only -m "test: continue chatgpt session and attach files" -- test/gpt.js
```

### Task 4: script ใน package.json + ตรวจชุดสุดท้าย

**Files:**
- Modify: `package.json` (เพิ่ม `"gpt": "node test/gpt.js"` ใน `scripts` เท่านั้น)

**Interfaces:**
- Consumes: CLI ครบจาก Task 1-3
- Produces: ใช้ผ่าน npm ได้และชุดตรวจโปรเจกต์ยังเขียว

- [ ] **Step 1: ตรวจ diff ของ package.json ก่อนแก้**

Run: `git diff -- package.json`
Expected: เห็น diff เดิมของผู้ใช้ถ้ามี ให้แก้เฉพาะบรรทัด scripts ห้ามแตะอย่างอื่น ถ้า diff เดิมมีมากให้ข้าม commit ในขั้นนี้ตาม Ruling ใน Step 4

- [ ] **Step 2: เพิ่ม script**

เพิ่มคู่คีย์ `"gpt": "node test/gpt.js"` ใน `scripts` หลัง `"flowchart"` โดยไม่เปลี่ยนบรรทัดอื่น

- [ ] **Step 3: รันผ่าน npm ทั้งแบบchatใหม่และต่อแชท**

Run: `npm run gpt -- --new --prompt="ตอบสั้น ๆ ว่าเมืองหลวงของไทยคืออะไร"`
Expected: เซฟไฟล์ `.md` ใหม่ คำตอบมี กรุงเทพ

Run: `npm run gpt -- --prompt="เมื่อกี้ถามว่าอะไร ตอบเฉพาะชื่อเมืองที่ถาม"`
Expected: ไฟล์ `.md` ใหม่ URL แชทเดียวกันกับรอบก่อนและคำตอบอ้างคำถามเมืองหลวง

- [ ] **Step 4: รันชุดตรวจ**

Run: `npm run check`
Expected: `OK: no unknown name in the checked packs.` (รวม eslint `test/gpt.js`)

Run: `node test/gpt.js --help` และตรวจว่าไม่มีไฟล์ใดใน `gpt-data/` ถูกเขียนทับจากรอบที่แล้ว (เทียบจำนวนไฟล์ก่อน/หลังรันซ้ำ `--out=ชื่อซ้ำ`)
Expected: ไฟล์ที่สองได้ชื่อต่อท้าย `-2`

- [ ] **Step 5: Commit**

```bash
git commit --only -m "test: add npm gpt script" -- package.json test/gpt.js
```

ถ้า Step 1 เห็น diff เดิมใน `package.json` ที่ไม่ใช่ของงานนี้ ให้ commit เฉพาะ `test/gpt.js` แล้วบันทึก Ruling ลงรายงานว่า script `gpt` อยู่ใน working tree รอผู้ใช้ commit พร้อมไฟล์ของเขา (ห้ามกวาด diff คนอื่นเข้า commit นี้)
