# Implementation — CustomFrames (Addon)

กรอบภาพวาดกำหนดเอง เปลี่ยนขนาดและพื้นผิวได้ด้วยแปรง

## ไฟล์ที่ต้องแตะ

```
scripts/CustomFrames.js        ไฟล์เดียว 9.3 KB (event + UI + block state)
blocks/custom_paintings.json   บล็อก + state custom:width/height/variant_*
items/custom_brush.json        แปรง
recipes/                       สูตรแปรงและกรอบ
```

## เพิ่มพื้นผิวใหม่

1. เพิ่มรูปในแพ็กทรัพยากรที่ `textures/blocks/custom_paintings/`
2. เปิด `scripts/CustomFrames.js`
3. เพิ่มใน `TEXTURE_OPTIONS` — **`index` ต้องเรียงต่อกัน ไม่ข้ามเลข**

```js
const TEXTURE_OPTIONS = [
   // ...
   { name: 'MyNewArt', index: 13, icon: 'textures/blocks/custom_paintings/13' },
];
```

`applyTexture()` แปลง `index` เป็น state:
`variant_page = floor(index / 16)`, `variant_slot = index % 16`
บล็อกจึงต้องมี state ทั้งสองตัว และ capacity 16 ช่องต่อหน้า

## เพิ่มขนาดสำเร็จรูป

เพิ่มในอาร์เรย์ `SIZES`:

```js
const SIZES = [
   // ...
   { name: '3x3', w: 3, h: 3 },
];
```

ขนาดกำหนดเองใช้ slider 1–8 ใน `showCustomSizeForm()` แก้ที่ตัวเลขนั้น

## รูปแบบโค้ดที่ต้องตาม

- ลงทะเบียน block component ใน `world.beforeEvents.worldInitialize`
  (API 1.12 ไม่มี `startup`)
- เปิดฟอร์มด้วย `system.run()` เพราะอยู่ใน `beforeEvents`
- ทุกฟอร์มจบด้วย `.catch()` และตรวจ `player?.isValid` ก่อนใช้ผล
- ตรวจ `block.typeId !== 'custom:paintings'` ก่อนเขียน state ทุกครั้ง

## คำสั่งตรวจ

```bash
npm run check
node test/apicheck.js --path="behavior_packs/CustomFrames (Addon)/scripts"
```

## ทดสอบนอกเกมไม่ได้

- การเปิดฟอร์มจาก block component
- การเปลี่ยน state แล้ว hìnhเปลี่ยนจริง
- API เป็น 1.x (`1.12.0` / `1.3.0`) ต่างจากแพ็กหลักมาก อย่าคัดลอกโค้ดข้ามแพ็ก
