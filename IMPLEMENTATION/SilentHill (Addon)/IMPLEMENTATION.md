# Implementation — SilentHill (Addon)

มอนสเตอร์ Silent Hill 21 ตัว + ไอเทมที่ใช้สคริปต์

## ไฟล์ที่ต้องแตะ

```
scripts/main.js               entry 64 B — import 2 ไฟล์
scripts/item_trigger.js       custom item component (onConsume / onHitEntity)
scripts/durability_manager.js ความคงทนไอเทมพิเศษ
entities/jsart_*.json         นิยามมอน + event ที่เรียก mcfunction
functions/*.mcfunction        48 ไฟล์ สั่ง animation/ดาเมจ/เสียง
```

## เพิ่มไอเทมที่ใช้สคริปต์

1. สร้างไอเทมใน `items/` และประกาศ component id ให้ตรงกับโค้ด
2. เปิด `scripts/item_trigger.js`
3. เพิ่มใน `system.beforeEvents.startup`:

```js
system.beforeEvents.startup.subscribe((initEvent) => {
   initEvent.itemComponentRegistry.registerCustomComponent('jsart_new_item:trigger', {
      onConsume: (e) => {
         e.source.addEffect('minecraft:instant_health', 200, { amplifier: 2 });
      },
   });
});
```

4. component id ในไอเทม JSON ต้องเป็น `jsart_new_item:trigger` ตัวเดียวกัน

## เพิ่มมอน

1. `entities/jsart_<name>.json` — เพิ่ม event ที่รัน mcfunction
2. `functions/<name>.mcfunction` — ต้องมี `/` นำหน้าทุกคำสั่ง
3. ไม่ต้องแก้ `main.js` ยกเว้นมอนต้องใช้สคริปต์

## apicheck (แก้แล้ว — ผ่าน)

`node test/apicheck.js --path="behavior_packs/SilentHill (Addon)/scripts"`
รายงาน `OK: no unknown name.`

| จุดเดิม | ทางแก้ที่ใช้ |
|---|---|
| `durability_manager.js:17` `EntityDamageCause.suicide` ไม่มีใน enum | เปลี่ยนเป็น `EntityDamageCause.selfDestruct` (แบบเดียวกับ `dropheads/utils/helpers.js`) |
| `durability_manager.js:247` `ItemComponentTypes.Armor` ไม่มีใน enum | ลบเมธอด `#calculateArmorStats` ทั้งเมธอด เพราะไม่มีใครเรียก |

`ItemComponentTypes.Armor` ไม่มีใน Script API จึงอ่าน `defense`/`toughness` ไม่ได้
และเมธอดนี้เป็น private ที่ไม่ถูกเรียกจากที่ไหนเลย จึงลบทิ้งแทนการเลี่ยง enum
ถ้าจะทำระบบ armor stats จริง ต้องหาข้อมูลเกมอีกทาง (เช่นตาราง JSON ของไอเทม)

## ชื่อไฟล์ต้อง quote

`functions/JS'_Silent_Hill_[4.0.0].mcfunction` มีอักขระพิเศษ
ทุกคำสั่งเชลล์ต้องใส่ quote:

```bash
node -e "console.log('ok')" && ls "behavior_packs/SilentHill (Addon)/functions"
```

## คำสั่งตรวจ

```bash
npm run check
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/SilentHill (Addon)/manifest.json','utf8'))"
```

## ทดสอบนอกเกมไม่ได้

- animation และดาเมจที่ mcfunction สั่ง
- การเรียก `function` จาก `onHitEntity`
- entity ที่อ้าง mcfunction ผิดจะเงียบ ไม่มี error
