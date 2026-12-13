# Software Design — Ruby (Addon)

## หน้าที่

เพิ่มแร่ทับทิมใต้ดิน การคราฟต์ และการค้ากับชาวบ้าน

## การออกแบบข้อมูล 4 ชั้น

```
blocks/ruby_ore.json, deepslate_ruby_ore.json, ruby_block.json
features/ruby_ore_feature.json        นิยามการวางแร่
feature_rules/overworld_underground_ruby_ore_feature.json   ไบโอม/ความลึก/ความถี่
loot_tables/blocks/                   ของที่ดรอปจากการขุด
recipes/ruby_block.json
trading/economy_trades/               14 ไฟล์ ตามอาชีพชาวบ้าน
```

## การตัดสินใจสำคัญ

- **ตำแหน่งเกิดอยู่ใน feature rule ไม่ใช่ในบล็อก** — ปรับความถี่หรือระดับ
  ความลึกได้โดยไม่แตะบล็อก
- **แยกแร่หินกับ deepslate เป็น 2 บล็อก 2 loot table** เพื่อคุมดรอปแยกกัน
- **ตารางเทรดแยกตามอาชีพ 1 ไฟล์** (armorer, butcher, …) ตรงตามรูปแบบ vanilla
  ทำให้เพิ่มของเข้าอาชีพเดิมได้โดยไม่แตะอาชีพอื่น

## จุดเสี่ยง

- ชื่อใน `features` กับ `feature_rules` ต่างกัน (`ruby_ore_feature`
  vs `overworld_underground_ruby_ore_feature`) — ไม่ใช่ชื่อเดียวกัน
  ต้องอ้าง `minecraft:feature_rules` ให้ตรง
- ถ้าเพิ่มแร่ใหม่ ต้องเพิ่ม 4 ที่ (block, loot, feature, rule) ไม่งั้นไม่เกิด

## จุดขยาย

ปรับความถี่แร่ = แก้ `feature_rules` ที่เดียว
เพิ่มของเข้าตารางเทรด = แก้ไฟล์ใน `trading/economy_trades/` ตามอาชีพ
