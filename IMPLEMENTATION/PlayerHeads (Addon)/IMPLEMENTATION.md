# Implementation — PlayerHeads (Addon)

หัวผู้เล่น 30 แบบ ใช้เป็นบล็อกตกแต่ง

## ไฟล์ที่ต้องแตะ (ต่อหัว 1 แบบ = 3 ไฟล์ เลขเดียวกัน)

```
blocks/player_N.block.json          บล็อกที่วางได้
items/player_head_N.item.json       ไอเทมที่ถือ
recipes/playerN/                    2 ไฟล์ต่อหัว
scripts/playerHeads.js              custom block component
```

## เพิ่มหัวแบบที่ 31

1. คัดลอก `blocks/player_1.block.json` → `blocks/player_31.block.json`
   แล้วแก้ identifier, texture และ state `bluefirefroggy:head_rotation`
2. คัดลอก `items/player_head_1.item.json` → `items/player_head_31.item.json`
   ตั้ง identifier และชี้ไปบล็อก `player_31`
3. สร้าง `recipes/player31/` 2 ไฟล์ตามรูปแบบเดิม
4. ใช้เลข `31` ให้ตรงกันทั้งสามที่ ไม่งั้นไอเทมจะไม่มีบล็อกให้วาง

## บล็อกหมุนตามผู้เล่น

`scripts/playerHeads.js` มี `RotationBlockComponent.beforeOnPlayerPlace`
คำนวณ `getPreciseRotation()` แล้วเซ็ต state:

```js
event.permutationToPlace = event.permutationToPlace.withState(
   'bluefirefroggy:head_rotation',
   rotation,
);
```

ลงทะเบียนใน `system.beforeEvents.startup`:

```js
Minecraft.system.beforeEvents.startup.subscribe((initEvent) => {
   initEvent.blockComponentRegistry.registerCustomComponent(
      'bluefirefroggy:rotation_comp',
      RotationBlockComponent,
   );
});
```

ถ้าเปลี่ยนชื่อ state หรือ component ต้องแก้ทั้ง JSON และโค้ด

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/PlayerHeads (Addon)/scripts"
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/PlayerHeads (Addon)/items/player_head_31.item.json','utf8'))"
```

## ทดสอบนอกเกมไม่ได้

- การวางหัวแล้วหันถูกทิศ (16 ทิศ)
- การแสดงชื่อและ texture ของหัว
- ใช้ `@minecraft/server` `2.1.0`
