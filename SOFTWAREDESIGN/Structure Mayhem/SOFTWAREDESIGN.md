# Software Design — Structure Mayhem

## หน้าที่

เพิ่มสิ่งปลูกสร้าง 100+ แบบให้เกิดตามไบโอม (237 mcstructure)

## การออกแบบข้อมูล 3 ชั้น

```
structures/<name>.mcstructure          ตัวโครงสร้าง (ไบนารี)
features/<name>_mcstructure.json       อ้าง structure + องศาการหมุน
feature_rules/<name>_feature_rule.json ไบโอม, ความถี่, เงื่อนไขพื้นผิว
functions/*.mcfunction                 สั่งประกอบชิ้นส่วน/เกิดมอน
loot_tables/                           ของในหีบ
```

## ระบบการตั้งชื่อ

`<ไบโอม/ธีม><ชนิด><เลข>` เช่น `acaciaballoon1`, `birchbuilding3`,
`cherrytent`, `coldruins2`, `desertpyramid`

- 1 ธีมมี 4 ชนิดซ้ำ ๆ: balloon, building, island, tent
- ชนิดพิเศษ: `darkdungeon`, `copperprison`, `amethystritual`, `brokenpearl`,
  `beesnest`, `chorusnest`

## การตัดสินใจสำคัญ

- **แยก 1 ไฟล์ต่อ 1 สิ่งปลูกสร้าง** — เพิ่ม/ลบโครงสร้างได้โดยไม่กระทบอื่น
  แลกกับจำนวนไฟล์มาก (487 JSON)
- **ไม่ฝังของในโครงสร้าง** — หีบใช้ loot table แยก เพื่อปรับของได้โดยไม่ต้อง
  สร้าง mcstructure ใหม่
- `min_engine_version` 1.26.0 ต่ำกว่าแพ็กอื่นส่วนใหญ่ — เพื่อรองรับ
  feature rule ที่เก่ากว่า

## จุดเสี่ยง

- mcstructure แก้ด้วยมือไม่ได้ ต้องใช้ Blockbench หรือในเกม
- ชื่อ 3 ไฟล์ต้องตรงกัน แต่ feature rule มี suffix ต่างจาก feature
  (`_feature_rule.json` vs `_mcstructure.json`)
- จำนวนมาก ทำให้ตรวจด้วยตาไม่ไหว ใช้ `node test/structure.js` ช่วย

## จุดขยาย

เพิ่มโครงสร้าง = 3 ไฟล์ (structure, feature, rule) ชื่อฐานเดียวกัน
แล้วรัน `node -e "JSON.parse(...)"` ตรวจ JSON ทั้งสองไฟล์
