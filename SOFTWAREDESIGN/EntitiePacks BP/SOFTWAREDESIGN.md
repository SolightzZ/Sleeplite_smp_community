# Software Design — EntitiePacks BP

## หน้าที่

แก้ entity ของเกมและเพิ่ม entity ที่ใช้ร่วมกับระบบสคริปต์
(`gravestone_storage` สำหรับหลุมศพ, `seat` สำหรับนั่ง, `player` ที่ override)

## การออกแบบข้อมูล

```
entities/          นิยาม entity (components, behaviors)
entities/player.json      override entity ผู้เล่น
spawn_rules/bat.json      กติกาการเกิดของค้างคาว
blocks/avanced_crafting.json
```

## หลักการ

- **Override ก่อนเพิ่มใหม่** — แก้ entity เดิมของ Mojang ด้วย identifier เดิม
  เกมจะใช้ไฟล์นี้แทน ไม่ต้องเปลี่ยนคำสั่งที่อ้าง typeId
- **แยก component กับ behavior** — ไฟล์ entity รวมทั้งสองส่วน
  ระวังชื่อ component ที่ชนกับของ vanilla
- **entity ที่สคริปต์ใช้** (`gravestone_storage`, `seat`) ถูกเรียกจาก
  `module/graveStones` ในแพ็กหลัก — ถ้าเปลี่ยน identifier สคริปต์พังทันที

## จุดเสี่ยง

- `player.json` กระทบทุกอย่างในเกม แก้แล้วต้องทดสอบก่อนใช้จริง
- ไม่มี test — identifier ที่พิมพ์ผิดจะไม่แจ้ง error
- แพ็กข้อมูลล้วน จึงไม่มี guard ในโค้ดคอยตรวจ

## จุดขยาย

เพิ่ม entity ใหม่ = 1 ไฟล์ใน `entities/` + spawn rule ถ้าต้องเกิดเอง
ไม่ต้องแก้ manifest
