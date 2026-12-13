# MEMORY.md — Sleeplite SMP (world: smp-dev)

ข้อเท็จจริงถาวรของโปรเจกต์ ใช้เป็นข้อมูลอ้างอิงตอนทำงาน
ขั้นตอนทำงานอยู่ที่ `PLAN.md`, งานค้างอยู่ที่ `TODO.md`, ประวัติงานอยู่ที่ `CHANGELOG.md`

## 1. โปรเจกต์นี้คืออะไร

โฟลเดอร์ world ของ Minecraft Bedrock (Windows) ที่รวม addon ไว้ในตัว
เปิดเล่นได้จากเกมโดยตรง ไม่มี build step ไม่มี bundler ไม่มี linter

- **Engine**: `min_engine_version` = `[1, 26, 70]`
- **Behavior packs**: 23 แพ็ก (`behavior_packs/`, รวม `IngameQA BP` ที่ยังไม่เปิดใช้โดยตั้งใจ)
- **Resource packs**: 19 แพ็ก (`resource_packs/`)
- **ไฟล์ใน behavior_packs**: 3,510 ไฟล์ — JSON 2,796, JS 300
- **แพ็กสคริปต์หลัก**: `Javascript For Bedrock BP` (249 JS)
- **แพ็กสคริปต์รอง**: `Economy-Addon` (31), `VisualHD (Addon)` (7),
  `ArmoredElytras (Addon)` (5), `SilentHill (Addon)` (3)
- **แพ็กสคริปต์เล็ก**: CampfireCreations, CustomFrames, FoodExpanded,
  PlayerHeads (แพ็กละ 1 JS)
- **แพ็กข้อมูลล้วน** (ไม่มี JS): ArmorPlus, CraftRecipes, EntitiePacks,
  Goblintraders, Items, MemePack, Peter, Ruby, Structure Mayhem,
  Structures 4 แพ็ก

## 2. โครงสร้างโฟลเดอร์

```
smp-dev/
├── AGENTS.md            ดัชนีและกฎเหล็ก
├── MEMORY.md            ข้อเท็จจริงถาวร (ไฟล์นี้)
├── PLAN.md              ขั้นตอนทำงานและตรวจก่อนส่ง
├── TODO.md              งานที่ยังค้าง
├── CHANGELOG.md         ประวัติงานตามวันที่
├── INDEX.md             รวมลิงก์อ้างอิง
├── README.md            รายละเอียดระบบทั้งหมดของเซิร์ฟเวอร์
├── behavior_packs/      23 แพ็ก (โค้ดหลักอยู่ที่นี่)
├── resource_packs/      19 แพ็ก (texture, UI, sound)
├── test/                เครื่องมือช่วยอ่าน/ตรวจ (Node.js, ไม่แตะ addon)
│   ├── units/           test ของแพ็ก (mirror โครง behavior_packs/, ดูหัวข้อ 7.5)
│   ├── bedrockdev-data/ cache ของ bedrockdev.js (27 ไฟล์: docs + schema)
│   ├── bedrocknpm-data/ ไฟล์ type เก่า ของ apicheck.js (6 ไฟล์ .d.ts ที่ commit ใน repo เพื่อให้ fresh clone รัน npm run check ออฟไลน์ได้; ในเครื่องอาจมีไฟล์ beta ที่ 7 ถูก gitignore ไม่ใช่ส่วนที่ commit)
│   ├── changelog-data/  cache ของ changelog.js (1 ไฟล์)
│   ├── flowchart-data/  กราฟ import จาก flowchart.js (22 ไฟล์)
│   ├── gpt-data/        ผลถาม ChatGPT ของ gpt.js (เฉพาะเรื่องโค้ด): Q&A เป็น .md + session.json (4 ไฟล์ ณ 13 ธ.ค. 2026, gitignored ไม่ commit)
│   ├── scriptapi-data/  cache ของ scriptapi.js (4,277 ไฟล์)
│   └── structure-data/  โครงโฟลเดอร์จาก structure.js (10 ไฟล์)
├── ARCHITECTURE/        เอกสาร 3 ชั้นต่อแพ็ก: มีอะไรอยู่ที่ไหน (ดูหัวข้อ 11)
├── SOFTWAREDESIGN/      เอกสาร 3 ชั้นต่อแพ็ก: ทำไมออกแบบอย่างนี้
├── IMPLEMENTATION/      เอกสาร 3 ชั้นต่อแพ็ก: ลงมืออย่างไร
├── temp/                ผลรัน test/index เท่านั้น ไม่ใช่โค้ด (ดู temp/README.md)
├── node_modules/        dependency ของเครื่องมือ (ไม่ track ใน git)
├── package.json         dependency และ script สำหรับเครื่องมือใน test/
├── db/                  ข้อมูล world (ห้ามแตะ)
├── level.dat, levelname.txt   ข้อมูล world
├── world_behavior_packs.json  รายชื่อ BP ที่เปิดใช้ (ตาม UUID + version)
├── world_resource_packs.json  รายชื่อ RP ที่เปิดใช้
└── .agents/skills/      skill ที่ติดตั้งไว้ (87 ตัว, ดูหัวข้อ 9)
```

## 3. เวอร์ชัน API (เปิด manifest ของแพ็กนั้นทุกครั้ง)

ทุกแพ็กที่ใช้สคริปต์ประกาศ `@minecraft/server` เหมือนกัน
ต่างกันแค่เวอร์ชันเป้าหมายที่แต่ละแพ็กเลือก
ส่วนแพ็กข้อมูลล้วน 13 แพ็กไม่มี dependency

| module | version ที่ประกาศ | แพ็ก |
|---|---|---|
| `@minecraft/server` | `2.13.0-beta` | Economy-Addon, Javascript For Bedrock BP, SilentHill, VisualHD |
| `@minecraft/server` | `2.6.0` | CampfireCreations BP |
| `@minecraft/server` | `2.2.0` | ArmoredElytras (Addon) |
| `@minecraft/server` | `2.1.0` | PlayerHeads (Addon) |
| `@minecraft/server` | `1.17.0` | FoodExpanded (Addon) |
| `@minecraft/server` | `1.12.0` | CustomFrames (Addon) |
| `@minecraft/server-ui` | `2.5.0-beta` | Economy-Addon, Javascript For Bedrock BP, SilentHill |
| `@minecraft/server-ui` | `1.3.0` | CustomFrames (Addon) |
| `@minecraft/server-admin` | `1.0.0-beta` | Economy-Addon, Javascript For Bedrock BP |

- `2.13.0-beta` / `2.5.0-beta` / `1.0.0-beta` คือชุดของแพ็กหลัก
  ที่ตั้งเป้า engine 1.26.70
