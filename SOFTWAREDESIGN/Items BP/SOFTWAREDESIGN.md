# Software Design — Items BP

## หน้าที่

เป็นที่เก็บนิยามไอเทมของเซิร์ฟเวอร์ แยก 4 หมวด และลงทะเบียนใน creative catalog

## การออกแบบข้อมูล

```
items/Foods/     อาหาร
items/tools/     เครื่องมือ
items/addons/    ของเสริมจาก addon อื่น
items/events/    ของที่ใช้ในงาน event
item_catalog/crafting_item_catalog.json   หมวดใน creative inventory
```

## หลักการ

- **แยกตามการใช้งาน ไม่ใช่ตามวัสดุ** — ทำให้รู้ว่าของชิ้นนั้นมีไว้ทำอะไร
- **สูตรไม่ได้อยู่ที่นี่** — สูตรทั้งหมดอยู่ใน `CraftRecipes BP`
  แพ็กนี้จึงเปลี่ยนได้โดยไม่กระทบสูตร ยกเว้นกรณีที่ไอเทมไม่มีสูตร
- **`item_catalog` เป็นจุดลงทะเบียนเดียว** — ไอเทมที่ไม่อยู่ใน catalog
  จะหายจาก creative แต่ยังใช้คำสั่งได้

## จุดเสี่ยง

- ไอเทมที่อ้างในสคริปต์ของแพ็กหลักต้องมี identifier ตรงกัน
- ไม่มี test — พิมพ์ identifier ผิดแล้วเกมเงียบ

## จุดขยาย

เพิ่มไอเทม = 1 ไฟล์ในหมวดที่ตรง + 1 entry ใน `crafting_item_catalog.json`
ถ้าต้องมีสูตร ให้เพิ่มที่ `CraftRecipes BP`
