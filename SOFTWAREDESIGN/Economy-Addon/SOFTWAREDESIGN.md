# Software Design — Economy-Addon

## หน้าที่

ระบบเศรษฐกิจ: ลังร้านค้า ซื้อของ ปรับราคา ลบลัง พร้อมแผงผู้ดูแล

## ชั้นของโค้ด

```
main.js                  import listeners เท่านั้น
events/listeners.js      ผูก event ของเกม (ชั้นนอกสุด)
command.js               ลงทะเบียน /addon:shop และ /addon:shopadmin
form/*.js                ตรรกะของแต่ละงาน (ไม่เรียก UI เอง)
ui/*.js                  สร้างฟอร์มและรับผลจากผู้เล่น
core/*.js                database, protection, state, transaction
shared/*.js              cache, player, datetime, durability, enchant, jobQueue
utils/*.js               helpers, validation, permission
config.js                ค่าคงที่ทั้งหมด
```

## การไหลของข้อมูล

```
event (interact / break / explosion)
  → listeners.js ตรวจว่าเป็นลังร้าน
  → core/protection.js ตัดสินว่าใครมีสิทธิ์
  → form/<งาน>Logic.js
      → ui/<ฟอร์ม>.js  (แสดง)
      → core/transaction.js (โอนเงิน, เขียน database)
```

## การตัดสินใจสำคัญ

1. **แยก form ออกจาก ui** — `*Logic.js` ตัดสินใจ, `ui/*` แสดงผล
   ทำให้เปลี่ยนหน้าตาโดยไม่แตะกฎธุรกิจ
2. **ใช้ `beforeEvents` เพื่อยกเลิก** — การทุบลังและการระเบิดถูก `cancel`
   ก่อนเกิดจริง แล้วค่อยเรียก UI ใน `system.run()`
   เพราะ `beforeEvents` เปิดฟอร์มไม่ได้
3. **snapshot ใน `core/state.js`** — เก็บสถานะสองขั้นตอน (ยืนยันราคา/ยืนยันลบ)
   ล้างด้วย `removeSnapshot()` เมื่อผู้เล่นออก กันสถานะค้าง
4. **`transaction.js` เป็นจุดเดียวที่โอนเงิน** — ลดโอกาสเงินงอก/หาย
5. **`pcheck` มาจาก `shared/cache.js`** ไม่ใช่ `shared/player.js`
   ต่างจากแพ็กหลัก — ต้องจำตอนอ่านโค้ด

## จุดเสี่ยง

- มีสำเนา `shared/cache.js` และ `shared/player.js` ของตัวเอง
  แก้ที่เดียวไม่พอ ต้องแก้แพ็กหลักด้วย
- `database.js` มี 2 ไฟล์ (`shared/`, `core/`) หน้าที่ต่างกัน
- dependency เป็น beta 2.13.0 และ `server-admin` (BDS เท่านั้น)
  ฟีเจอร์ที่พึ่ง `server-admin` จะไม่ทำงานบน client

## จุดขยาย

เพิ่มงานใหม่ = `form/<งาน>Logic.js` + `ui/<งาน>.js` แล้วผูกใน `listeners.js`
ไม่ต้องแตะ `core/transaction.js`