- แพ็กอื่นใช้เวอร์ชันเก่าตามโค้ดเดิม ไม่ต้องแก้ให้เท่ากัน
- ก่อนแก้ dependency ให้เปิด `manifest.json` ของแพ็กนั้นก่อนเสมอ
- `@minecraft/server-admin` ใช้ได้เฉพาะ Bedrock Dedicated Server (BDS)
  ไม่ทำงานบน client หรือ Realms

## 4. โครงสร้างสคริปต์ (Javascript For Bedrock BP)

จุดเริ่มต้นคือ `scripts/main.js` — import router และ event ทั้งหมด

```
scripts/
├── main.js        entry point ตามที่ manifest ประกาศ
├── events/        ระบบ event (registry, errorHandler, interval)
├── router/        ตัวรับ event ทีละชนิด (PlayerJoin, ChatSend, ItemUse, ...)
├── shared/        ตัวช่วยใช้ร่วม (cache, player, database, logger, form, ...)
├── module/        ฟีเจอร์ที่แยกเป็นโฟลเดอร์ของตัวเอง (AFKCinematic, zoom, emotes, ...)
└── plugin/        ฟีเจอร์เล็กที่เป็นไฟล์เดียว (AnvilRepair, AutoReplant, setting, ...)
```

เพิ่มฟีเจอร์ใหม่ดู `PLAN.md` หัวข้อ 2

## 5. กฎการเขียนโค้ด

- **Manifest**: `format_version` เป็น `2` เสมอ, module มีทั้ง `data` และ `script`
- **Entry**: ชื่อ `scripts/main.js` ทุกแพ็ก
- **UUID**: `header.uuid` และ `module.uuid` ห้ามซ้ำกันในทุกแพ็ก
- **Version**: อาเรย์ `[major, minor, patch]`
- **JS**: ES module (`import`/`export`) ไม่ใช้ TypeScript
- **Player**: ตรวจผู้เล่นให้ผ่าน `pcheck(player)` จาก `shared/player.js` ก่อนใช้งาน
- **API ที่เรียกซ้ำในติ๊กเดียว**: ใช้ตัวช่วยใน `shared/cache.js`
- **JSON**: เข้มงวด — ห้ามคอมเมนต์ ห้าม trailing comma
- **mcfunction**: อยู่ใน `functions/` ของแพ็ก ใช้ `/` นำหน้าคำสั่ง
- **ภาษาในโค้ด**: ตัวแปรและ comment ภาษาอังกฤษ ข้อความในเกมได้ทั้งไทยและอังกฤษ

## 6. ข้อควรระวัง

- **ชื่อโฟลเดอร์มีช่องว่างและ `&`**: `ArmoredElytras (Addon)`,
  `Structures  Nics Castles & Dungeons BP` (มีช่องว่าง 2 ตัว)
  ต้องใส่ quote ทุกครั้งในคำสั่ง
- **โค้ด shared ซ้ำกัน**: แพ็กแยกกันจึง import ข้ามแพ็กไม่ได้ `Economy-Addon`
  จึงถือสำเนา `shared/cache.js` และ `shared/player.js` ที่ต้องเหมือนแพ็กหลัก
  ทุกไบต์ (test ใน `test/units/Economy-Addon/scripts/shared/` ตรวจให้)
  แก้ไฟล์หนึ่งให้ copy ไปอีกไฟล์ทันที ส่วน `events/logger.js` ต่างกันโดยตั้งใจ
  (`[Economy]` prefix + `console.warn`) ไม่ต้องแก้คู่กัน
- **กฎ admin มีที่เดียว**: `isAdmin` อยู่ใน `shared/player.js` ของแต่ละแพ็ก
  กฎคือมี tag `admin` หรือ `owner` ห้ามเขียน `isAdmin` ซ้ำที่อื่น
  (เดิม `Economy-Addon/utils/permission.js` ซ้ำ ตอนนี้ลบแล้ว)
- **`world_behavior_packs.json`**: เพิ่มแพ็กใหม่ต้องเพิ่ม UUID และ version ที่นี่
  ไม่งั้นเกมไม่โหลด
- **ห้ามอ้างผล test ที่ไม่ได้รันจริง**: ชุด test มีอยู่ (306 ไฟล์, ดูหัวข้อ 7.5)
  อ้างว่าผ่านได้เฉพาะไฟล์ที่รันแล้ว เช่น `node test/unit.js --record`
- **mcstructure**: ไฟล์ไบนารี แก้ด้วยมือไม่ได้ ตำแหน่งเกิดควบคุมด้วย feature rules JSON
- **สคริปต์ obfuscated**: `ArmoredElytras (Addon)/scripts/elytra/`
  (`system.js`, `armor.js`, `utils.js`) ผ่าน obfuscator ชื่อ `_0x...`
  ห้ามแก้หรือ reformat แก้ได้เฉพาะ JSON และ `consts.js`
  แพ็กอื่นทั้งหมดเป็นโค้ดอ่านได้
- **`db/`**: ฐานข้อมูล world ห้ามแก้หรือลบ

## 7. เครื่องมือใน `test/` (Node.js, ไม่ต้องเปิดเกม)

รันจาก root ของโปรเจกต์
เครื่องมือที่ต้องมี `node_modules`: `test/api.js`, `test/apicheck.js`,
`test/bedrock-schemas-check.js`, `test/unit.js` (mock อ่านค่าจริงจาก `.d.ts`)
`test/bedrockdev.js`, `test/changelog.js`, `test/flowchart.js`,
`test/scriptapi.js`, `test/structure.js`, `test/index.js`,
`test/staticcheck.js`, `test/bench.js`, `test/leakcheck.js`,
`test/report.js`, `test/ingame-report.js`, `test/check-recipes.js` และ
`test/gpt.js` ไม่ต้องใช้ dependency ในการรัน (`index.js` อ่านเวอร์ชันจาก
`node_modules/@minecraft` ถ้ามี; `bench.js`/`leakcheck.js`/`ingame-report.js`
ขับ scenario ผ่าน mock ใน `test/units/` เหมือน `unit.js`;
`check-recipes.js` อ่าน `@minecraft/vanilla-data` ถ้ามีติดตั้ง ไม่มีก็ข้ามชุด
vanilla ไม่ให้ false-fail; `gpt.js` ไม่ใช้ node_modules แต่ต้องมี browse CLI
และ Edge เปิดอยู่พร้อมส่วนขยาย browse ต่ออยู่ ดูหัวข้อ 7.8)

### 7.1 เลือกใช้ตัวไหน

