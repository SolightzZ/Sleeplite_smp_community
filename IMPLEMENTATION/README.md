# IMPLEMENTATION — behavior packs

เอกสารลงมือทำของ behavior pack ทั้ง 22 แพ็ก
หนึ่งโฟลเดอร์ต่อหนึ่งแพ็ก ชื่อโฟลเดอร์ตรงกับ `behavior_packs/`
แต่ละโฟลเดอร์มีไฟล์ `IMPLEMENTATION.md`

## สามชั้นของเอกสาร

| ชั้น | ตอบคำถาม |
|---|---|
| `ARCHITECTURE/` | มีอะไรอยู่ที่ไหน (ไฟล์, UUID, version, โครงสร้าง) |
| `SOFTWAREDESIGN/` | ทำไมออกแบบอย่างนี้ (หน้าที่, การไหล, จุดเสี่ยง) |
| `IMPLEMENTATION/` | ลงมืออย่างไร (แก้ไฟล์ใด, เขียนอะไร, ตรวจอย่างไร) |

## รูปแบบของแต่ละไฟล์

1. **ไฟล์ที่ต้องแตะ** — path จริงในโปรเจกต์
2. **ขั้นตอน** — งานที่ทำซ้ำได้ (เพิ่มฟีเจอร์, เพิ่มไอเทม, เพิ่มสูตร)
3. **ตัวอย่างโค้ด** — เฉพาะรูปแบบที่แพ็กนั้นใช้จริง
4. **คำสั่งตรวจ** — รันได้จาก root ของโปรเจกต์
5. **สิ่งที่ทดสอบนอกเกมไม่ได้**

## คำสั่งตรวจที่ใช้ร่วมกัน

```bash
npm run check                 # node test/apicheck.js (ทุกแพ็ก)
npm test                      # node test/unit.js
node test/apicheck.js --path="behavior_packs/<แพ็ก>/scripts"
node test/flowchart.js --no-save --path="behavior_packs/<แพ็ก>/scripts"
node -e "JSON.parse(require('fs').readFileSync('path/file.json','utf8'))"
```

## กฎที่ทุกแพ็กใช้ร่วม

- `format_version` = `2`, entry อยู่ที่ `scripts/` และไฟล์ต้องมีจริง
- ES module เท่านั้น (`import`/`export`) ไม่ใช้ TypeScript
- JSON เข้มงวด: ห้ามคอมเมนต์ ห้าม trailing comma
- ตรวจผู้เล่นด้วย `pcheck()` ก่อนใช้ทุกครั้ง
- อย่าเพิ่ม `world.afterEvents.subscribe` ใน `main.js` ของแพ็กหลัก
- เพิ่มแพ็กใหม่ต้องแก้ `world_behavior_packs.json` ด้วย UUID และ version

## สถานะ apicheck

ผ่านแล้ว — `node test/apicheck.js` รายงาน `OK: no unknown name.` (300 ไฟล์)
รายละเอียดเครื่องมือและตัวเลข test ดู `MEMORY.md` หัวข้อ 7
จุดเดิม 5 จุดแก้ครบ:

| ไฟล์ | จุดเดิม | ทางแก้ที่ใช้ |
|---|---|---|
| `Javascript For Bedrock BP/plugin/setting.js:70,113` | `gameRules.locatorBar` | ลบ toggle Locator Bar |
| `Javascript For Bedrock BP/module/dropheads/utils/helpers.js:39` | `EntityDamageCause.suicide` | เปลี่ยนเป็น `selfDestruct` |
| `SilentHill (Addon)/scripts/durability_manager.js:17` | `EntityDamageCause.suicide` | เปลี่ยนเป็น `selfDestruct` |
| `SilentHill (Addon)/scripts/durability_manager.js:247` | `ItemComponentTypes.Armor` | ลบเมธอด `#calculateArmorStats` ที่ไม่มีใครเรียก |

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
