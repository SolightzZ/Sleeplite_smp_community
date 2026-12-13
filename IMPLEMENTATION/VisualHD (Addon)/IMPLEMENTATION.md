# Implementation — VisualHD (Addon)

แสดงข้อความ/สีเมื่อผู้เล่นบาดเจ็บหรือได้ effect

## ไฟล์ที่ต้องแตะ

```
scripts/xVisuals.js        entry — class XVisuals, ผูก event และ tick
scripts/config.js          EFFECT_MAP, TICK_INTERVAL, WARMUP_TICKS,
                           ERROR_LIMITS, ENTITY_IDS
scripts/health-monitor.js  เฝ้าระดับเลือด
scripts/hurt-queue.js      คิวการบาดเจ็บ + cooldown
scripts/effect-queue.js    คิว effect + cooldown
scripts/utils.js           ตัวช่วย
scripts/shared/player.js   pcheck() สำเนา
```

## เพิ่มข้อความของ effect

1. เปิด `scripts/config.js`
2. เพิ่มคู่ `typeId → ข้อความ` ใน `EFFECT_MAP`
3. ไม่ต้องแตะ `xVisuals.js` — `effectAdd` อ่าน map เอง

```js
export const EFFECT_MAP = {
   'minecraft:speed': '§bความเร็ว',
   'minecraft:my_new_effect': '§dผลใหม่',
};
```

ถ้าไม่มีคีย์ ระบบจะข้าม effect นั้น (ไม่ error)

## ปรับความถี่และงบ error

| ค่า | ที่ | ผล |
|---|---|---|
| `TICK_INTERVAL` | `config.js` | รอบการทำงานของ `tick()` |
| `WARMUP_TICKS` | `config.js` | ทิ้ง effect ช่วงเริ่มเกม |
| `ERROR_DECAY` | `config.js` | ลด `errorCount` ต่อติ๊ก |
| `ERROR_LIMITS.MAX_ERROR_RATE` | `config.js` | เพดาน error ก่อนหยุด log |

## กฎที่ต้องรักษา

- ลงทะเบียน event ใน `registerEvents()` เท่านั้น อย่าเพิ่มที่อื่น
- งานใน `tick()` ต้องมี `try/catch` แยกทีละงาน
- ล้างสถานะผู้เล่นใน `playerLeave` (`playerMap`, cooldown, health)
- `@minecraft/server` ของแพ็กนี้คือ `2.13.0-beta` เท่าแพ็กหลักแล้ว
  อย่าคัดลอกโค้ดจากแพ็กหลักมาตรง ๆ

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/VisualHD (Addon)/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การแสดงข้อความบนหน้าจอจริง
- cooldown และการรวมดาเมจติดกัน
- `health.healthSnapshot` เป็นค่าเดียวของทั้งระบบ — ทดสอบผู้เล่น 2 คนพร้อมกัน
