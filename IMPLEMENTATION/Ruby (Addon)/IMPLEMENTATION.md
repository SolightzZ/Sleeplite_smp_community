# Implementation — Ruby (Addon)

แร่ทับทิมใต้ดิน การคราฟต์ และการค้า ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อแร่ 1 ชนิด = 4 ที่)

```
blocks/ruby_ore.json, deepslate_ruby_ore.json, ruby_block.json
loot_tables/blocks/                                    ของที่ดรอป
features/ruby_ore_feature.json                         นิยามการวางแร่
feature_rules/overworld_underground_ruby_ore_feature.json  ไบโอม/ความลึก/ความถี่
recipes/ruby_block.json
trading/economy_trades/                                ตารางเทรดตามอาชีพ
```

## ปรับการเกิดของแร่

แก้ที่ `feature_rules/` ที่เดียว — ไม่ต้องแตะบล็อก

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Ruby (Addon)/feature_rules/overworld_underground_ruby_ore_feature.json','utf8')); console.log('ok')"
```

ระวังชื่อ: `features/ruby_ore_feature.json` กับ
`feature_rules/overworld_underground_ruby_ore_feature.json` **ไม่ใช่ชื่อเดียวกัน**
ต้องอ้าง `minecraft:feature_rules` ให้ตรง

## เพิ่มแร่ใหม่

1. `blocks/` — บล็อกใหม่
2. `loot_tables/blocks/` — ตารางดรอป
3. `features/` — นิยามการวาง
4. `feature_rules/` — ไบโอมและความถี่

ถ้าเพิ่มไม่ครบ 4 ที่ แร่จะไม่เกิดและไม่มี error

## เพิ่มของเข้าตารางเทรด

แก้ไฟล์ใน `trading/economy_trades/` ตามอาชีพ (armorer, butcher, …)
1 ไฟล์ต่อ 1 อาชีพ ไม่กระทบอาชีพอื่น

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Ruby (Addon)" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- แร่เกิดในโลกใหม่จริงตามความถี่ที่ตั้ง
- ตารางเทรดแสดงในหน้าชาวบ้าน