| เมื่อไหร่ | เครื่องมือ | ทำอะไร |
|---|---|---|
| ทุกครั้งที่แก้โค้ด | `test/unit.js` | รัน test ที่ตรงกับไฟล์ที่แก้ |
| หาไฟล์ แพ็ก หรือ test ให้เร็ว | `test/index.js` | ค้นชื่อไฟล์ (`--search`) ดูรายละเอียดแพ็ก (`--pack`) สร้าง `temp/index.json` |
| ตรวจ mirror หลังแก้โครง test | `test/index.js --mirror` | ตรวจจาก import จริงว่า test ทุกไฟล์ใช้โค้ดจริงใน `behavior_packs/` ไม่คัดลอกโค้ด |
| เก็บผลรัน test ไว้ตรวจ | `test/unit.js --record` | รัน test แล้วเขียน `temp/test-record.json` และ `temp/test-record.md` |
| ทุกครั้งก่อนส่งงาน | `test/apicheck.js` | ตรวจชื่อ API ในทุกสคริปต์ |
| ดูข้อมูลสรุปของงานก่อนส่ง | `test/report.js` | อ่าน static/api/unit/bench/leak แล้วพิมพ์ Verdict PASS/WARNING/FAIL; ขาดหลักฐาน = WARNING ไม่ใช่ PASS |
| วัดเวลาการทำงานหลายผู้เล่น | `test/bench.js` | รัน `*.bench.test.js` ใต้ mock ตรวจกันโหลดเกิน (1/5/16/40/60 คน, cache, sorter) |
| เช็กการค้างข้อมูลเมื่อผู้เล่นออก | `test/leakcheck.js` | วนเข้า–ออก 20 คน ×3 รอบ ตรวจ listener/timer/registry ไม่งอก |
| เช็กแบบ static รอบแรกของสาย qa | `test/staticcheck.js` | เช็กคงที่ที่ไม่ต้องใช้เครื่องมือเพิ่มและไม่ต้องเปิดเกม (`--json` ได้, เป็นขั้นแรกของ `npm run qa`) |
| ทุกครั้งที่แก้ recipe/item JSON | `test/check-recipes.js` | ตรวจ identifier ที่ recipe อ้าง: custom id ต้อง declare เป็น item/block จริงใน world, vanilla `minecraft:` ข้ามได้ (exit 0 = ผ่าน) |
| ถามเรื่องโค้ดที่ไม่รู้กับ ChatGPT | `test/gpt.js` | ส่งคำถามโค้ดเข้า chatgpt.com ใน Edge ผ่าน browse CLI (บังคับ Edge เท่านั้น), รอคำตอบจนจบ แล้วเซฟ Q&A เป็น `.md` ใหม่ใน `test/gpt-data/` (ดูหัวข้อ 7.8) |
| วัดในเกมจริงบน BDS | `behavior_packs/IngameQA BP/README.md` | เปิดแพ็ก IngameQA แยก แล้วทำ `!qa start` ต้องใช้คนจริง 40 คนในเซิร์ฟเวอร์จริง |
| ทุกครั้งที่แก้ JSON ของแพ็ก | `test/bedrock-schemas-check.js` | ตรวจไฟล์กับ schema ทางการ |
| เมื่อต้องเขียน JSON component | `test/bedrockdev.js` | หา field, type, default และตัวอย่าง |
| ทุกครั้งที่แก้แพ็ก | `IMPLEMENTATION/<แพ็ก>/` | ขั้นตอนแก้ + คำสั่งตรวจ |
| ก่อนเริ่มงานในแพ็ก | `ARCHITECTURE/<แพ็ก>/` | มีอะไรอยู่ที่ไหน |
| ก่อนแก้ตรรกะ | `SOFTWAREDESIGN/<แพ็ก>/` | เหตุผลการออกแบบและจุดเสี่ยง |
| เมื่อโครงสร้างเปลี่ยน | `test/structure.js`, `test/flowchart.js` | ดูไฟล์และ import แล้วอัปเดตเอกสาร |
| นาน ๆ ครั้ง | `test/api.js`, `test/scriptapi.js`, `test/changelog.js` | หา API หรืออ่าน changelog |

### 7.2 คำสั่งที่ใช้บ่อย

```bash
npm run check            # = npm run lint && node test/apicheck.js (lint ตาม package.json + ตรวจชื่อ API ทุกแพ็ก)
npm test                 # = npm run lint && node test/unit.js (ทุกไฟล์ใน test/units/)
npm run qa               # staticcheck + check + unit --record + leakcheck + bench + report
npm run bench            # = node test/bench.js
npm run leakcheck        # = node test/leakcheck.js
npm run report           # = node test/report.js
npm run index            # = node test/index.js (เขียน temp/index.json)
npm run mirror           # = node test/index.js --mirror
npm run docs -- --search=minecraft:destructible_by_mining
npm run schemas -- --schema=Block
node test/gpt.js --prompt "คำถามโค้ด"           # ถาม ChatGPT ใน Edge (ต่อแชทเดิม), เซฟ .md ใน test/gpt-data/
node test/gpt.js --prompt "คำถามโค้ด" --new     # เปิดแชทใหม่ใน Edge แทนการต่อแชทเดิม
node test/check-recipes.js                       # ตรวจ recipe identifier ทั่ว behavior_packs/
node test/staticcheck.js                         # ขั้นแรกของ npm run qa (รันเดี่ยวได้)

node test/unit.js cache           # รันเฉพาะชื่อที่ตรง (เช่น shared/cache)
node test/unit.js cache --record  # รันแล้วเก็บผลไว้ temp/test-record.json/.md
node test/unit.js --list          # ดูรายชื่อไฟล์ทดสอบ
node test/index.js --search=cache # หาไฟล์ตามชื่อใน behavior_packs/, test/units/, test/*-data/, temp/
node test/index.js --pack="Economy-Addon"  # scripts/tests ของแพ็กเดียว
node test/index.js --mirror       # = npm run mirror
node test/apicheck.js --path="behavior_packs/Economy-Addon/scripts"
```

### 7.3 คำสั่งของแต่ละเครื่องมือ

