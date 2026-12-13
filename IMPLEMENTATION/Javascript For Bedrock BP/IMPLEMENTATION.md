# Implementation — Javascript For Bedrock BP

แพ็กสคริปต์หลัก 249 ไฟล์ ทุกฟีเจอร์ของเซิร์ฟเวอร์อยู่ที่นี่

## ไฟล์ที่ต้องแตะ

```
scripts/main.js                 entry — เพิ่ม import router ที่นี่
scripts/events/index.js         ตาราง HANDLERS + ผูก event ของเกม
scripts/router/<Event>.js       ลงทะเบียน handler กับ router
scripts/module/<feature>/       ฟีเจอร์ใหญ่ (config, core, ui, utils, data)
scripts/plugin/<file>.js        ฟีเจอร์เล็กไฟล์เดียว
scripts/shared/player.js        pcheck, getHeldItem
scripts/shared/cache.js         ตัวช่วยเรียกซ้ำในติ๊ก
```

## เพิ่มฟีเจอร์ใหม่ (ต้องรับ event)

1. สร้างโฟลเดอร์ `scripts/module/<feature>/`
2. ใส่ `config.js` (ค่าคงที่และข้อความ) และ `core/` (ตรรกะล้วน)
3. เปิด router ของ event ที่ต้องการ เช่น `scripts/router/PlayerBreakBlock.js`
4. เพิ่มบรรทัดลงทะเบียน:

```js
import { router } from '../events/index.js';
import { onMyFeatureBreak } from '../module/myFeature/core/handler.js';

router.on('beforePlayerBreakBlock', onMyFeatureBreak);
```

5. ถ้าไฟล์ router ยังไม่มี ให้สร้างใหม่แล้ว import ใน `scripts/main.js`
   ตามกลุ่ม (System / World / Player / Interaction / Block / Entity)

ชื่อ event ที่ `router.on` รับ (จาก `events/index.js`):

`beforeChatSend`, `afterItemUse`, `afterPlayerSpawn`, `afterPlayerJoin`,
`beforePlayerLeave`, `afterPlayerLeave`, `beforeEntityHurt`,
`afterEntitySpawn` (+`{ typeId }`), `afterEntityDie` (+`{ typeId }`),
`beforeExplosion`, `beforePlayerBreakBlock`, `afterPlayerBreakBlock`,
`afterPlayerDimensionChange`, `beforePlayerInteractBlock`,
`afterPlayerInteractBlock`, `beforePlayerInteractEntity`, `beforePlayerPlaceBlock`

ชื่ออื่นจะกลายเป็น warning ไม่ throw และ **ไม่ทำงาน** — ดู `mc.log`

## เพิ่มฟีเจอร์ที่ไม่มี event (คำสั่งล้วน)

1. เขียนฟังก์ชัน `register...Commands(event)` ใน `scripts/plugin/` หรือ
   `scripts/module/<feature>/commands/`
2. เปิด `scripts/router/Startup.js`
3. เพิ่มฟังก์ชันใน `startupHandlers` พร้อมคอมเมนต์ชื่อคำสั่ง

```js
const startupHandlers = [
   // ...
   registerMyCommand, // addon:mycmd
];
```

`startupHandlers` ถูกเรียกใน `system.beforeEvents.startup` ครั้งเดียว
ถ้าฟังก์ชันหนึ่งพัง ตัวอื่นยังลงทะเบียนได้ แต่ตัวที่พังจะหายเงียบ ๆ

## รูปแบบโค้ดที่ต้องตาม

```js
import { pcheck } from '../shared/player.js';

export const onMyFeatureBreak = (event) => {
   const player = event.player;
   if (!pcheck(player)) return;
   // งานจริง
};
```

- ตรวจผู้เล่นทุกครั้ง — `pcheck` ตรวจ `isValid`
- เรียก API ซ้ำในติ๊กเดียว → ใช้ `shared/cache.js`
- อย่าเรียกฟอร์มใน `beforeEvents` ตรง ๆ ให้ห่อ `system.run()`
- อย่าเพิ่ม `world.afterEvents.subscribe` ใน `main.js`

## คำสั่งตรวจ

```bash
npm run check
npm test
node test/flowchart.js --no-save
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Javascript For Bedrock BP/manifest.json','utf8'))"
```

`npm run check` ต้องผ่าน (`OK: no unknown name.`)
จุดเดิมของแพ็กนี้แก้ครบแล้ว:

| ไฟล์ | จุดเดิม | ทางแก้ที่ใช้ |
|---|---|---|
| `plugin/setting.js:70,113` | `gameRules.locatorBar` | ลบ toggle Locator Bar |
| `module/dropheads/utils/helpers.js:39` | `EntityDamageCause.suicide` | เปลี่ยนเป็น `EntityDamageCause.selfDestruct` |

ถ้าเจอจุดใหม่ ให้แก้ก่อนส่ง ไม่ใช่เพิ่มข้อยกเว้น

## ทดสอบนอกเกมไม่ได้

- ลำดับ event จริงของเกม
- การเปิดฟอร์มจาก `beforeEvents` (ต้อง `system.run`)
- `@minecraft/server-admin` ทำงานเฉพาะ BDS
- ต้อง reload world แล้วดู `mc.log` ที่ root
