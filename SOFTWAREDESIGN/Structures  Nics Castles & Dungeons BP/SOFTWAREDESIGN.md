# Software Design — Structures  Nics Castles & Dungeons BP

**ชื่อโฟลเดอร์มีช่องว่าง 2 ตัว** — quote ทุกครั้งในคำสั่ง

## หน้าที่

เพิ่มปราสาท 2 แบบ (`c1`, `c2`) และดันเจี้ยน 4 แบบ (`d1`–`d4`)

## การออกแบบข้อมูล

```
structures/c1_cmd, c1_1 … c1_4, c1_pri, c2_cmd, c2_pri,
           d1_cmd, d1_pri, d2_cmd, d2_pri, d3_cmd, d3_pri, d4_cmd, d4_pri,
           d4_1 … d4_5
features/<name>_cmd.json
feature_rules/<name>_cmd.json
functions/d2_pri.mcfunction
```

## แนวคิด `_cmd` และ `_pri`

- `_cmd` = ชิ้นหลักที่เกมวางให้ผู้เล่นเห็นจากระยะไกล
- `_pri` = ชิ้นภายในที่วางซ้อนเข้าไป
- `c1` และ `d4` มีชิ้นย่อยหลายชิ้น (`c1_1` … `c1_4`, `d4_1` … `d4_5`)
  บอกว่าโครงสร้างใหญ่ถูกแบ่งเป็นหลาย mcstructure
- การประกอบชิ้นย่อยใช้ mcfunction เฉพาะ `d2` (`d2_pri.mcfunction`)
  แพ็กอื่นทำผ่าน feature อย่างเดียว

## การตัดสินใจสำคัญ

- ใช้ `_cmd`/`_pri` เป็น convention มากกว่าโครงสร้างบังคับ
  จึงอ่านชื่อแล้วเดาบทบาทได้ทันที
- วางโครงสร้างใหญ่เป็นหลายชิ้น ลดขนาด mcstructure ต่อไฟล์

## จุดเสี่ยง

- ชิ้นย่อยที่ไม่มี mcfunction หรือ feature มาประกอบ จะไม่ถูกวาง
  (เช่น `c1_1` … `c1_4` ไม่มีตัวสั่งใน BP นี้)
- ไม่มี loot table → หีบในปราสาทใช้ของ vanilla
- ชื่อโฟลเดอร์มีช่องว่าง 2 ตัว ต้อง quote เสมอ

## จุดขยาย

เพิ่มดันเจี้ยนใหม่ = `<name>_cmd` + `<name>_pri` + feature + feature rule
ถ้ามีชิ้นย่อย ให้เพิ่ม mcfunction ประกอบแบบ `d2_pri.mcfunction`
