# PLAN.md — ขั้นตอนทำงาน (Sleeplite SMP)

ลำดับงานมาตรฐานของโปรเจกต์นี้ ข้อเท็จจริงอยู่ที่ `MEMORY.md`

## 1. เริ่มงาน

1. อ่าน `MEMORY.md` หัวข้อ 1–6 (แพ็ก, เวอร์ชัน, กฎโค้ด, ข้อควรระวัง)
2. เปิดเอกสารของแพ็กตามลำดับ: `ARCHITECTURE/<แพ็ก>/` → `SOFTWAREDESIGN/<แพ็ก>/` → `IMPLEMENTATION/<แพ็ก>/`
3. ถ้าไม่แน่ใจโครงสร้าง ให้รัน `node test/structure.js`
4. เปิด `manifest.json` ของแพ็กนั้นก่อนแตะ dependency ทุกครั้ง

## 2. เพิ่มฟีเจอร์ใหม่ (Javascript For Bedrock BP)

1. สร้างไฟล์ใน `module/` หรือ `plugin/`
2. import จาก `main.js` หรือ router ที่ตรงกับ event
3. ถ้าฟีเจอร์ต้องรับ event ให้เพิ่มใน router ของ event นั้น
   ไม่ผูก listener ใหม่ใน `main.js`
4. เขียน test ที่ `test/units/<แพ็ก>/scripts/<path เดียวกัน>.test.js`
   (mirror path, import โค้ดจริง ไม่คัดลอกโค้ด)

## 3. อัปเดตเวอร์ชัน

1. อ่าน changelog: `node test/changelog.js <version>`
2. เทียบ API: `node test/scriptapi.js --module=server --beta`
3. แก้ `min_engine_version` และ `dependencies` ใน manifest ของแพ็กที่กระทบ
4. อัปเดต `world_behavior_packs.json` / `world_resource_packs.json` ให้ตรง
5. อัปเดตตารางใน `README.md` และหัวข้อ 3 ของ `MEMORY.md`

## 4. ตรวจก่อนส่ง

1. `npm run check` — = lint + apicheck; ต้องไม่มี lint error และไม่มีชื่อ API ที่ผิด
2. `npm test` — = lint + unit; ถ้าแก้ไฟล์ที่มี test ให้รัน test ที่ตรงกับไฟล์นั้น
   และเก็บผลด้วย `node test/unit.js --record`
2a. `npm run mirror` — ถ้าแตะโครง `test/units/` หรือเพิ่ม/ลบ test
3. `node test/check-recipes.js` — ถ้าแก้ JSON ของ recipe/item/block
   (exit 0 = identifier ทุกตัวที่ recipe อ้างมีจริง)
4. `npm run schemas` — ถ้าแก้ JSON ของแพ็ก
   (exit 1 = เจอปัญหา; ใช้ `--skip=Recipe` เพราะ schema Recipe ยังไม่ครบ)
5. ตรวจ JSON ที่แก้ให้ parse ได้ เช่น
   `node -e "JSON.parse(require('fs').readFileSync('path/manifest.json','utf8'))"`
6. เกม: reload world แล้วดู `mc.log` ที่ root ถ้าเปิดเกมทดสอบได้
7. บอกผู้ใช้ว่าอะไรที่ยังไม่ได้ทดสอบในเกมจริง

ทางลัด: `npm run qa` = staticcheck + check + unit --record + leakcheck + bench + report
ใช้เมื่อต้องตรวจครบวงจร และอ่านสรุปที่ `temp/qa-report.md`

## 5. กฎการรายงานผล

- ห้ามอ้างผล test ที่ไม่ได้รันจริง อ้างได้เฉพาะไฟล์ที่รันแล้ว
  (เช่น `node test/unit.js --record` หรือ `npm run qa`)
- ตัวเลข bench/leak/report เป็นเวลา Node ใต้ mock ไม่ใช่ TPS/CPU/RAM ในเกม
  ห้ามอ้างเป็นประสิทธิภาพในเกม
- ถ้าไม่ได้ดู UI ในเกม ให้บอกว่าไม่ได้ตรวจ

## 6. เมื่อโครงสร้างเปลี่ยน

รัน `node test/structure.js --packs --save` และ `node test/flowchart.js --packs`
แล้วแก้ `ARCHITECTURE/`, `SOFTWAREDESIGN/`, `IMPLEMENTATION/` ของแพ็กนั้นให้ตรง
และอัปเดต `MEMORY.md` ถ้าตัวเลขหรือตารางเปลี่ยน
