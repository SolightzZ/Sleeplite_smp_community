# Implementation — Peter (Addon)

entity เดียว: `roach` ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ

```
entities/roach.json
spawn_rules/roach.json
```

## งานที่ทำได้

1. **เพิ่มของดรอป** — สร้าง `loot_tables/entities/roach.json`
   แล้วอ้างใน component `minecraft:loot` ของ `entities/roach.json`
2. **เปลี่ยนไบโอมหรือความถี่** — แก้ `spawn_rules/roach.json`
   ถ้าใส่ไบโอมผิด entity จะไม่เกิดเลยและไม่มี error
3. **แก้หน้าตา/เสียง** — แก้ในแพ็กทรัพยากร UUID `8a29b855-…` ไม่ใช่ที่นี่

ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Peter (Addon)/spawn_rules/roach.json','utf8')); console.log('ok')"
```

## กฎที่ต้องรักษา

- ไม่ต้องแก้ manifest เมื่อแก้ entity หรือ spawn rule
- แพ็กนี้ไม่มี loot table โดยตั้งใจ (ตายแล้วไม่ดรอปอะไร)

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Peter (Addon)" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การเกิดในไบโอมที่ตั้ง
- ของดรอปจริง
