# Software Design — Javascript For Bedrock BP

แพ็กสคริปต์หลัก 249 ไฟล์ ทุกฟีเจอร์ของเซิร์ฟเวอร์อยู่ที่นี่

## สถาปัตยกรรม 3 ชั้น

```
main.js           import router ทุกตัว (ไม่มีตรรกะ)
router/<Event>.js import handler ของ module แล้วลงทะเบียนกับ router
events/index.js   pub/sub กลาง + ผูก event ของเกมจริง
module/<feature>/ ตรรกะของฟีเจอร์ (config, core, ui, utils, data)
plugin/<file>.js  ฟีเจอร์เล็กไฟล์เดียว
shared/<file>.js  ตัวช่วยที่ทุกโมดูลใช้
```

## รูปแบบ router (หัวใจของการออกแบบ)

`events/index.js` มีตาราง `HANDLERS` เป็น array (และ `Map` สำหรับ event
ที่ต้องกรองตาม typeId) จากนั้น `router.on(name, handler, options)` รับ handler

- **ลงทะเบียนครั้งเดียวต่อ handler** — module ไม่ผูก `world.afterEvents`
  เอง ทำให้ลำดับการทำงานและ error handling อยู่ที่เดียว
- **`router.on` เก็บชื่อ event ที่ไม่รู้จักเป็น warning** ไม่ throw
  พิมพ์ชื่อผิดจึงไม่ทำให้ระบบล่ม แต่ก็ไม่ทำงาน — ต้องดู log
- **`runEventHandlers` ครอบ try/catch ต่อ handler** — handler หนึ่งพัง
  ไม่หยุด handler อื่น
- **`runEventHandlersWithCancel` หยุดทันทีเมื่อ `event.cancel` เป็นจริง**
  ใช้กับ event ที่ยกเลิกได้ (chat, break, place, interact)
- **`afterEntitySpawn` / `afterEntityDie` ใช้ `Map<typeId, handler[]>`
  เป็น index** — ไม่ต้องวนทุก handler เมื่อมี entity เกิดเยอะ
- **`pcheck()` ด่านแรก** — `events/index.js` ตรวจผู้เล่นก่อนเรียก handler
  เกือบทุก event และ module ก็ตรวจซ้ำเมื่อได้ player จากที่อื่น

## สถานะผู้เล่น: `events/registry.js`

- `Map<playerId, { player, data, joinedAt }>` เก็บข้อมูลผู้เล่นที่ออนไลน์
- `init()` เรียกตอน `worldLoad` เติมผู้เล่นที่มีอยู่แล้ว
- `sweep()` ทุก 600 ติ๊ก ลบ entry ที่ player ไม่ valid
- `getEntries()` / `getPlayers()` ใช้ buffer array ซ้ำ ลดการสร้าง array ใหม่
  ในติ๊ก (กัน GC ในติ๊กที่เรียกบ่อย)
- `data` มี `kills`, `deaths`, `coins`, `afkTicks` เป็นค่ากลางของระบบ

## การเริ่มเกม: `router/Startup.js`

- ใช้ `system.run()` โหลดฐานข้อมูล 3 ตัว (zone, ban, spawn protection)
  หลัง world พร้อม
- รวมตัวลงทะเบียนคำสั่งไว้ใน array `startupHandlers` แล้วเรียกใน
  `system.beforeEvents.startup` ครั้งเดียว — เพิ่มคำสั่งใหม่ = เพิ่ม 1 บรรทัด
- ทั้งก้อนอยู่ใน try/catch ถ้าคำสั่งหนึ่งพัง คำสั่งอื่นยังลงทะเบียนได้
  (แต่ตัวที่พังจะหายไปเงียบ ๆ — `logWarn` แจ้ง)

## รูปแบบภายใน module

- `config.js` เก็บค่าคงที่และข้อความ — ไม่มี magic number ใน logic
- `core/` ตรรกะล้วน ไม่เรียกฟอร์ม
- `ui/` สร้างฟอร์มและคืนผล
- `utils/` ตัวช่วยเฉพาะโมดูล
- `data/` ตารางข้อมูลขนาดใหญ่ (`vanilla-items.js` 123.8 KB)

## จุดเสี่ยง

- `events/index.js` เป็นจุดรวมเดียว ถ้าพัง ทุกฟีเจอร์หยุด
  แต่ละ handler มี try/catch แล้ว ส่วนตัว index เองไม่มี outer guard
- ชื่อ event ใน `router.on` เป็น string ไม่มี type check
- `Registry.sweep()` วิ่งทุก 600 ติ๊กและวนทั้ง Map
- apicheck ผ่านแล้ว: toggle `gameRules.locatorBar` ถูกลบ และ
  `EntityDamageCause.suicide` (dropheads/utils/helpers.js) เปลี่ยนเป็น `selfDestruct`
- `inventorySorter/data/vanilla-items.js` ใหญ่ 123.8 KB — `commands/sort-command.js`
  โหลดด้วย `import()` ตอนกดเรียงครั้งแรก ไม่โหลดตอนเปิดโลก
- งานหนักต่อติ๊กเก็บงบเวลาแยกตัว: `treeCapitator` 2 ms, `veinMiner` 3 ms
  และการสแกนเส้นแร่แบ่งทำทีละนิด (`scanBudgetMs` 1 ms) ไม่ทำใน event ทุบ
- `shared/connectedScan.js` เป็นตัวไล่พื้นที่ตัวเดียวของทั้งสองระบบ
  (`stepScan` = ทำทีละส่วน, `budgetMs <= 0` = ไม่ทำงานเลย)

## จุดขยาย

- ฟีเจอร์ใหม่ที่ต้องรับ event → เพิ่มไฟล์ใน `router/` ของ event นั้น
- ฟีเจอร์ที่ไม่มี event (เช่นคำสั่งล้วน) → `plugin/` แล้ว import จาก router ที่ใกล้สุด
- อย่าเพิ่ม `world.afterEvents.subscribe` ใน `main.js`
