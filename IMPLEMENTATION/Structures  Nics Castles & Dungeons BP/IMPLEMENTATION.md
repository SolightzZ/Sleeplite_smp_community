# Implementation — Structures  Nics Castles & Dungeons BP

ปราสาท 2 แบบ (`c1`, `c2`) และดันเจี้ยน 4 แบบ (`d1`–`d4`)
**ชื่อโฟลเดอร์มีช่องว่าง 2 ตัว — quote ทุกคำสั่ง**

## ไฟล์ที่ต้องแตะ

```
structures/<name>_cmd.mcstructure   ชิ้นหลัก
structures/<name>_pri.mcstructure   ชิ้นภายใน
structures/<name>_N.mcstructure     ชิ้นย่อย (c1_1 … c1_4, d4_1 … d4_5)
features/<name>_cmd.json
feature_rules/<name>_cmd.json
functions/d2_pri.mcfunction
```

## เพิ่มดันเจี้ยนใหม่

1. export `structures/<name>_cmd.mcstructure` และ `<name>_pri.mcstructure`
2. คัดลอก `features/d1_cmd.json` → `<name>_cmd.json` แก้ path
3. คัดลอก `feature_rules/d1_cmd.json` → `<name>_cmd.json` แก้ไบโอม/ความถี่
4. ถ้ามีชิ้นย่อย ให้เพิ่ม mcfunction ประกอบแบบ `d2_pri.mcfunction`
   (มี `/` นำหน้า)
5. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Structures  Nics Castles & Dungeons BP/features/d1_cmd.json','utf8')); console.log('ok')"
```

## กฎที่ต้องรักษา

- `_cmd` = ชิ้นหลัก, `_pri` = ชิ้นภายใน เป็น convention ที่ต้องตาม
- ชิ้นย่อยที่ไม่มี mcfunction มาประกอบจะไม่ถูกวาง (เช่น `c1_1` … `c1_4`)
- ไม่มี loot table — หีบในปราสาทใช้ของ vanilla

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Structures  Nics Castles & Dungeons BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การประกอบชิ้นย่อยเข้าด้วยกัน
- ตำแหน่งวางจริงในไบโอม