| ไฟล์ | ใช้ทำอะไร | ตัวอย่าง |
|---|---|---|
| `test/index.js` | ดัชนีรวมทุกแหล่ง: แพ็ก, scripts, tests, `test/*-data/`, เวอร์ชันใน `node_modules/@minecraft` (`--search`, `--pack`, `--mirror`, `--json`) เขียน `temp/index.json` | `node test/index.js --search=cache` |
| `test/unit.js` | รัน test ใน `test/units/` ผ่าน mock ของ `@minecraft/*` (`--list`, `--record` เขียน `temp/test-record.json/.md`) | `node test/unit.js cache --record` |
| `test/structure.js` | อ่านโครงสร้างโฟลเดอร์ (`--depth`, `--size`, `--dirs`, `--files`, `--all`, `--path`, `--keep`, `--packs`, `--save`) | `node test/structure.js "behavior_packs/Javascript For Bedrock BP" --depth=2` |
| `test/flowchart.js` | อ่าน import แล้วพิมพ์/บันทึก Mermaid ใน `test/flowchart-data/` (`--packs` = ทุกแพ็ก, `--no-save` = ไม่เขียนไฟล์, `--external`, `--no-groups`, `--json`, `--md`, `--out`, `--path`) | `node test/flowchart.js --packs` |
| `test/api.js` | ค้นชื่อ API ใน `.d.ts` ของ `node_modules/@minecraft/` (`--search`, `--module`, `--list`, `--json`) | `node test/api.js Player.teleport` |
| `test/bedrockdev.js` | อ่าน docs bedrock.dev (JSON) และ schema จาก GitHub, แคชใน `test/bedrockdev-data/` | `node test/bedrockdev.js --search=minecraft:tick` |
| `test/bedrock-schemas-check.js` | ตรวจ JSON ของแพ็กกับ schema ใน `node_modules/@minecraft/bedrock-schemas` | `node test/bedrock-schemas-check.js --schema=Block` |
| `test/scriptapi.js` | อ่าน Script API docs ของ Jayly, แคชใน `test/scriptapi-data/` (`--search`, `--module`, `--member`, `--beta`, `--json`, `--all`, `--deep`, `--list`) | `node test/scriptapi.js --search=teleport` |
| `test/changelog.js` | อ่าน changelog Bedrock, แคชใน `test/changelog-data/` (`--sections`, `--section`, `--grep`, `--json`, `--list`, `--refresh`, `--no-mirror`) | `node test/changelog.js 26.70 --section=API` |
| `test/gpt.js` | ถาม ChatGPT บน chatgpt.com ใน Edge ผ่าน browse CLI (`--prompt`, `--new`, `--chat=URL`, `--file=PATH` แนบไฟล์ซ้ำได้, `--out=NAME`, `--timeout=SEC`) เซฟ Q&A เป็น `.md` ใหม่ใน `test/gpt-data/` + `session.json` (บังคับ Edge, แท็บ `gpt-chat` keepOpen, ดูหัวข้อ 7.8) | `node test/gpt.js --prompt "system.runInterval ยกเลิกยังไง"` |
| `test/check-recipes.js` | ตรวจ identifier ที่ recipe อ้าง เทียบ item/block ที่ declare ใน world (ไม่มี argument; vanilla `minecraft:` เก็บจาก `@minecraft/vanilla-data` ถ้ามีติดตั้ง ไม่มีก็ข้ามชุด vanilla ไม่ให้ false-fail; exit 0 = ผ่าน) | `node test/check-recipes.js` |
| `test/staticcheck.js` | เช็ก static ที่ไม่ต้องใช้เครื่องมือเพิ่มและไม่ต้องเปิดเกม เป็นขั้นแรกของ `npm run qa` (`--json` ได้) | `node test/staticcheck.js` |

ค่าเริ่มต้น:

- `structure.js` อ่านทั้งโปรเจกต์
- `apicheck.js` อ่านทุก `behavior_packs/*/scripts`
- `flowchart.js` อ่าน `behavior_packs/Javascript For Bedrock BP/scripts`
- `unit.js` รันทุกไฟล์ใน `test/units/` (`--record` เขียน `temp/test-record.json/.md`)
- `index.js` สร้าง `temp/index.json` (`--search`/`--pack` อ่านอย่างเดียว, `--mirror` ตรวจอย่างเดียว)
- `bedrockdev.js` อ่าน docs stable
- `bedrock-schemas-check.js` อ่าน `behavior_packs/` และ `resource_packs/`
- `api.js` อ่านทุกโมดูลใน `node_modules/@minecraft/`
- `scriptapi.js` ไม่มี target = รายชื่อโมดูล, `changelog.js` ต้องระบุเวอร์ชัน
- `gpt.js` ต้องระบุ `--prompt` เสมอ; ไม่ใส่ `--new`/`--chat` = ต่อแชทเดิมในแท็บ `gpt-chat` ของ Edge
- `check-recipes.js` ไม่มี argument: อ่าน recipe ทั่ว `behavior_packs/` เทียบ item/block ที่ declare ไว้ (+ ชุด vanilla ถ้ามี `@minecraft/vanilla-data`)

ทุกตัวมี `--help` ยกเว้น `check-recipes.js` (ไม่มี argument, รันตรวจอย่างเดียว)
ตัวที่มี `--json`: `api.js`, `apicheck.js`, `bedrockdev.js`, `index.js`,
`bedrock-schemas-check.js`, `changelog.js`, `flowchart.js`, `scriptapi.js`, `staticcheck.js`
(`unit.js`, `structure.js`, `changelog.js`, `gpt.js` และ `check-recipes.js` ไม่มี) ต่อท้าย: `flowchart.js` พิมพ์ Mermaid เป็นค่าเริ่มต้น

### 7.4 JSON docs และ schema

`test/bedrockdev.js` อ่าน docs ของ bedrock.dev เป็น Markdown
(`/docs/stable/<Page>.md`) และแคชไว้ที่ `test/bedrockdev-data/`

- `--files` = รายชื่อหน้า, `--versions` = เวอร์ชันใน docs
- `<Page>` = หัวข้อในหน้า, `--section=NAME` = เนื้อหาส่วนนั้น
- `--search=TEXT` = ค้นทุกหน้า, `--page=NAME` = จำกัดหน้า
- `--beta` หรือ `--version=1.26.60.5` (หน้าเวอร์ชันเป็น HTML ไม่มี `.md`)
- `--schemas` = รายชื่อ schema
- `--schema=NAME --path=a/b` = ดู field ใน schema
- `--sample` = พิมพ์ JSON ตัวอย่าง
- ครั้งแรกที่ค้นทุกหน้าจะดาวน์โหลดประมาณ 2 MB

`test/bedrock-schemas-check.js` เทียบไฟล์ JSON กับ
`node_modules/@minecraft/bedrock-schemas/catalog.json` ด้วย ajv

- `--list`, `--schema=NAME`, `--skip=NAME`, `--path=PATH`
- `--limit=N`, `--all`, `--quiet`, `--json`
- glob หลายตัวตรงไฟล์เดียว ใช้ตัวที่เฉพาะที่สุด
  (`recipes/items/...` เป็น Recipe ไม่ใช่ Item)
- exit 0 = ไม่มีปัญหา, 1 = เจอปัญหา, 2 = argument ผิด
- แพ็ก 1.26.70 มี schema Recipe แค่ brewing mix และขาด
  `schemas/common/expression.schema.json`
  เครื่องมือใช้ stub แบบยอมรับทุกค่าและเตือนหนึ่งครั้ง
- ไฟล์ JSON UI ที่มีคอมเมนต์ถูกนับเป็น JSON ไม่ถูกต้อง
  เพราะ Bedrock อ่านคอมเมนต์ได้

