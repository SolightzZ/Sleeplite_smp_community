# Implementation — ArmorPlus (Addon)

ชุดเกราะ 2 ชุด (`demon`, `wolf`) พร้อมสูตรคราฟต์ ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ

```
items/demon/           นิยามไอเทมชุด demon
items/wolf/            นิยามไอเทมชุด wolf
recipes/demon/         สูตรของชุด demon
recipes/wolf_*.json    สูตรแยกไฟล์ต่อชิ้น + wolf_template
```

## เพิ่มชุดใหม่ 1 ชุด

1. สร้าง `items/<ชุด>/` ใส่ไอเทมครบชุด (helmet, chestplate, leggings, boots)
2. สร้าง `recipes/<ชุด>/` ใส่สูตรของแต่ละชิ้น
3. ตั้ง `identifier` ให้ตรงกับชื่อไฟล์ และให้สูตรอ้าง identifier เดียวกัน
4. ตรวจ JSON ทุกไฟล์ที่เพิ่ม:

```bash
node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('ok')" "behavior_packs/ArmorPlus (Addon)/items/wolf/chestplate.json"
```

5. ไม่ต้องแก้ `manifest.json` และไม่ต้องแก้ `world_behavior_packs.json`
   (แพ็กโหลดอยู่แล้ว)

## กฎที่ต้องรักษา

- 1 สูตร = 1 ไฟล์ diff เล็กและหาที่ผิดง่าย
- `wolf_template` เป็นไอเทมแม่แบบเฉพาะชุด wolf ถ้าชุดใหม่ต้องมี ให้ทำตามแบบ
- ชุด `demon` ยังไม่มีสูตรครบทุกชิ้น — ถ้าเพิ่ม ให้วางใน `recipes/demon/`

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/ArmorPlus (Addon)" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- ไอเทมแสดงและใส่ได้จริง
- สูตรที่อ้าง identifier ผิดจะเงียบ ไม่มี error
