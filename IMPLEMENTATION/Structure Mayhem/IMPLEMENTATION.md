# Implementation — Structure Mayhem

สิ่งปลูกสร้าง 237 mcstructure ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อโครงสร้าง 1 แบบ = 3 ไฟล์)

```
structures/<name>.mcstructure          ตัวโครงสร้าง (ไบนารี)
features/<name>_mcstructure.json       อ้าง structure + การหมุน
feature_rules/<name>_feature_rule.json ไบโอม, ความถี่, เงื่อนไขพื้นผิว
functions/*.mcfunction                 ประกอบชิ้นส่วน/เกิดมอน
loot_tables/                           ของในหีบ
```

## เพิ่มโครงสร้างใหม่

1. สร้างโครงสร้างในเกมหรือ Blockbench แล้ว export เป็น `.mcstructure`
   วางที่ `structures/<name>.mcstructure`
2. คัดลอก `features/<แบบใกล้เคียง>_mcstructure.json` → `<name>_mcstructure.json`
   แล้วแก้ path ให้ชี้ `<name>`
3. คัดลอก `feature_rules/<แบบใกล้เคียง>_feature_rule.json` →
   `<name>_feature_rule.json` แล้วตั้งไบโอมและความถี่
4. ชื่อฐานต้องตรงกันทั้งสามไฟล์ (suffix ต่างกัน)
5. ตรวจ JSON ทั้งสอง:

```bash
node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('ok')" "behavior_packs/Structure Mayhem/features/<name>_mcstructure.json" "behavior_packs/Structure Mayhem/feature_rules/<name>_feature_rule.json"
```

## กฎที่ต้องรักษา

- mcstructure แก้ด้วยมือไม่ได้ ต้อง export ใหม่จากเกม/Blockbench
- ห้ามฝังของในโครงสร้าง — ใช้ loot table แยก
- mcfunction ต้องมี `/` นำหน้าทุกคำสั่ง
- `min_engine_version` ของแพ็กนี้คือ 1.26.70 เท่ากับแพ็กอื่นใน world นี้

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Structure Mayhem" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การวางโครงสร้างในโลกจริง (ต้องสร้างโลกใหม่หรือใช้ `/locate`)
- ความถี่และตำแหน่งพื้นผิว