### 7.5 unit test

`node test/unit.js` เรียก `node --test` พร้อม `--import test/units/hooks.mjs`
hooks จะ map `@minecraft/server`, `@minecraft/server-ui` และ
`@minecraft/server-admin` ไปที่ stub ใน `test/units/mock/`
สคริปต์ใน `behavior_packs/` จึง import เข้ามาทดสอบได้ตรง ๆ

- ไฟล์ทดสอบ: `test/units/**/*.test.js` (ES module)
- โฟลเดอร์ใน `test/units/` เป็น mirror ของ `behavior_packs/<แพ็ก>/scripts/`:
  ไฟล์ `scripts/foo/bar.js` มี test ที่ `test/units/<แพ็ก>/scripts/foo/bar.test.js`
  และ test จะ import โค้ดจริงจาก `behavior_packs/` ไม่คัดลอกโค้ดเกมเข้า test
  ส่วน `mock/`, `hooks.mjs` และ `imports.test.js` อยู่ที่ `test/units/` ตามเดิม
- ตรวจโครงนี้ด้วย `node test/index.js --mirror` (หรือ `npm run mirror`)
  mirror ตรวจจาก import จริง ไม่ได้จับชื่อไฟล์ตรงตัว เพราะบาง test
  เช่น `simulation.test.js` ขับ `scripts/main.js` ของแพ็กนั้น
- สถานะ mirror ณ 13 ธ.ค. 2026: **ผ่าน** — `Mirror ok: every test imports a
  real behavior_packs/ file.` (รัน `node test/index.js --mirror` จริง exit 0)
- `test/units/mock/` เป็น stub ของ `@minecraft/*` (ดู `test/units/mock/README.md`)
  ค่า enum อ่านจากไฟล์ `.d.ts` จริงใน `node_modules/@minecraft/*`
  ผ่าน `test/units/mock/api-from-node-modules.js`
  ตัวช่วยสร้างวัตถุปลอม: `makePlayer`, `makeItem`, `makeBlock`,
  `makeEntity`, `makeContainer`, `makeDimension`
  และตัวช่วยยิง event/เลื่อนติ๊ก: `__test.emit`, `__test.emitWorld`,
  `__test.advanceTicks`, `__test.reset`, `__test.worldPlayers`
- แพ็กที่มี `support.js` ที่ `test/units/<แพ็ก>/support.js`:
  `Javascript For Bedrock BP` (โหลดแพ็กจริง, ยิง event, จับ console)
  และ `Economy-Addon` (สร้าง shop/chest ปลอมจากโค้ดจริง)
- เรียกเฉพาะไฟล์: `node test/unit.js datetime` / ดูรายชื่อ: `--list`
- เก็บผลรัน: `node test/unit.js --record` เขียน `temp/test-record.json`
  และ `temp/test-record.md` (batch ที่พังจะรันซ้ำทีละไฟล์ ให้รู้ว่าพังไฟล์ไหน)
  โค้ด test ไม่ย้ายไป `temp/` — `temp/` เก็บแค่ผลรัน ให้ดู `temp/README.md`
- ทั้งชุดมี 306 ไฟล์ (`node test/unit.js --list`): test มือเขียน 303 ไฟล์ในแพ็ก
  + `test/units/imports.test.js`, `test/units/leak.test.js` และ
  `test/units/ingame-report.test.js` ที่ root ของ `test/units/`
  `imports.test.js` import สคริปต์ทุกไฟล์ใน
  `behavior_packs/<แพ็ก>/scripts/**/*.js` (300 ไฟล์) แยก test ต่อไฟล์
  ให้เห็นชื่อไฟล์ที่พัง test กลุ่มนี้ตรวจแค่ว่าโหลดผ่าน mock ได้
  ไม่ได้ตรวจค่าที่ export

| แพ็ก | scripts | tests มือเขียน | หมายเหตุ |
|---|---:|---:|---|
| `Javascript For Bedrock BP` | 249 | 253 | ทุกสคริปต์มี test ชื่อตรงแล้ว (`no-hand-test=0` จาก `node test/index.js` ณ 13 ธ.ค. 2026); 253 ไฟล์เพราะบางระบบแตกเทสต์ย่อยหลายไฟล์ |
| `Economy-Addon` | 31 | 31 | `listeners.test.js` import `scripts/events/listeners.js` ตรง ๆ |
| `ArmoredElytras (Addon)` | 5 | 5 |  |
| `VisualHD (Addon)` | 7 | 7 |  |
| `SilentHill (Addon)` | 3 | 3 |  |
| `IngameQA BP` | 1 | 0 | ไม่มี test มือเขียน โหลดผ่าน `imports.test.js` |
| `CampfireCreations BP` | 1 | 1 |  |
| `CustomFrames (Addon)` | 1 | 1 |  |
| `FoodExpanded (Addon)` | 1 | 1 |  |
| `PlayerHeads (Addon)` | 1 | 1 |  |
| แพ็กข้อมูลล้วน 13 แพ็ก | 0 | 0 | ไม่มี scripts ให้ test |

จำนวนนี้มาจาก `node test/index.js` (เขียน `temp/index.json`)
- ผลรันล่าสุดที่บันทึกไว้: `temp/test-record.json` **PASS 306/306 ไฟล์**
  (`node test/unit.js --record` รันจริง 13 ธ.ค. 2026: 390 tests, pass 390,
  fail 0) — 3 ไฟล์ที่เคยพัง (`graveStones/core/spawner.test.js`,
  `jobs/core/events.test.js`, `plugin/title/names.test.js`) แก้แล้ว
- ตัวอย่าง test ที่ตรวจค่าจริง (มีอีกมาก): `shared/datetime.test.js`,
  `shared/cache.test.js`, `shared/jobQueue.test.js`, `shared/block.test.js`,
  `shared/database.test.js`, `shared/player.test.js`, `shared/enchant.test.js`,
  `shared/durability.test.js`, `events/utils.test.js`, `events/registry.test.js`,
  `events/interval.test.js`, `module/banPlayers/utils/format.test.js`,
  `module/inventorySorter/utils/formatter.test.js`,
  `module/welcome/core/dayCounter.test.js`,
  `module/playerTime/PlayerTimeUtils.test.js`,
  `module/AFKCinematic/utils/math.test.js`,
  `module/graveStones/utils/location.test.js`,
  `module/protection/utils/validation.test.js`, `module/dropheads/util.test.js`
- สคริปต์ที่ไม่มี test มือเขียน: โหลดผ่าน `imports.test.js` เท่านั้น
  ปัจจุบันเหลือไฟล์เดียวคือ `IngameQA BP/scripts/main.js` (แพ็กวัดในเกมจริง
  ไม่มีเทสต์ใต้ mock) — `node test/index.js` รายงาน `no-hand-test=1`
  รวมทุกแพ็ก ณ 13 ธ.ค. 2026
