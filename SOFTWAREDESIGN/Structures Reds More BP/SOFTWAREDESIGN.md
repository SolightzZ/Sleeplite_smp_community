# Software Design — Structures Reds More BP

## หน้าที่

เพิ่มสิ่งปลูกสร้าง 21 แบบ (pyramid, sphinx, patheon, oracle, tower, camp)
พร้อมมอนที่เกิดในโครงสร้าง

## การออกแบบข้อมูล

```
features/<name>_mcstructure.json        21 ไฟล์
feature_rules/<name>_feature_rules.json 22 ไฟล์
structures/<name>.mcstructure           21 ไฟล์
functions/red_structures.mcfunction     สั่งวางโครงสร้างทั้งชุด
functions/spawn_*.mcfunction            9 ไฟล์ สั่งเกิดมอน
loot_tables/chests/
```

## การตัดสินใจสำคัญ

- **แยกมอนออกเป็น mcfunction ต่อชนิด** (`spawn_zombie`, `spawn_pillager`, …)
  ทำให้เปลี่ยนของที่เกิดได้โดยไม่แตะโครงสร้าง
- **`red_structures.mcfunction` เป็นตัวสั่งวางทั้งชุด** — ใช้ทดสอบหรือ
  สร้างด้วยคำสั่ง ไม่ต้องรอการเกิดตามธรรมชาติ
- **oracle มีหลายขนาด** (`oracle`, `oracle2`, `oracle2m`, `oraclebig`,
  `oracleflower`) เป็น variant ด้วย identifier แยก

## จุดเสี่ยง

- 22 feature rule ต่อ 21 feature — `oracle2m` ไม่มี feature คู่กัน
  อาจเป็นของค้างหรือ rule ที่เขียนผิด
- suffix ไม่ตรงกัน (`_feature_rules.json` พหูพจน์ vs `_feature_rule.json`
  ของแพ็กอื่น) อ่านเร็ว ๆ สับสนได้
- mcfunction ต้องมี `/` นำหน้า ไม่งั้นทั้งไฟล์ไม่ทำงาน

## จุดขยาย

เพิ่มโครงสร้าง = feature + feature rule + structure ชื่อฐานเดียวกัน
เพิ่มมอนในโครงสร้าง = แก้ `spawn_<mob>.mcfunction` ไม่ต้องแก้ mcstructure
