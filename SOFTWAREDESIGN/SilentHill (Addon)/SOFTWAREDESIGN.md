# Software Design — SilentHill (Addon)

## หน้าที่

เพิ่มมอนสเตอร์ Silent Hill 21 ตัว พร้อม animation และดาเมจผ่าน mcfunction

## การแบ่งงาน 3 ส่วน

```
entities/jsart_*.json     นิยามมอน + event ที่เรียก mcfunction
functions/*.mcfunction    สั่ง animation, ดาเมจ, เสียง (48 ไฟล์)
scripts/                  ตรรกะที่ mcfunction ทำไม่ได้
```

## การออกแบบสคริปต์

```
main.js                64 B — import 2 ไฟล์เท่านั้น ไม่มีตรรกะ
item_trigger.js        1.5 KB — ไอเทมสั่งงานมอน
durability_manager.js  10.1 KB — ความคงทนไอเทมพิเศษ
```

- **entry เป็น import ล้วน** — ลำดับการโหลดชัดเจน อ่านง่าย
- **งานหนักอยู่ที่ mcfunction** — ไม่กินสคริปต์ runtime ของเกม
- สคริปต์แตะเฉพาะสิ่งที่ mcfunction ทำไม่ได้ (ตรวจไอเทม, durability)

## จุดเสี่ยง

- mcfunction 48 ไฟล์ชื่อปนภาษา (`JS'_Silent_Hill_[4.0.0].mcfunction`
  มีอัญประกาศและ `[ ]`) ต้อง quote ทุกครั้งในคำสั่งเชลล์
- ถ้า entity อ้างชื่อ mcfunction ผิด จะไม่เกิดอะไรและไม่มี error ที่ชัด
- apicheck ผ่านแล้ว: `suicide` เปลี่ยนเป็น `EntityDamageCause.selfDestruct`
  และเมธอด `#calculateArmorStats` (ที่เรียก `ItemComponentTypes.Armor`)
  ถูกลบเพราะไม่มีใครเรียก — ถ้าต้องใช้ armor stats ต้องหาข้อมูลอีกทาง
- `@minecraft/server` `2.13.0-beta` เท่าแพ็กหลักแล้ว

## จุดขยาย

เพิ่มมอน = entity 1 ไฟล์ + mcfunction ของมอนนั้น
ไม่ต้องแก้ `main.js` ยกเว้นมอนต้องใช้สคริปต์
