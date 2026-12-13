# Software Design — Structures Ancient Ruins BP

## หน้าที่

เพิ่มซากปรักหักพัง 6 แบบในไบโอมหญ้า พร้อมหีบสมบัติ

## การออกแบบข้อมูล

```
features/grass_ruins_N_feature_mcstructure.json   1 ไฟล์ต่อ ruin
feature_rules/grass_ruins_N_feature_rule.json     1 ไฟล์ต่อ ruin
structures/grass_ruins_N.mcstructure
structures/loot_chest_east / north / south / west.mcstructure
loot_tables/structures/
```

## การตัดสินใจสำคัญ

- **หีบแยกเป็น structure ของตัวเอง 4 ไฟล์ตามทิศ** — วางใน ruin ได้ตามทิศ
  โดยไม่ต้องสร้าง ruin ใหม่ 4 แบบ
- **1 ต่อ 1 ระหว่าง feature กับ feature rule** — ตั้งชื่อด้วยเลขเดียวกัน
  ทำให้จับคู่ได้ด้วยตา
- ไม่มี mcfunction — การวางทั้งหมดเกิดจาก feature rule

## จุดเสี่ยง

- ถ้าหีบ East/West ถูกวางซ้อนทิศผิด ของจะไปอยู่ผิดที่แต่ไม่ error
- `loot_tables/structures/` ต้องมีตารางที่ตรงกับหีบทุกไฟล์
- ไม่มี function ตรวจสอบความสอดคล้องของคู่ไฟล์

## จุดขยาย

เพิ่ม ruin = feature + feature rule + structure เลขเดียวกัน
เพิ่มของในหีบ = แก้ `loot_tables/structures/` ไม่ต้องแก้ mcstructure
