# Implementation — EntitiePacks BP

แก้ entity ของเกมและเพิ่ม entity ที่ระบบสคริปต์ใช้ ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ

```
entities/ender_dragon.json, happy_ghast.json, player.json   override ของเดิม
entities/gravestone_storage.json   ใช้โดย module/graveStones
entities/seat.json                 ที่นั่ง
blocks/avanced_crafting.json
spawn_rules/bat.json
```

## เพิ่ม entity ใหม่

1. สร้าง `entities/<name>.json` ตามรูปแบบไฟล์ที่มีอยู่
2. ถ้าต้องเกิดเอง ให้เพิ่ม `spawn_rules/<name>.json`
3. ถ้าใช้กับสคริปต์ ต้องตั้ง `identifier` ให้ตรงกับ typeId ที่โค้ดอ้าง
   (ค้นด้วย `code_search` เช่น `gravestone_storage`)
4. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/EntitiePacks BP/entities/seat.json','utf8')); console.log('ok')"
```

## แก้ entity เดิม (override)

ใช้ `identifier` เดิมของ Mojang เกมจะใช้ไฟล์นี้แทน
ไม่ต้องเปลี่ยนคำสั่งที่อ้าง typeId

**`player.json` กระทบทุกอย่างในเกม** — แก้แล้วต้องทดสอบก่อนใช้จริง

## กฎที่ต้องรักษา

- ห้ามเปลี่ยนชื่อไฟล์ `blocks/avanced_crafting.json` (สะกดผิดเป็นชื่อเดิม)
  เพราะ identifier ของบล็อกอ้างค่านี้
- เพิ่ม entity ไม่ต้องแก้ manifest
- แพ็กข้อมูลล้วน ไม่มีโค้ดคอยตรวจ identifier ที่พิมพ์ผิด

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/EntitiePacks BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การเกิดของ entity และ spawn rule
- ผลของ `player.json` ต่อการเล่นจริง
