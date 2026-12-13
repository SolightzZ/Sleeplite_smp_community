# Implementation — Goblintraders (Addon)

พ่อค้าโกลบิน 5 แบบตามไบโอม ไม่มีสคริปต์

## ไฟล์ที่ต้องแตะ (ต่อพ่อค้า 1 ตัว)

```
entities/<name>.json        entity + อ้างตารางเทรด
trading/<ชุด>/              ไฟล์เทรดของพ่อค้าตัวนั้น
loot_tables/<name>.json     ของที่ถือ/ดรอป
spawn_rules/<name>.json     ไบโอมและความถี่
```

## เพิ่มพ่อค้าใหม่ 1 ตัว

1. สร้าง entity ใน `entities/` และตั้ง identifier
2. สร้างโฟลเดอร์ `trading/<ชุด>_globin_trades/` (สะกด `globin` ตามของเดิม)
   แล้วใส่ไฟล์เทรด
3. ชี้ path ตารางเทรดจาก entity ให้ตรงโฟลเดอร์ที่สร้าง
4. เพิ่ม `loot_tables/` และ `spawn_rules/` ตามรูปแบบพ่อค้าตัวอื่น
5. ตรวจ JSON:

```bash
node -e "JSON.parse(require('fs').readFileSync('behavior_packs/Goblintraders (Addon)/entities/goblintrader.json','utf8')); console.log('ok')"
```

## กฎที่ต้องรักษา

- สะกด `globin` (ไม่มี `t`) ใน `trading/` — ชื่อเดิม ห้ามแก้ เพราะ path ถูกอ้าง
- ชื่อไฟล์ entity ไม่ตรงกับชื่อโฟลเดอร์เทรด (`endgoblintrader` vs
  `end_globin_trades`) ต้องอ่าน path สองทางทุกครั้ง
- variant ทำด้วย identifier แยก (`_B`, สีฟ้า) ไม่ใช้ variant component

## คำสั่งตรวจ

```bash
npm run check
node test/structure.js "behavior_packs/Goblintraders (Addon)" --depth=2
```

## ทดสอบนอกเกมไม่ได้

- ตารางเทรดแสดงถูกในหน้าค้าจริง
- spawn rule ทำให้เกิดในไบโอมที่ตั้งไว้
