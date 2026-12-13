# Implementation — Structures Better BP

สิ่งปลูกสร้าง 8 ชุด ชื่อเป็นตัวเลขล้วน ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อชุด = 3 ไฟล์ เลขเดียวกัน)

```
structures/N.mcstructure
features/<N>_feature.json
feature_rules/N_rule.json
```

## เพิ่มชุดที่ 9

1. export `structures/9.mcstructure`
2. คัดลอก `features/1_feature.json` → `features/9_feature.json` แก้ path เป็น `structures/9`
3. คัดลอก `feature_rules/1_rule.json` → `9_rule.json` แก้ไบโอม/ความถี่
4. ตรวจ JSON:

```bash
node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('ok')" "behavior_packs/Structures Better BP/features/9_feature.json" "behavior_packs/Structures Better BP/feature_rules/9_rule.json"
```

## กฎที่ต้องรักษา

- suffix เป็น `_feature.json` กับ `_rule.json` ไม่ใช่ `_feature_rule.json`
  ต่างจากแพ็กโครงสร้างอื่น
- เลขในสามโฟลเดอร์ต้องตรงกันเสมอ
- ชื่อไฟล์ไม่บอกชนิด ต้องเปิด `features/<N>_feature.json` เพื่อรู้ว่าอ้าง structure ใด
- `manifest.json` ใช้ CRLF — ถ้าแก้ ให้รักษารูปแบบเดิม
- version 6.5.0 เป็นเลขของผู้สร้าง ไม่เกี่ยวกับเวอร์ชันเกม

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Structures Better BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การวางโครงสร้างจริงในไบโอม
- ว่า structure ตรงกับชื่อที่ตั้งใจ (อ่านได้จากไฟล์เท่านั้น)
