# Software Design — CustomFrames (Addon)

## หน้าที่

ให้ผู้เล่นสร้างภาพวาดกำหนดเองด้วยแปรงบนกรอบ (custom painting)

## การออกแบบโค้ด

```
scripts/CustomFrames.js   9.3 KB ไฟล์เดียว
blocks/custom_paintings.json
items/custom_brush.json
recipes/custom_brush_recipe.json, custom_frame_recipe.json
```

## รูปแบบที่ใช้

- **Single-file event handler** — ฟัง event การใช้ไอเทมแปรงและ взаимодействиеกับบล็อก
- เก็บข้อมูลภาพในบล็อกเอง (block state / entity) ไม่มีฐานข้อมูลภายนอก
- ใช้ `@minecraft/server` `1.12.0` และ `server-ui` `1.3.0`

## การไหลของข้อมูล

```
ผู้เล่นใช้แปรง
  → ตรวจบล็อกCustomFrame
  → บันทึกสี/ภาพลงในตัวบล็อก
  → อ่านค่ากลับมาแสดง
```

## จุดเสี่ยง

- API รุ่น 1.x — สัญญาณ event บางตัวต่างจาก 2.x ที่แพ็กหลักใช้
  ห้ามคัดลอกโค้ดจากแพ็กหลักมาใส่
- ไฟล์เดียว 9.3 KB จัดการทั้ง event, UI และข้อมูล
- มี test 1 ไฟล์ (`test/units/CustomFrames (Addon)/scripts/CustomFrames.test.js`) แต่ยังไม่มี config แยก

## จุดขยาย

ถ้าจะเพิ่มเครื่องมือใหม่ (ยางลบ, ถังสี) ให้แยกฟังก์ชันต่อเครื่องมือ
ในไฟล์เดิมก่อน แล้วค่อยแยกไฟล์เมื่อเกิน 2 เครื่องมือ