- stub `@minecraft/server`: `world`, `system`, `scoreboard`, enum จาก `.d.ts`
  จริง (`GameMode`, `Difficulty`, `EntityDamageCause`, `ItemComponentTypes`,
  `BlockComponentTypes`, `EntityComponentTypes`, `EquipmentSlot`,
  `HudVisibility`, `HudElement`, `EasingType`, `CustomCommandParamType`
  ฯลฯ) และคลาสปลอม `ItemStack`, `BlockPermutation`, `BlockVolume`,
  `MolangVariableMap`, `EnchantmentType`, `ItemEnchantableComponent`,
  `BlockTypes`, `EnchantmentTypes` และ `__test`
  (`emit`, `emitWorld`, `emitStartup`, `advanceTicks`, `reset`, `worldPlayers` รายละเอียดใน `test/units/mock/README.md`)
- stub `@minecraft/server-ui`: `ActionFormData`, `MessageFormData`,
  `ModalFormData`, `FormCancelationReason` และ `__test`
  (`test/units/mock/minecraft-server-ui.js`)
- stub `@minecraft/server-admin`: `kickPlayer`, `transferPlayer`
  (`test/units/mock/minecraft-server-admin.js`)
- hooks ไม่เติม `.js` ให้: import ในสคริปต์ต้องเขียน `./utils.js` เสมอ
- เพิ่ม stub เมื่อสคริปต์ที่ทดสอบเรียก API ที่ยังไม่มี เช่น
  `world.getDefaultSpawnLocation()` (`test/units/mock/minecraft-server.js`)
- ยังไม่มี test ของพฤติกรรมที่ต้องเปิดเกม (เช่น ลำดับ event จริง) ดู `TODO.md`

### 7.6 ผล apicheck ล่าสุด

ตรวจแบบ per-pack ตามเวอร์ชันที่แต่ละแพ็กประกาศ (300 ไฟล์): ไม่เจอชื่อ API ที่ผิด
(`OK: no unknown name.`) รวมการตรวจ `@minecraft/server-ui` แยกตามเวอร์ชันที่แพ็กประกาศ
(ยืนยันด้วย `npm run check` รันจริง 13 ธ.ค. 2026: lint + apicheck ผ่าน exit 0)

ไฟล์ type เก่า 6 ไฟล์ใน `test/bedrocknpm-data/` ต้อง commit ไว้ใน repo:
`server-1.12.0.d.ts`, `server-1.17.0.d.ts`, `server-2.1.0.d.ts`, `server-2.2.0.d.ts`,
`server-2.6.0.d.ts` และ `server-ui-1.3.0.d.ts` เพื่อให้ fresh clone รัน
`npm run check` ออฟไลน์ได้โดยไม่ต้องโหลดไฟล์ ignore เฉพาะไฟล์ beta ที่มาจาก
`node_modules` (`server-2.13.0-beta*.d.ts`, `server-ui-2.5.0-beta*.d.ts`)
แพ็กหลักใช้ไฟล์ beta จาก `node_modules` หลัง `npm install`
(ในเครื่องนี้โฟลเดอร์เดียวกันอาจมีไฟล์ที่ 7 คือ
`server-2.13.0-beta.1.26.70-stable.d.ts` อยู่ด้วย แต่ `.gitignore` กันไว้
ไม่ commit — ชุดที่ commit มี 6 ไฟล์ตามรายชื่อข้างบน)

### 7.7 อุปกรณ์วัด performance / memory (ใต้ mock ได้ ไม่ใช่ตัวเลขในเกม)

`test/bench.js`, `test/leakcheck.js` และ `test/report.js` ทำงานใต้ mock
แบบเดียวกับ `test/unit.js` ไม่ต้องเปิดเกมและไม่วัดเวลา/หน่วยความจำ/TPS ในเกมจริง
ตัวเลขทั้งหมดที่เครื่องมือเหล่านี้ให้เป็นเวลา Node.js ใต้ mock เท่านั้น
ห้ามเอาไปอ้างเป็น TPS, CPU หรือ RAM ในเกม

| ไฟล์ | ทำอะไร | วิธีรัน |
|---|---|---|
| `test/bench.js` | หา `*.bench.test.js` ทุกไฟล์ รันซ้ำ (`--repeats=N` ค่าเริ่มต้น 3) ใต้ mock แล้วพิมพ์ตาราง median/avg/max พร้อม `problems` เมื่อโหลดเกินเกณฑ์ (`--json` สำหรับ `report.js`) | `npm run bench` |
| `test/units/Javascript For Bedrock BP/scripts/perf.bench.test.js` | scenario ที่ `bench.js` ใช้: ผู้เล่น 1/5/16/40/60 คน (join + 10 ติ๊ก), cache ต่อติ๊ก, sorter 500 ชิ้น | รันจาก `bench.js` เป็นหลัก |
| `test/leakcheck.js` | รัน `test/units/leak.test.js` ในโปรเซสแยก อ่านผลจากไฟล์ชั่วคราวเฉพาะรอบ (`OK: no leak.`) | `npm run leakcheck` |
| `test/report.js` | Orchestrator อ่านผล static/API/unit/bench/leak อย่างเดียวแล้วพิมพ์ Verdict PASS/WARNING/FAIL รายหัวข้อ (มี `--write` เขียน `temp/report.md`, `--skip-live` ไม่รันคำสั่งใหม่ ใช้ไฟล์ผลเดิม) | `npm run report` |
| `test/ingame-report.js` | จำลองคำสั่ง `!qa` (60 วินาที / 40 คน) ใต้ mock ตรวจสูตรคำนวณ state machine ให้ถูก | `npm run ingame` |
| `behavior_packs/IngameQA BP/` | แพ็กวัดในเกมจริงบน BDS ใช้ `system.currentTick` + `Date.now()` คำนวณ TPS และ `world.getDynamicPropertyTotalByteCount()` วัดขนาดข้อมูล ยังไม่เปิดใน `world_behavior_packs.json` โดยตั้งใจ (opt-in) | เปิดตาม `README.md` ของแพ็กนั้นแล้วทำ `!qa start` |

- **ข้อจำกัด — เลข mock ไม่ใช่ TPS ในเกม**: bench/leak/report ทั้งหมดรันใต้ mock ใน Node.js
  ตัวเลขเวลาเป็นเวลา Node เท่านั้น ไม่ใช่ TPS/CPU/RAM ในเกม (Script API ไม่มี heap/RAM ให้อ่าน)
  ตัวเลขดังกล่าวใช้เทียบกันเองระหว่างรอบรันเพื่อจับ regression เท่านั้น
  TPS ในเกมจริงวัดได้จาก `IngameQA BP` เท่านั้น (สูตร `(tickDelta*1000)/wallMs`)
  และต้องเปิด BDS ให้คนจริง 40 คนเข้าไปก่อน
