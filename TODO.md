# TODO.md — งานที่ยังค้าง (Sleeplite SMP)

อัปเดต ณ 13 ธ.ค. 2026 เรียงตามความสำคัญ

## ต้องทำ

- [ ] **ทดสอบในเกมจริง** — ยังไม่เคยรัน `IngameQA BP` บน BDS
  ต้องเปิด BDS ให้คนจริง 40 คนเข้า แล้วทำ `!qa start`
  ขั้นตอนอยู่ใน `behavior_packs/IngameQA BP/README.md`
  ยังไม่มีตัวเลข TPS/CPU/RAM ในเกมจริงเลย
- [ ] **test มือเขียนของ `IngameQA BP/scripts/main.js`** — ตอนนี้มีแต่
  `imports.test.js` (โหลดผ่าน mock เท่านั้น) `node test/index.js`
  รายงาน `no-hand-test=1`

## ควรทำ

- [ ] **test พฤติกรรมที่ต้องเปิดเกม** — เช่น ลำดับ event จริง, UI จริง
  ตอนนี้ mock ตรวจได้แค่ตรรกะ ไม่ตรวจพฤติกรรมในเกม
- [ ] **schema ที่ยังขาด** — แพ็ก 1.26.70 มี schema Recipe แค่ brewing mix
  และขาด `schemas/common/expression.schema.json`
  ต้องรัน `npm run schemas` ด้วย `--skip=Recipe` ไปก่อน
  จน Mojang อัปเดต schema

## รู้ไว้ ไม่ต้องแก้

- warning `MODULE_TYPELESS_PACKAGE_JSON` ตอนรัน `test/unit.js`
  เกิดเพราะ `package.json` ไม่มี `"type": "module"` (ตั้งใจ:
  `test/*.js` เป็น CommonJS) — ไม่ทำให้ test fail
- ตัวเลข benchmark เป็นเวลา Node ใต้ mock ใช้เทียบ regression เท่านั้น
  ไม่ใช่ TPS ในเกม
