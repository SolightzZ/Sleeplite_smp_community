# Implementation — Structures Ancient Ruins BP

ซากปรักหักพัง 6 แบบในไบโอมหญ้า + หีบสมบัติ ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อ ruin 1 แบบ = 3 ไฟล์ เลขเดียวกัน)

```
structures/grass_ruins_N.mcstructure
features/grass_ruins_N_feature_mcstructure.json
feature_rules/grass_ruins_N_feature_rule.json
```

หีบแยกเป็น structure ของตัวเอง:

```
structures/loot_chest_east.mcstructure, _north, _south, _west
loot_tables/structures/
```

## เพิ่ม ruin ใหม่

1. export `structures/grass_ruins_7.mcstructure`
2. คัดลอก `features/grass_ruins_1_feature_mcstructure.json` →
   `grass_ruins_7_feature_mcstructure.json` แก้ path
3. คัดลอก `feature_rules/grass_ruins_1_feature_rule.json` →
   `grass_ruins_7_feature_rule.json` แก้ไบโอม/ความถี่
4. ถ้าต้องการหีบ ให้วาง structure หีบตามทิศแล้วอ้างใน ruin
5. ตรวจ JSON ทั้งคู่:

```bash
node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('ok')" "behavior_packs/Structures Ancient Ruins BP/features/grass_ruins_1_feature_mcstructure.json" "behavior_packs/Structures Ancient Ruins BP/feature_rules/grass_ruins_1_feature_rule.json"
```

## กฎที่ต้องรักษา

- เลขในชื่อไฟล์ทั้งสามที่ต้องตรงกัน
- หีบ East/West วางซ้อนทิศผิดจะไม่มี error แต่ของไปผิดที่
- `loot_tables/structures/` ต้องมีตารางที่ตรงกับหีบทุกไฟล์
- ไม่มี mcfunction — การวางเกิดจาก feature rule เท่านั้น

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Structures Ancient Ruins BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การวาง ruin และหีบในโลกจริง
- ของในหีบว่าตรง loot table
