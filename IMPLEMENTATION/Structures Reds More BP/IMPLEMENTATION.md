# Implementation — Structures Reds More BP

สิ่งปลูกสร้าง 21 แบบ + มอนที่เกิดในโครงสร้าง ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อโครงสร้าง = 3 ไฟล์ ชื่อฐานเดียวกัน)

```
structures/<name>.mcstructure
features/<name>_mcstructure.json
feature_rules/<name>_feature_rules.json     (พหูพจน์)
functions/spawn_<mob>.mcfunction            มอนในโครงสร้าง
functions/red_structures.mcfunction         สั่งวางทั้งชุด
loot_tables/chests/
```

## เพิ่มโครงสร้างใหม่

1. export `structures/<name>.mcstructure`
2. คัดลอก `features/pyramid_mcstructure.json` → `<name>_mcstructure.json`
   แก้ path
3. คัดลอก `feature_rules/pyramid_feature_rules.json` →
   `<name>_feature_rules.json` แก้ไบโอม/ความถี่
4. ใส่หีบและของใน `loot_tables/chests/`
5. ตรวจ JSON:

```bash
node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('ok')" "behavior_packs/Structures Reds More BP/features/pyramid_mcstructure.json" "behavior_packs/Structures Reds More BP/feature_rules/pyramid_feature_rules.json"
```

## เพิ่มมอนในโครงสร้าง

แก้ `functions/spawn_<mob>.mcfunction` (1 ไฟล์ต่อ 1 ชนิด)
ไม่ต้องแก้ mcstructure

## กฎที่ต้องรักษา

- suffix เป็น `_feature_rules.json` (พหูพจน์) ต่างจากแพ็กอื่น
- 22 feature rule ต่อ 21 feature — `oracle2m` ไม่มี feature คู่กัน
  อย่าเพิ่ม rule ใหม่โดยไม่มี feature
- mcfunction ต้องมี `/` นำหน้าทุกคำสั่ง ไม่งั้นทั้งไฟล์ไม่ทำงาน
- ชื่อ variant ของ oracle (`oracle2`, `oracle2m`, `oraclebig`, `oracleflower`)
  ใช้ identifier แยก ไม่ใช้ variant component

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Structures Reds More BP" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- การวางโครงสร้างและการเกิดมอนในโลกจริง
- ของในหีบว่าตรง `loot_tables/chests/`
