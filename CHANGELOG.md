# CHANGELOG.md — ประวัติงาน (Sleeplite SMP)

บันทึกเฉพาะงานที่ทำจริงและตรวจแล้ว วันที่รูปแบบ พ.ศ. ย่อ

## 13 ธ.ค. 2026

### unit test ครบทุกสคริปต์ของ `Javascript For Bedrock BP`

- เขียน test ใหม่ 50 ไฟล์ใน `test/units/Javascript For Bedrock BP/scripts/`
  ครอบคลุมระบบ `shared/jobQueue`, `shared/connectedScan`, `plugin/title`,
  `plugin/spongeAbsorption`, `plugin/help`, `plugin/setting`,
  `module/zoom`, `module/emotes`, `module/graveStones`, `module/jobs`,
  `module/rewards` และไฟล์ `index.js` ของอีก 16 โมดูล
- ผล: สคริปต์ 249 ไฟล์มี test ชื่อตรงครบ (`no-hand-test=0`)
  รวม test ของแพ็ก 253 ไฟล์
- แก้ test ที่พัง 3 ไฟล์: `module/graveStones/core/spawner.test.js`,
  `module/jobs/core/events.test.js`, `plugin/title/names.test.js`
  และแก้ path import/assertion อีก 4 จุด
- ตรวจแล้ว: `node test/index.js --mirror` ผ่าน,
  `node test/unit.js --record` PASS 306/306 ไฟล์ (390 tests, fail 0)

### เอกสาร

- อัปเดตตัวเลขและตารางใน `AGENTS.md` ให้ตรงของจริง (249 scripts, 253 tests,
  mirror ผ่าน, unit PASS 306/306)
- แยก `AGENTS.md` เป็น `MEMORY.md`, `PLAN.md`, `TODO.md`, `CHANGELOG.md`
  โดย `AGENTS.md` เหลือเป็นดัชนีและกฎเหล็ก

### ตรวจรวม

- `npm run qa` ผ่าน exit 0: staticcheck (300 ไฟล์) + check (lint + apicheck)
  + unit --record (306/306) + leakcheck (`OK: no leak.`)
  + bench (9 scenarios) + report (`Verdict: PASS`, 7/7 sections)
  ผลอยู่ใน `temp/qa-report.md`

## ก่อน 13 ธ.ค. 2026 (วันที่ไม่ระบุในเอกสารเดิม)

- เพิ่มเครื่องมือ `test/bench.js`, `test/leakcheck.js`, `test/report.js`
  และ `test/ingame-report.js` ทำงานใต้ mock
- เพิ่มแพ็ก `IngameQA BP` สำหรับวัดในเกมจริง (ยังไม่เปิดใน
  `world_behavior_packs.json` โดยตั้งใจ)
- รวมกฎ admin ไว้ที่ `isAdmin` ใน `shared/player.js` ที่เดียว
  ลบสำเนา `Economy-Addon/utils/permission.js`
- ตรวจ apicheck ตามเวอร์ชันที่แต่ละแพ็กประกาศ: ไม่เจอชื่อ API ที่ผิด
