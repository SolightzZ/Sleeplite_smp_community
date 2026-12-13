# IMPLEMENTATION — index

เอกสารลงมือทำของ behavior pack ทั้ง 22 แพ็ก
รายละเอียดอยู่ใน `IMPLEMENTATION/<ชื่อแพ็ก>/IMPLEMENTATION.md`

```bash
ls IMPLEMENTATION
```

## ลำดับเอกสาร

```
behavior_packs/  →  ARCHITECTURE/  →  SOFTWAREDESIGN/  →  IMPLEMENTATION/
    โค้ดจริง          มีอะไรอยู่ที่ไหน      ทำไมออกแบบอย่างนี้     ลงมืออย่างไร
```

## แพ็กสคริปต์ 9 แพ็ก

| แพ็ก | งานหลักที่ทำบ่อย |
|---|---|
| `Javascript For Bedrock BP` | เพิ่ม router/handler, เพิ่มคำสั่งใน `startupHandlers` |
| `Economy-Addon` | เพิ่ม `form/*Logic.js` + `ui/*.js` แล้วผูกใน `listeners.js` |
| `VisualHD (Addon)` | เพิ่มข้อความใน `EFFECT_MAP` (`config.js`) |
| `ArmoredElytras (Addon)` | เพิ่มเกราะใน `elytra/armor.js` |
| `SilentHill (Addon)` | เพิ่ม custom item component ใน `item_trigger.js` |
| `PlayerHeads (Addon)` | เพิ่มหัว = block + item + recipe เลขเดียวกัน |
| `CustomFrames (Addon)` | เพิ่มพื้นผิวใน `TEXTURE_OPTIONS` (index ต่อกัน) |
| `CampfireCreations BP` | เพิ่มคีย์ใน `componentHandlers` |
| `FoodExpanded (Addon)` | เพิ่มไอเทม 3 ที่ + สูตร + component ใน `Foods.js` |

## แพ็กข้อมูลล้วน 13 แพ็ก

`ArmorPlus (Addon)`, `CraftRecipes BP`, `EntitiePacks BP`,
`Goblintraders (Addon)`, `Items BP`, `MemePack (Addon)`, `Peter (Addon)`,
`Ruby (Addon)`, `Structure Mayhem`, `Structures  Nics Castles & Dungeons BP`,
`Structures Ancient Ruins BP`, `Structures Better BP`, `Structures Reds More BP`

งานของกลุ่มนี้คือการเพิ่ม/แก้ไฟล์ JSON ตามรูปแบบเดิม
ทุกแพ็กมีหัวข้อ "ไฟล์ที่ต้องแตะ", "ขั้นตอน" และ "คำสั่งตรวจ"

## ลำดับการทำงานที่ปลอดภัย

1. อ่าน `ARCHITECTURE/<แพ็ก>/ARCHITECTURE.md` เพื่อรู้ว่ามีไฟล์อะไร
2. อ่าน `SOFTWAREDESIGN/<แพ็ก>/SOFTWAREDESIGN.md` เพื่อรู้จุดเสี่ยง
3. อ่าน `IMPLEMENTATION/<แพ็ก>/IMPLEMENTATION.md` เพื่อลงมือ
4. ตรวจด้วยคำสั่งในไฟล์นั้น (`npm run check`, `node test/...`, JSON parse)
5. เปิดเกม reload world แล้วดู `mc.log` ที่ root
6. บอกผู้ใช้ว่าอะไรที่ยังไม่ได้ทดสอบในเกมจริง

## สถานะ apicheck

`node test/apicheck.js` ผ่านแล้ว (`OK: no unknown name.`, 300 ไฟล์)
จุดเดิม 5 จุดแก้ครบแล้ว:

| ไฟล์ | จุดเดิม | ทางแก้ที่ใช้ |
|---|---|---|
| `Javascript For Bedrock BP/plugin/setting.js:70,113` | `gameRules.locatorBar` | ลบ toggle Locator Bar |
| `Javascript For Bedrock BP/module/dropheads/utils/helpers.js:39` | `EntityDamageCause.suicide` | เปลี่ยนเป็น `EntityDamageCause.selfDestruct` |
| `SilentHill (Addon)/scripts/durability_manager.js:17` | `EntityDamageCause.suicide` | เปลี่ยนเป็น `EntityDamageCause.selfDestruct` |
| `SilentHill (Addon)/scripts/durability_manager.js:247` | `ItemComponentTypes.Armor` | ลบเมธอด `#calculateArmorStats` ที่ไม่มีใครเรียก |

รายละเอียดดู `IMPLEMENTATION/SilentHill (Addon)/IMPLEMENTATION.md`
