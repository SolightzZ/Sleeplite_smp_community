# Software Design — FoodExpanded (Addon)

## หน้าที่

เพิ่มอาหารใหม่ 3 กลุ่ม (raw, cooked, Foods) พร้อมไม้เสียบ 15 ชนิด
และแก้ loot ของ `bat`/`camel` ให้ดรอปวัตถุดิบ

## การออกแบบข้อมูล

```
items/raw/        วัตถุดิบ
items/cooked/     ของที่ผ่านการย่าง
items/Foods/      อาหารพร้อมกิน
recipes/raw_*_skewer   สูตรต่อไม้เสียบ 1 ชนิด 1 ไฟล์
recipes/cooked_recipes/
loot_tables/entities/
scripts/Foods.js  3.3 KB
```

## การแบ่งงานระหว่าง JSON กับสคริปต์

- **JSON ทำงานหลัก** — นิยามไอเทม, สูตร, loot table
- **`Foods.js` ทำงานเสริม** — จัดการเอฟเฟกต์/พฤติกรรมที่ JSON ทำไม่ได้
- สคริปต์เป็นไฟล์เดียว ไม่มีสถานะ ไม่มี import
- ต่างจาก `CampfireCreations` ที่ตรรกะสูตรอยู่ในโค้ด

## จุดเสี่ยง

- 800 ไฟล์ JSON แต่ไม่มี schema check
- อาหารที่ต้องมีเอฟเฟกต์ต้องประกาศทั้งใน JSON และใน `Foods.js`
  ถ้าแก้ที่เดียวจะไม่ตรงกัน
- `@minecraft/server` `1.17.0` เก่ากว่าแพ็กหลักมาก

## จุดขยาย

เพิ่มไม้เสียบใหม่ = `items/` 3 ที่ (raw, cooked, Foods) + `recipes/` 1 ไฟล์
และเพิ่มใน `Foods.js` ถ้าต้องมีเอฟเฟกต์
