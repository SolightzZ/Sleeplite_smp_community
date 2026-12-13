# Software Design — MemePack (Addon)

## หน้าที่

เพิ่ม entity ตลก 3 ตัว (`girlfriend`, `human_alpha`, `roblox_user`)
ให้เกิดในโลกพร้อม loot และ spawn rule

## การออกแบบข้อมูล

```
entities/<name>.json        นิยาม entity
loot_tables/entities/       ของดรอป
spawn_rules/<name>.json     ไบโอมและความถี่
```

- 1 entity = 3 ไฟล์ ชื่อเดียวกัน ต่างโฟลเดอร์
- สร้างด้วย Blockbench Block Wizard 1.7.0
- ไม่มีไอเทม ไม่มีโค้ด

## จุดเสี่ยง

- ชื่อไฟล์ spawn rule ไม่ตรงกับ entity (`girl.json` → `girlfriend`)
  ต้องเปิดไฟล์ดู identifier ทุกครั้ง
- `min_engine_version` 1.26.10 แต่ manifest ไม่มี `authors`/`license`
  ต่างจากแพ็กอื่นในโปรเจกต์

## จุดขยาย

เพิ่ม entity = 3 ไฟล์ ไม่ต้องแก้ manifest
ถ้าต้องการให้สคริปต์แพ็กหลักรู้จัก ให้เพิ่ม typeId ใน `router/EntityDie.js`
หรือ `EntitySpawn.js`