- **`npm run qa`** = `node test/staticcheck.js && npm run check && node test/unit.js --record && node test/leakcheck.js && node test/bench.js && node test/report.js`
  (ตาม `package.json`) คือชุดตรวจก่อนส่งงานแบบครบวงจรของโปรเจกต์นี้
- **ไฟล์ชั่วคราวไม่ชนกัน**: bench/leak/ingame สร้างชื่อไฟล์เฉพาะรอบ (`pid` + เวลา + สุ่ม) ใน
  `os.tmpdir()` เช่น `smp-dev-bench-<pid>-<time>-<random>.json` แล้วส่งทาง env
  (`SMP_DEV_BENCH_FILE` / `SMP_DEV_LEAK_FILE` / `SMP_DEV_INGAME_FILE`) ลบหลังอ่าน
  รันตรงด้วย `node test/unit.js perf.bench` ใช้ไฟล์ `smp-dev-bench-<pid>.json` แล้วลบเองหลังจบ
  ดังนั้นรันพร้อมกันหลายโปรเซสได้โดยผลไม่ปนกัน
- **Multiplayer/Regression เป็น PASS ได้เฉพาะเมื่อมีหลักฐานจริง**: Multiplayer ต้องมี bench
  `players-40` + `players-60` ที่ `problems` ว่าง และ `multiplayer.test.js` ผ่านในบันทึกปัจจุบัน
  Regression เทียบไฟล์ที่พังรอบนี้กับไฟล์ที่พังรอบก่อนที่บันทึกใน `temp/test-record-prev.json`
  (สร้างโดย `report.js --write` / `npm run qa` ก่อนรีเฟรช `temp/test-record.json`)
  ขาดหลักฐานอย่างใดอย่างหนึ่ง = WARNING ไม่ใช่ PASS เสมอ
- **bench มีเกณฑ์โหลดเกินของตัวเอง**: scenario ที่กิน callback ต่อติ๊กหรือเวลา median สูงกว่าเกณฑ์
  จะโผล่ในคอลัมน์ `problems` ของ `bench.js` และทำให้หัวข้อ Multiplayer ของ `report.js` เป็น FAIL
  ไม่ใช่แค่เตือน (ตัวเลข mock เหล่านั้นเท่านั้น ไม่ใช่ TPS ในเกม)

### 7.8 `gpt.js` — ถาม ChatGPT ใน Edge (เฉพาะเรื่องโค้ด)

เครื่องมือถามคำตอบเรื่องโค้ดจาก chatgpt.com โดยใช้ Edge ของเครื่องนี้ผ่าน browse CLI
**(ไม่ใช่แหล่งความจริง — คำตอบต้องตรวจกับเอกสารทางการ/ไฟล์ `.d.ts`/เทสต์ก่อนใช้)**

- **บังคับ Edge เท่านั้น**: เช็กจาก `browse status --json` ว่าต้องมี browser ที่ต่ออยู่
  และ id/name มีคำว่า Edge ไม่งั้นหยุดพร้อมข้อความให้เปิด Edge ต่อส่วนขยาย browse
  ทุกการเปิดแท็บ pin browser ตัวนั้น ไม่ใช้เบราว์เซอร์อื่นแทน
- แท็บชื่อ `gpt-chat` ตั้ง `keepOpen` ไว้ใช้ซ้ำข้ามรอบ: ไม่ใส่ `--new`/`--chat`
  = ต่อแชทเดิมในแท็บนั้น, `--new` เปิด `https://chatgpt.com/` ใหม่ในแท็บเดิม,
  `--chat=URL` เปิด URL แชทนั้นตรง ๆ (ตรวจ hostname ต้องเป็น `chatgpt.com`)
- ส่ง prompt ผ่าน argv ของ browse CLI (`spawnSync` แบบ args array ไม่ผ่าน shell)
  จึงรองรับข้อความไทยและเครื่องหมายคำพูด แนบไฟล์ได้ด้วย `--file=PATH` (ซ้ำได้) ก่อนส่ง
- รอคำตอบ: poll ข้อความผู้ช่วยทุก 1.5 วินาที ถือว่าจบเมื่อไม่ busy และข้อความ
  ไม่เปลี่ยนติดต่อกัน 8 วินาที (กันหยุดกลางสตรีมตอนตารางยาว) เกิน `--timeout`
  (ค่าเริ่มต้น 300 วินาที) ถือว่า error
- ผลลัพธ์: ไฟล์ `.md` ใหม่ใน `test/gpt-data/` (ชื่อจากวันที่ + slug ของ prompt
  หรือ `--out=NAME`) มีคำถาม คำตอบ และลิงก์แชท พร้อม `session.json` ไว้จำแชทล่าสุด
  โฟลเดอร์นี้อยู่ใน `.gitignore` ไม่ commit
- ต้องเตรียมก่อนรัน: เปิด Edge, ต่อส่วนขยาย browse, ล็อกอิน chatgpt.com
  ใน Edge นั้นไว้ก่อน (ถ้าไม่ล็อกอิน/ช่องพิมพ์ไม่ขึ้น สคริปต์หยุดพร้อมข้อความบอก)
  ตัว browse เองหาจาก `$BROWSE_BIN`, PATH หรือ `%USERPROFILE%\.local\bin\browse.exe`

## 8. dependency ของเครื่องมือ (package.json)

`package.json` เก็บ dependency ของเครื่องมือเท่านั้น ไม่เกี่ยวกับตัว addon

- `@minecraft/*` เป็น type definition ให้ `test/api.js` และ `test/apicheck.js`
- `@minecraft/bedrock-schemas` เก็บ JSON schema ให้ `test/bedrock-schemas-check.js`
- `ajv` เป็นตัวตรวจ JSON Schema ให้เครื่องมือเดียวกัน

### 8.1 `node_modules/@minecraft/bedrock-schemas` (1.26.70)

- `catalog.json` — 39 schema แต่ละตัวมี glob และ URL
  (`test/bedrock-schemas-check.js` อ่านไฟล์นี้)
- `schemas/` — 750 ไฟล์ JSON Schema draft-07 แยก `bp/`, `rp/`,
  `world/`, `common/`; `$ref` ชี้เฉพาะไฟล์ในแพ็ก ไม่มี ref ทางเน็ต
  - 46 ไฟล์มี `$id` เป็นชื่อสั้น เช่น `block/block_behavior_document`
    เครื่องมือตัด `$id` และ `$schema` ออก แล้ว resolve `$ref` จาก URL ของไฟล์
  - ขาด `schemas/common/expression.schema.json` แต่มี 3 ref ชี้ไป
    เครื่องมือใช้ stub แบบยอมรับทุกค่าและเตือนหนึ่งครั้ง
  - `schemas/bp/recipes/index.schema.json` เป็น brewing mix อย่างเดียว
    recipe ชนิดอื่นจึงไม่ผ่าน schema (ใช้ `--skip=Recipe`)
  - glob ใน catalog หลวม (`**/items/**` จับ `recipes/items/` ด้วย)
    เครื่องมือเลือก glob ที่เฉพาะที่สุด
