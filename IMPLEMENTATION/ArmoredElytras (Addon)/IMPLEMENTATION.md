# Implementation — ArmoredElytras (Addon)

เอลีทราใส่คู่กับเกราะได้ (ไอเทม `colytra`)

## ไฟล์ที่ต้องแตะ

```
scripts/index.js            entry 26 B — import './elytra/system' เท่านั้น
scripts/elytra/consts.js    ตาราง lore ของ enchantment (อ่าน/แก้ได้)
items/colytra/              นิยามไอเทม
recipes/                    สูตรตามวัสดุ 9 สูตร
```

**ไฟล์ที่ห้ามแก้ด้วยมือ** (ผ่าน obfuscator แล้ว):

```
scripts/elytra/system.js    26.3 KB  ตรรกะหลัก
scripts/elytra/armor.js     6.2 KB   export calculateArmorDamage
scripts/elytra/utils.js     8.0 KB   ตัวช่วย
```

ตรวจก่อนแก้ทุกครั้ง — ถ้าเห็นชื่อแบบ `_0x4a2b1c` ให้หยุด:

```bash
head -c 120 "behavior_packs/ArmoredElytras (Addon)/scripts/elytra/system.js"
```

## เพิ่มชุดเกราะที่รองรับ

ทำที่ JSON เท่านั้น ไม่ต้องแก้ JS

1. เพิ่มไอเทมใน `items/` — ต้องมี component `minecraft:equippable`
   และ `minecraft:durability`
2. เพิ่มสูตรใน `recipes/` ตามรูปแบบไฟล์ที่มีอยู่
3. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/ArmoredElytras (Addon)/recipes/diamond.json','utf8')); console.log('ok')"
```

`calculateArmorDamage()` อ่านค่าเกราะจาก component `equippable`
(`totalArmor`, `totalToughness`) ไม่มีตารางตายตัวต่อชุด
จึงไม่ต้องลงทะเบียนชุดใหม่ในโค้ด

## แก้ข้อความ lore ของ enchantment

`scripts/elytra/consts.js` เป็นไฟล์อ่านได้ แก้ `ARMOR_ENCHANT_LORE`
หรือ `ELYTRA_ENCHANTS` ได้ตรง ๆ

## กฎที่ต้องรักษา

- Entry ผอม — `index.js` มีแค่ import อย่าใส่ตรรกะ
- ใช้ `@minecraft/server` `2.2.0` (stable) ไม่ใช่ `2.13.0-beta` ของแพ็กหลัก
  `system.beforeEvents.startup` แบบใหม่ใช้ไม่ได้
- แพ็กนี้ไม่มี `shared/player.js` ของตัวเอง อย่าเพิ่ม import ข้ามแพ็ก
- อย่า reformat ไฟล์ obfuscated — จะทำให้แพ็กทั้งก้อนพัง

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/ArmoredElytras (Addon)/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การสลับ durability ระหว่างเอลีทรากับเกราะ
- การใส่/ถอดในช่องเกราะจริง
- JSON ไม่มี test — ต้องทดสอบในเกมทุกครั้งที่แก้ JSON
  ส่วนสคริปต์มี test ที่ `test/units/ArmoredElytras (Addon)/`
