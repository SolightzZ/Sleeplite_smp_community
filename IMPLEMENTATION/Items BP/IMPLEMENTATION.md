# Implementation — Items BP

ที่เก็บนิยามไอเทมของเซิร์ฟเวอร์ แยก 4 หมวด ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ

```
items/Foods/     อาหาร
items/tools/     เครื่องมือ
items/addons/    ของเสริมจาก addon อื่น
items/events/    ของที่ใช้ในงาน event
item_catalog/crafting_item_catalog.json   หมวดใน creative inventory
```

## เพิ่มไอเทมใหม่

1. เลือกหมวดตาม **การใช้งาน** ไม่ใช่ตามวัสดุ
2. สร้าง `items/<หมวด>/<name>.json` ตามรูปแบบไฟล์ข้างเคียง
3. เพิ่ม entry ใน `item_catalog/crafting_item_catalog.json`
   ไม่งั้นไอเทมจะหายจาก creative (ยังใช้คำสั่งได้)
4. ถ้าต้องมีสูตร ให้เพิ่มที่ `CraftRecipes BP` ไม่ใช่ที่นี่
5. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Items BP/item_catalog/crafting_item_catalog.json','utf8')); console.log('ok')"
```

## กฎที่ต้องรักษา

- `identifier` ของไอเทมต้องตรงกับที่สคริปต์หรือสูตรอ้าง
  ค้นก่อนสร้างด้วย `code_search`
- ไอเทมมี texture ในแพ็กทรัพยากรแยก ไม่ได้อยู่ใน BP นี้
- ไม่มี test — identifier ที่พิมพ์ผิดจะเงียบ

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Items BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- ไอเทมแสดงใน creative ถูกหมวด
- ไอเทมถือได้และใช้ได้จริง
