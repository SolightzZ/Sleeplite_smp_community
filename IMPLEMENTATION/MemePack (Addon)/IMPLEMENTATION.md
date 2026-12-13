# Implementation — MemePack (Addon)

entity ตลก 3 ตัว พร้อม loot และ spawn rule ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อ entity 1 ตัว = 3 ไฟล์)

```
entities/<name>.json
loot_tables/entities/<name>.json
spawn_rules/<name>.json
```

## เพิ่ม entity ใหม่

1. สร้าง `entities/<name>.json` และตั้ง identifier
2. สร้าง loot table ใน `loot_tables/entities/` แล้วอ้างใน component
   `minecraft:loot` ของ entity
3. สร้าง spawn rule ใน `spawn_rules/` ตั้งไบโอมและความถี่
4. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/MemePack (Addon)/spawn_rules/girl.json','utf8')); console.log('ok')"
```

## กฎที่ต้องรักษา

- ชื่อไฟล์ spawn rule ไม่ตรงกับ entity (`girl.json` → `girlfriend`)
  ต้องเปิดไฟล์ดู identifier ทุกครั้ง
- ไม่ต้องแก้ manifest เมื่อเพิ่ม entity
- ถ้าต้องการให้แพ็กหลักรู้จัก entity นี้ ให้เพิ่ม typeId ใน
  `router/EntityDie.js` หรือ `router/EntitySpawn.js` ของ
  `Javascript For Bedrock BP`

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/MemePack (Addon)" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การเกิดตามไบโอม
- ของดรอปเมื่อตาย
