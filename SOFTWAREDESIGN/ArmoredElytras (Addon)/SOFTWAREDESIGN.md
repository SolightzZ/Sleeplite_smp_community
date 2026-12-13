# Software Design — ArmoredElytras (Addon)

## หน้าที่

ทำให้เอลีทราใส่คู่กับเกราะได้ (ไอเทม `colytra`)
ตรวจชิ้นเกราะที่ใส่และสลับค่า durability ระหว่างเอลีทรากับเกราะ

## การออกแบบโค้ด

```
scripts/index.js            entry 26 B, import ไฟล์เดียว
scripts/elytra/system.js    ตรรกะทั้งหมด (26.3 KB) — obfuscated
scripts/elytra/armor.js     calculateArmorDamage + ชุด damage cause — obfuscated
scripts/elytra/utils.js     ตัวช่วย (8.0 KB) — obfuscated
scripts/elytra/consts.js    lore ของ enchantment + ชุด enchant ของอีลีทรา
```

`system.js`, `armor.js`, `utils.js` ผ่าน obfuscator (ชื่อ `_0x...`)
อ่านและแก้ด้วยมือไม่ได้ แก้ได้เฉพาะข้อมูล JSON และ `consts.js`

## รูปแบบที่ใช้

- **Entry ผอม** — `index.js` ไม่มีตรรกะ ทำหน้าที่ import เท่านั้น
  ทำให้ manifest ชี้ไฟล์ที่ไม่ต้องแก้บ่อย
- **รวมศูนย์ใน `system.js`** — ฟังก์ชันหลักของฟีเจอร์อยู่ในไฟล์เดียว
  ง่ายต่อการอ่านทั้งระบบ แต่ไฟล์ใหญ่และผูกกันแน่น
- **ค่าคงที่แยกไฟล์** — `consts.js` เก็บตาราง lore ของ enchantment
  ส่วนชุด damage cause อยู่ใน `armor.js` ซึ่งเป็นไฟล์ obfuscated

## การไหลของข้อมูล

```
event (ใส่/ถอด/ใช้เอลีทรา)
  → system.js ตรวจชนิดเกราะ
  → อ่าน/เขียน durability ผ่าน itemStack
  → คงไอเทม colytra เป็นตัวพา
```

## จุดเสี่ยง

- `system.js` 26 KB มี test ที่ `test/units/ArmoredElytras (Addon)/scripts/elytra/system.test.js` แต่พฤติกรรมในเกม (สลับ durability, ใส่/ถอดจริง) ต้องทดสอบในเกมเท่านั้น
- ไม่มี `shared/` ของตัวเอง ทั้งแพ็กใช้ `@minecraft/server` `2.2.0`
  ซึ่งเก่ากว่าแพ็กหลัก (2.13.0-beta) — ห้ามคัดลอกโค้ดข้ามแพ็กตรง ๆ
- ใช้ API รุ่น stable ไม่มี `system.beforeEvents.startup` แบบใหม่

## จุดขยาย

เพิ่มชุดเกราะ = ไอเทม JSON + สูตร JSON เท่านั้น
ค่าเกราะอ่านจาก component `equippable` (`totalArmor`, `totalToughness`)
จึงไม่มีรายการชุดให้ลงทะเบียนในโค้ด
ถ้าจะแก้ตรรกะ durability ต้องขอไฟล์ต้นฉบับจากผู้สร้างก่อน
