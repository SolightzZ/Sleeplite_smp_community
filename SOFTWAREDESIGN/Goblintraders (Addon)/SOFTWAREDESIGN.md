# Software Design — Goblintraders (Addon)

## หน้าที่

พ่อค้าโกลบิน 5 แบบตามไบโอม พร้อมตารางเทรดและของที่ถือ

## การออกแบบข้อมูล (3 ชั้นต่อพ่อค้า 1 ตัว)

```
entities/<name>.json        ตัว entity + ตารางเทรดที่อ้าง
trading/<ชุด>/              ไฟล์เทรด แยกตามชนิดพ่อค้า
loot_tables/<name>.json     ของที่ดรอป/ถือ
spawn_rules/<name>.json     ไบโอมและความถี่การเกิด
```

- ชื่อไฟล์ 3-4 ไฟล์ต้องตรงกันต่อพ่อค้า 1 ตัว
- `veingoblintrader` มี 2 ตัวแปร (ปกติ/ฟ้า), `endgoblintrader` มี `_B`
  เป็นการทำ variant ด้วย identifier แยก ไม่ใช้ variant component
- `loot_tables/equipment/` เก็บชุดที่พ่อค้าถือ

## จุดเสี่ยง

- สะกด `globin` (ไม่มี `t`) ใน `trading/` — ชื่อเดิม ห้ามแก้ เพราะ path ถูกอ้าง
- ชื่อไฟล์ entity ไม่ตรงกับชื่อโฟลเดอร์ trading (`endgoblintrader` vs `end_globin_trades`)
  ต้องอ่าน two-way ทุกครั้ง
- `min_engine_version` 1.26.10 แต่ไฟล์สร้างจาก Bridge 2.7.48

## จุดขยาย

เพิ่มพ่อค้าใหม่ = entity + trading + loot table + spawn rule (4 ไฟล์)
แล้วอัปเดต resource pack ที่ประกาศ UUID ไว้ใน dependency
