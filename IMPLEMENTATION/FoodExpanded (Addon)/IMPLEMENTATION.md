# Implementation — FoodExpanded (Addon)

อาหารใหม่ 3 กลุ่ม + ไม้เสียบ 15 ชนิด

## ไฟล์ที่ต้องแตะ

```
items/raw/            วัตถุดิบ
items/cooked/         ของย่าง
items/Foods/          อาหารพร้อมกิน
recipes/raw_*_skewer  สูตรต่อไม้เสียบ 1 ชนิด
recipes/cooked_recipes/
loot_tables/entities/ loot ของ bat และ camel
scripts/Foods.js      3.3 KB — custom item component
```

## เพิ่มไม้เสียบใหม่ 1 ชนิด

1. `items/raw/<name>.json` — วัตถุดิบ
2. `items/cooked/<name>.json` — ของย่าง
3. `items/Foods/<name>.json` — อาหารพร้อมกิน
4. `recipes/raw_<name>_skewer.json` — 1 ไฟล์ต่อ 1 สูตร
5. ถ้าต้องมี effect เพิ่มใน `scripts/Foods.js`
6. ตรวจ JSON ทุกไฟล์:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/FoodExpanded (Addon)/items/Foods/<name>.json','utf8'))"
```

## เพิ่ม effect ให้ไอเทม

เพิ่มใน `world.beforeEvents.worldInitialize` (API 1.17):

```js
initEvent.itemComponentRegistry.registerCustomComponent('ber_<item>:trigger', {
   onConsume: (e) => {
      e.source.addEffect('minecraft:night_vision', 400, { amplifier: 1 });
   },
});
```

การลงทะเบียนทั้งหมดอยู่ใน `try/catch` ก้อนเดียว — component หนึ่งพัง
ตัวที่เหลือจะไม่ลงทะเบียนด้วย ต้องอ่าน `mc.log`

## กฎที่ต้องรักษา

- effect ต้องประกาศทั้งในไอเทม JSON และใน `Foods.js` ให้ตรงกัน
- ใช้ `@minecraft/server` `1.17.0` — `startup` แบบใหม่ใช้ไม่ได้
- ชื่อ id ขึ้นต้น `be_` / `ber_` / `vf_` ตามของเดิม อย่าเปลี่ยน

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/FoodExpanded (Addon)/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การกินแล้วได้/ลบ effect จริง
- loot ที่ดรอปจาก bat และ camel
