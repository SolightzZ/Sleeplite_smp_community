# DESIGN — index

เอกสารออกแบบซอฟต์แวร์ของ behavior pack ทั้ง 22 แพ็ก
รายละเอียดอยู่ใน `SOFTWAREDESIGN/<ชื่อแพ็ก>/SOFTWAREDESIGN.md`

```bash
ls SOFTWAREDESIGN
```

## ลำดับเอกสาร

```
behavior_packs/  →  ARCHITECTURE/  →  SOFTWAREDESIGN/  →  IMPLEMENTATION/
    โค้ดจริง          มีอะไรอยู่ที่ไหน      ทำไมออกแบบอย่างนี้     ลงมืออย่างไร
```

## เอกสารนี้ต่างจาก `ARCHITECTURE/` อย่างไร

- `ARCHITECTURE/` = มีอะไรอยู่ที่ไหน (ไฟล์, UUID, version, โครงสร้าง)
- `SOFTWAREDESIGN/` = ทำไมออกแบบอย่างนี้ (หน้าที่, การไหลของข้อมูล,
  รูปแบบโค้ด, จุดเสี่ยง, จุดขยาย)

## แพ็กสคริปต์ 9 แพ็ก

| แพ็ก | รูปแบบการออกแบบ |
|---|---|
| `Javascript For Bedrock BP` | router + registry (pub/sub กลาง) |
| `Economy-Addon` | แยกชั้น listeners → form → ui, ใช้ transaction |
| `VisualHD (Addon)` | class เดียว + คิว + tick loop |
| `ArmoredElytras (Addon)` | entry ผอม แต่ logic รวมใน `system.js` |
| `SilentHill (Addon)` | entry เป็น import ล้วน, งานหลักอยู่ที่ mcfunction |
| `PlayerHeads (Addon)` | ไฟล์เดียว ไม่มีสถานะ |
| `CustomFrames (Addon)` | ไฟล์เดียว ใช้ event ของเกม |
| `CampfireCreations BP` | ไฟล์เดียว ไม่มี import |
| `FoodExpanded (Addon)` | ไฟล์เดียว ทำงานเสริมข้อมูล JSON |

## แพ็กข้อมูลล้วน 13 แพ็ก

`ArmorPlus (Addon)`, `CraftRecipes BP`, `EntitiePacks BP`,
`Goblintraders (Addon)`, `Items BP`, `MemePack (Addon)`, `Peter (Addon)`,
`Ruby (Addon)`, `Structure Mayhem`, `Structures  Nics Castles & Dungeons BP`,
`Structures Ancient Ruins BP`, `Structures Better BP`, `Structures Reds More BP`

แพ็กกลุ่มนี้ไม่มีโค้ด การออกแบบจึงอยู่ที่โครงสร้างข้อมูล:
การแยกโฟลเดอร์ตามชนิด, ชื่อไฟล์ที่อ้างกัน, และลำดับชั้น
structure → feature → feature rule

## หลักการร่วมของทุกแพ็ก

1. ทุก entry อยู่ที่ `scripts/` และมีไฟล์จริงตาม manifest
2. ตรวจผู้เล่นด้วย `pcheck()` ก่อนใช้ทุกครั้ง
3. ฟอร์ม UI ต้องเรียกผ่าน `system.run()` เมื่ออยู่ใน `beforeEvents`
4. ข้อผิดพลาดต้องถูกจับในระดับ handler ไม่ให้ล้มทั้งระบบ
5. ห้ามใช้ API ที่ไม่มีใน manifest ของแพ็กนั้น

## ชั้น API ของแต่ละแพ็ก (ห้ามคัดลอกโค้ดข้ามแพ็ก)

| แพ็ก | `@minecraft/server` |
|---|---|
| `Javascript For Bedrock BP`, `Economy-Addon`, `VisualHD (Addon)`, `SilentHill (Addon)` | `2.13.0-beta` |
| `CampfireCreations BP` | `2.6.0` |
| `ArmoredElytras (Addon)` | `2.2.0` |
| `PlayerHeads (Addon)` | `2.1.0` |
| `FoodExpanded (Addon)` | `1.17.0` |
| `CustomFrames (Addon)` | `1.12.0` |
