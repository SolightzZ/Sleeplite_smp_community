# Software Design — Peter (Addon)

## หน้าที่

เพิ่ม entity เดียว: `roach` (แมลงสาบ) พร้อม spawn rule

## การออกแบบข้อมูล

```
entities/roach.json
spawn_rules/roach.json
```

- แพ็กเล็กที่สุด: 3 ไฟล์ JSON รวม manifest
- ไม่มีโค้ด ไม่มี loot table
- ใช้ dependency ไปยังแพ็กทรัพยากร UUID `8a29b855-…`

## จุดเสี่ยง

- ไม่มี loot table → ตายแล้วไม่ดรอปอะไร (ตั้งใจ)
- spawn rule กำหนดไบโอมได้ไม่จำกัด แต่ถ้าใส่ไบโอมผิด entity จะไม่เกิดเลย

## จุดขยาย

เพิ่มของดรอป = เพิ่ม `loot_tables/entities/roach.json` แล้วอ้างใน
component `minecraft:loot` ของ entity
