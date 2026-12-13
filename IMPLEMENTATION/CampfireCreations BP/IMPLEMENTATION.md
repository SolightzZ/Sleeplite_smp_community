# Implementation — CampfireCreations BP

ไม้เสียบอาหารย่างบนแคมป์ไฟ (ไอเทมอยู่ในแพ็กทรัพยากร)

## ไฟล์ที่ต้องแตะ

```
scripts/main.js     ไฟล์เดียว 1.8 KB
```

## เพิ่มพฤติกรรมให้ไอเทม

1. เปิด `scripts/main.js`
2. เพิ่มคีย์ใน `componentHandlers` — คีย์คือ component id เต็ม:

```js
const componentHandlers = {
   'vf_campfire_creations:eat_new_skewer'(player) {
      addEffect(player, 'resistance', 1);
   },
};
```

3. ประกาศ component id เดียวกันในไอเทม JSON ของแพ็กทรัพยากร
4. ไม่ต้องแก้การลงทะเบียน — ลูปอ่าน `Object.entries(componentHandlers)`

ตัวช่วยที่มีอยู่แล้ว: `randomInt`, `chance`, `addEffect`, `applyDamage`
ความยาว effect เริ่มต้น `EFFECT_DURATION = 240`

## กฎที่ต้องรักษา

- ตรวจ `player?.isValid()` ก่อนเรียก `addEffect` / `applyDamage`
- ใช้ `EntityDamageCause` จาก `@minecraft/server` ไม่ใส่สตริงเอง
- ถ้าตารางสูตรจะเกิน ~6 อย่าง ให้ย้ายเป็น `config.js` ก่อนไฟล์จะโต

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/CampfireCreations BP/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การกินไอเทมแล้วได้ effect จริง
- ชื่อ component ในโค้ดกับในแพ็กทรัพยากรต้องตรงกัน แต่ไม่มีอะไรตรวจให้
- ใช้ `@minecraft/server` `2.6.0`