- `types/` — `.d.ts` 907 ไฟล์ สำหรับ TypeScript ไม่ใช้ในเครื่องมือ
- `forms/` — form ของ editor tooling 2,177 ไฟล์ ไม่ใช้ในเครื่องมือ
- `test/bedrockdev.js` อ่าน schema จาก GitHub `Mojang/bedrock-schemas`
  (branch `main`) ไม่ได้อ่านจาก `node_modules`

### 8.2 การติดตั้ง

- ติดตั้ง: `npm install --legacy-peer-deps` (ต้องใส่ flag นี้ เพราะ
  `@minecraft/server-admin` ประกาศ peer เป็น `^1.17.0 || ^2.9.0`)
- `node_modules/` และ `package-lock.json` อยู่ใน `.gitignore`
- แคช `test/*-data/` ส่วนใหญ่ (รวม `test/bedrockdev-data/`) อยู่ใน `.gitignore`
  ยกเว้นไฟล์ type เก่า 6 ไฟล์ใน `test/bedrocknpm-data/` ที่ต้อง commit ใน repo
  เพื่อให้ fresh clone รัน `npm run check` ออฟไลน์ได้ ignore เฉพาะไฟล์ beta
  ที่มาจาก `node_modules` (`server-2.13.0-beta*.d.ts`, `server-ui-2.5.0-beta*.d.ts`)
  `test/gpt-data/` (ผลถาม ChatGPT) ก็ gitignored เช่นกัน (ดูหัวข้อ 7.8)
- ไม่มี `"type": "module"` เพราะ `test/*.js` เป็น CommonJS
  ส่วนไฟล์ทดสอบใน `test/units/` เป็น ES module
- เวอร์ชันใน `package.json` ต้องตรงกับ `manifest.json` ของ
  `Javascript For Bedrock BP` เมื่อมีการอัปเดต

## 9. Skill ที่ควรใช้

ติดตั้งใน `.agents/skills/` และล็อกใน `skills-lock.json`
มี 87 skill จาก 7 แหล่ง ไม่ต้องใช้ทั้งหมด ใช้เท่าที่จำเป็น:

| skill | ใช้เมื่อ |
|---|---|
| `caveman-explore` | เปิดโปรเจกต์ครั้งแรก หรือหาไฟล์ที่เกี่ยวข้องแบบอ่านอย่างเดียว |
| `systematic-debugging` | เจอบั๊กหรือสคริปต์พังในเกม ต้องหาสาเหตุก่อนแก้ |
| `surgical-patch` | แก้บั๊กเล็ก ให้แตะโค้ดน้อยที่สุด |
| `code-review` | ตรวจ diff ก่อน commit |
| `verification-before-completion` | ก่อนบอกว่างานเสร็จ ต้องมีหลักฐานจริง |

ไม่ต้องใช้: `setup-ts-deep-modules`, `setup-pre-commit`, `migrate-to-shoehorn`,
`tdd` (โปรเจกต์ไม่มี test runner), `writing-*` (ไม่ใช่งานเขียนบทความ)

เพิ่ม skill ใหม่: ติดตั้งลง `.agents/skills/<name>/SKILL.md`
แล้วบันทึกใน `skills-lock.json` ห้ามแก้ hash ด้วยมือ

## 10. เอกสารอื่น

- `README.md` — รายละเอียดระบบทั้งหมดของเซิร์ฟเวอร์ (แพ็ก, ระบบ, ไอเทม)
- `INDEX.md` — ลิงก์เอกสารและเครื่องมือภายนอก
- `GLOSSARY.md` — คำศัพท์เรื่องโค้ด (code components, quality, performance, folder structure, architecture, design, implementation)
- [Iced Fox Studios Tutorials](https://www.icedfoxstudios.com/tutorials/) — คู่มือภาษาอังกฤษเรื่อง Bedrock addon / Script API / troubleshooting อยู่ใน `INDEX.md` หมวด 6; ไม่ใช่เอกสารทางการ ห้ามอ้าง API จากที่นี่โดยไม่ตรวจเอกสารทางการ / `test/scriptapi.js` / ไฟล์ `.d.ts` ก่อน

## 11. เอกสารแยกตามแพ็ก (3 ชั้น)

สามโฟลเดอร์นี้มีหนึ่งโฟลเดอร์ต่อหนึ่งแพ็ก ชื่อตรงกับ `behavior_packs/`
อ่านตามลำดับ ARCHITECTURE → SOFTWAREDESIGN → IMPLEMENTATION ก่อนแก้โค้ด

| โฟลเดอร์ | ไฟล์ในแต่ละแพ็ก | ตอบคำถาม | ใช้เมื่อ |
|---|---|---|---|
| `ARCHITECTURE/` | `ARCHITECTURE.md` | มีอะไรอยู่ที่ไหน (UUID, version, โครงสร้าง, เนื้อหา) | เริ่มงานในแพ็ก |
| `SOFTWAREDESIGN/` | `SOFTWAREDESIGN.md` | ทำไมออกแบบอย่างนี้ (หน้าที่, การไหล, จุดเสี่ยง) | จะแก้ตรรกะ |
| `IMPLEMENTATION/` | `IMPLEMENTATION.md` | ลงมืออย่างไร (ไฟล์ที่ต้องแตะ, ขั้นตอน, คำสั่งตรวจ) | แก้แพ็ก |

แต่ละชั้นมี `README.md` เป็นสารบัญ (`ARCHITECTURE/README.md`,
`SOFTWAREDESIGN/README.md`, `IMPLEMENTATION/README.md`)
ไฟล์ที่ root เป็น index ของแต่ละชั้น: `ARCHITECTURE.md`,
`DESIGN.md` (ของ `SOFTWAREDESIGN/`) และ `IMPLEMENTATION.md`
แต่ละชั้นมี 22 โฟลเดอร์แพ็ก + `README.md` (23 ไฟล์)

ข้อมูลใน `ARCHITECTURE/` มาจาก `test/structure-data/` และ
`test/flowchart-data/` ถ้าโครงสร้างแพ็กเปลี่ยน ให้สร้างใหม่ด้วย
`node test/structure.js --packs --save` และ `node test/flowchart.js --packs`
แล้วแก้เอกสารของแพ็กนั้นให้ตรง
