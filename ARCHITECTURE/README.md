# ARCHITECTURE — behavior packs

เอกสารสถาปัตยกรรมของ behavior pack ทั้ง 22 แพ็กใน `behavior_packs/`
หนึ่งโฟลเดอร์ต่อหนึ่งแพ็ก ชื่อโฟลเดอร์ตรงกับชื่อโฟลเดอร์แพ็ก

แต่ละไฟล์ `ARCHITECTURE.md` มี: UUID, version, `min_engine_version`,
โมดูล, dependency, โครงสร้างโฟลเดอร์, เนื้อหา และสคริปต์

ข้อมูลสคริปต์ (โครงสร้างและกราฟ import) มาจาก
`test/structure-data/` และ `test/flowchart-data/`
สร้างใหม่ด้วย `node test/structure.js --packs --save` และ `node test/flowchart.js --packs`

## แพ็กสคริปต์ (มี JS)

| แพ็ก | entry | JS |
|---|---|---|
| `Javascript For Bedrock BP` | `scripts/main.js` | 249 |
| `Economy-Addon` | `scripts/main.js` | 31 |
| `VisualHD (Addon)` | `scripts/xVisuals.js` | 7 |
| `ArmoredElytras (Addon)` | `scripts/index.js` | 5 |
| `SilentHill (Addon)` | `scripts/main.js` | 3 |
| `PlayerHeads (Addon)` | `scripts/playerHeads.js` | 1 |
| `CustomFrames (Addon)` | `scripts/CustomFrames.js` | 1 |
| `CampfireCreations BP` | `scripts/main.js` | 1 |
| `FoodExpanded (Addon)` | `scripts/Foods.js` | 1 |

## แพ็กข้อมูลล้วน (ไม่มี JS)

`ArmorPlus (Addon)`, `CraftRecipes BP`, `EntitiePacks BP`,
`Goblintraders (Addon)`, `Items BP`, `MemePack (Addon)`, `Peter (Addon)`,
`Ruby (Addon)`, `Structure Mayhem`, `Structures  Nics Castles & Dungeons BP`,
`Structures Ancient Ruins BP`, `Structures Better BP`, `Structures Reds More BP`

## โฟลเดอร์

- `ArmorPlus (Addon)`
- `ArmoredElytras (Addon)`
- `CampfireCreations BP`
- `CraftRecipes BP`
- `CustomFrames (Addon)`
- `Economy-Addon`
- `EntitiePacks BP`
- `FoodExpanded (Addon)`
- `Goblintraders (Addon)`
- `Items BP`
- `Javascript For Bedrock BP`
- `MemePack (Addon)`
- `Peter (Addon)`
- `PlayerHeads (Addon)`
- `Ruby (Addon)`
- `SilentHill (Addon)`
- `Structure Mayhem`
- `Structures  Nics Castles & Dungeons BP`
- `Structures Ancient Ruins BP`
- `Structures Better BP`
- `Structures Reds More BP`
- `VisualHD (Addon)`

## กฎที่ทุกแพ็กต้องตาม

- `format_version` = `2`
- `header.uuid` และ `module.uuid` ห้ามซ้ำกันในทุกแพ็ก
- script entry อยู่ที่ `scripts/` และไฟล์ต้องมีจริง
- เพิ่มแพ็กใหม่ต้องเพิ่ม UUID และ version ใน `world_behavior_packs.json`
