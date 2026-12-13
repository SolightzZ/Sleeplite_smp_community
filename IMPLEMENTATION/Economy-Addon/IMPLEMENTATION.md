# Implementation — Economy-Addon

ระบบลังร้านค้า ซื้อของ ปรับราคา ลบลัง พร้อมแผงผู้ดูแล

## ไฟล์ที่ต้องแตะ

```
scripts/main.js                 import listeners เท่านั้น
scripts/events/listeners.js     ผูก event ของเกม
scripts/command.js              ลงทะเบียน /addon:shop, /addon:shopadmin
scripts/config.js               ค่าคงที่ (CONFIG.CHEST_ID ฯลฯ)
scripts/form/<งาน>Logic.js      ตรรกะของแต่ละงาน
scripts/ui/<ฟอร์ม>.js           สร้างฟอร์มและรับผล
scripts/core/transaction.js     จุดเดียวที่โอนเงิน
scripts/core/state.js           snapshot สองขั้นตอน
scripts/core/protection.js      สิทธิ์และลังที่ป้องกัน
scripts/shared/cache.js         pcheck ของแพ็กนี้
```

## เพิ่มงานใหม่ (เช่น เพิ่มของเข้าลัง)

1. สร้าง `scripts/form/addItemLogic.js` — ตัดสินใจ ไม่เรียก UI เอง
2. สร้าง `scripts/ui/addItem.js` — ฟอร์มและผลลัพธ์
3. ถ้าต้องยืนยันสองขั้น ใช้ `scripts/ui/confirmTwoStep.js` ร่วม
4. ถ้าต้องโอนเงิน เรียก `core/transaction.js` เท่านั้น
   อย่าเขียน scoreboard เองใน logic
5. ผูกใน `scripts/events/listeners.js`:

```js
import { startAddItem } from '../form/addItemLogic.js';
import { pcheck } from '../shared/cache.js';

world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
   if (ev.block.typeId !== CONFIG.CHEST_ID) return;
   if (!isProtectedShopChest(ev.block)) return;
   const player = ev.player;
   ev.cancel = true;
   system.run(() => {
      if (!pcheck(player)) return;
      startAddItem(player, chestKey);
   });
});
```

## กฎที่ต้องรักษา

- `beforeEvents` ยกเลิกได้ แต่เปิดฟอร์มไม่ได้ → ห่อด้วย `system.run()`
- `pcheck` ของแพ็กนี้มาจาก `shared/cache.js` ไม่ใช่ `shared/player.js`
- snapshot ต้องล้างด้วย `removeSnapshot()` ตอนผู้เล่นออก (มีอยู่แล้วใน `listeners.js`)
- `database.js` มี 2 ไฟล์: `shared/` (อ่าน/เขียน) และ `core/` (โครงสร้างร้าน)

## โค้ด shared ซ้ำ

`shared/cache.js` และ `shared/player.js` เป็นสำเนาของแพ็กหลัก
ถ้าแก้ `pcheck()` ต้องแก้ทั้ง `Javascript For Bedrock BP` และ
`VisualHD (Addon)`

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/Economy-Addon/scripts"
node test/flowchart.js --no-save --path="behavior_packs/Economy-Addon/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การยกเลิกการทุบ/ระเบิดลังจริง
- การเปิดฟอร์มและการโอนเงินจริง
- ต้อง reload world แล้วทดสอบด้วยลังจริงในเกม
