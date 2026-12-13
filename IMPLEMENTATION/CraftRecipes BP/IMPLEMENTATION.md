# Implementation — CraftRecipes BP

ที่เก็บสูตรคราฟต์กลาง 1,023 ไฟล์ ไม่มีสคริปต์

## โฟลเดอร์สูตร

```
recipes/craft/          สูตรแบบมีรูปแบบตาราง
recipes/crafting/       shapeless / รูปแบบใหม่
recipes/furnace/        เตาหลอม
recipes/stonecutters/   stonecutter
recipes/items/          สูตรที่ได้ไอเทมจากแพ็กอื่น
recipes/specials/       สูตรที่มีเงื่อนไข
recipes/new_block2026/  บล็อกที่เพิ่มปี 2026
recipes/all/            ชุดรวม
recipes/thirs/          ชุดสูตรของผู้เล่นคนอื่น
```

## เพิ่มสูตรใหม่

1. เลือกโฟลเดอร์ตาม **station** ที่ใช้ (crafting / furnace / stonecutter / special)
2. สร้าง 1 ไฟล์ต่อ 1 สูตร ตั้งชื่อตามของที่ได้
3. อ้าง `identifier` ของไอเทมให้ตรงกับแพ็กที่นิยามไอเทมนั้น
   (`Items BP`, `ArmorPlus (Addon)`, `Ruby (Addon)` ฯลฯ)
4. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/CraftRecipes BP/recipes/furnace/<file>.json','utf8')); console.log('ok')"
```

5. ไม่ต้องลงทะเบียนที่ใด — เกมสแกนโฟลเดอร์ `recipes/` เอง

## กฎที่ต้องรักษา

- ชื่อไฟล์ต้องไม่ซ้ำกันทั้งโปรเจกต์ เพราะสูตรที่ชนกันอาจทำให้สูตรใดสูตรหนึ่งชนะ
- `manifest.json` ของแพ็กนี้ใช้ CRLF และย่อหน้า 4 ช่องว่าง
  ถ้าแก้ ให้รักษารูปแบบเดิม
- ห้ามย้ายสูตรข้ามโฟลเดอร์โดยไม่จำเป็น — ลำดับการโหลดเปลี่ยน

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/CraftRecipes BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- สูตรปรากฏในสมุดคราฟต์จริง
- สูตรที่ชนกับ vanilla หรือแพ็กอื่น
