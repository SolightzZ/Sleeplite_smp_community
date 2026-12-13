# Software Design — VisualHD (Addon)

## หน้าที่

แสดงข้อความ/สีเมื่อผู้เล่นบาดเจ็บหรือได้ effect (visual damage tint)

## การออกแบบโค้ด: class เดียว + คิว + tick loop

```
xVisuals.js        entry — class XVisuals เป็นศูนย์กลาง
health-monitor.js  เฝ้าระดับเลือด เทียบกับ snapshot
hurt-queue.js      คิวการบาดเจ็บ + cooldown ต่อผู้เล่น
effect-queue.js    คิวการแสดง effect + cooldown
utils.js           ตัวช่วย
config.js          EFFECT_MAP, TICK_INTERVAL, WARMUP_TICKS, ERROR_LIMITS
shared/player.js   pcheck() สำเนา
```

## การตัดสินใจสำคัญ

1. **`worldLoad` ครั้งเดียว** — ใช้ flag `inited` กันการเริ่มซ้ำ
   แล้วค่อยเปิด `system.runInterval` เพื่อกัน event ยิงตอนโลกยังไม่พร้อม
2. **`WARMUP_TICKS`** — ทิ้ง effect ที่เกิดช่วงเริ่มเกม
   กันข้อความถล่มตอนโหลด
3. **คิว + cooldown แทนการแสดงทันที** — ลดจำนวนข้อความต่อครั้งที่โดนตี
   และรวมดาเมจที่เกิดติดกัน
4. **`errorCount` พร้อม `ERROR_DECAY`/`ERROR_LIMITS`** — งบความผิดพลาด
   ลดลงทุกติ๊ก ใช้หยุดงานชั่วคราวเมื่อ error ถี่ ไม่ให้ log ท่วม
5. **`try/catch` แยกทีละงานใน `tick()`** — งานหนึ่งพัง งานอื่นยังเดิน
6. **ล้างสถานะต่อผู้เล่นเมื่อออก** — `playerMap`, cooldown, health
   กันข้อมูลค้าง

## การไหลของข้อมูล

```
entityHurt / effectAdd  →  push เข้าคิว
system.runInterval      →  tick(): health → drain คิว → แสดงผล
playerLeave             →  ล้างสถานะทั้งหมดของผู้เล่นนั้น
```

## จุดเสี่ยง

- `health.healthSnapshot = null` เป็นค่าเดียวของทั้งระบบ
  ไม่ใช่ per-player — ถ้าผู้เล่นหลายคนเลือดเปลี่ยนพร้อมกัน ค่าอาจเพี้ยน
- มีสำเนา `shared/player.js` ต้องแก้พร้อมแพ็กหลักและ `Economy-Addon`
- `@minecraft/server` `2.13.0-beta` เท่าแพ็กหลักแล้ว
- มี test 7 ไฟล์ใต้ `test/units/VisualHD (Addon)/scripts/` แต่ effect จริงในเกมยังต้องทดสอบเอง

## จุดขยาย

เพิ่มข้อความ effect = เพิ่มใน `EFFECT_MAP` ใน `config.js` ไม่แตะ entry
ปรับความถี่ = `TICK_INTERVAL` ใน `config.js`
