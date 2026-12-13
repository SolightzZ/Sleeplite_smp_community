# Design — `test/gpt.js` คุย ChatGPT ผ่าน Edge แล้วเซฟ `.md`

วันที่: 2026-12-13
สถานะ: อนุมัติแล้ว

## เป้าหมาย

ผู้ใช้รันคำสั่งเดียวจาก terminal แล้วได้ไฟล์บันทึกคำถาม/คำตอบจาก
chatgpt.com (บัญชีที่ login ใน Edge) โดยไม่ต้องพิมพ์เองในเว็บ:

```bash
npm run gpt -- --prompt "คำถามที่จะคุย"
node test/gpt.js --prompt "คำถามที่จะคุย" --new
```

## ข้อเท็จจริงที่ตรวจแล้ว (2026-12-13)

- โปรแกรม `browse` (C:\Users\User\.local\bin\browse.exe) เรียก browser tools
  ได้ตรงจาก CLI: `browse navigate <url>`, `browse snapshot --tab N`,
  `browse fill --tab N --ref eX --value ...`, `browse click/eval/upload`
  และทุกตัวรับ `--json '<object>'` ทุกตัวพิมพ์ผลลัพธ์เป็น JSON
- Relay HTTP ตรง ๆ (`http://127.0.0.1:19988/...`) ตอบ 401 ยกเว้น `/`
  ต้องใช้ pairing token — เครื่องมือ standalone ไม่ควรพึ่งโปรโตคอลภายในนี้
- ช่องพิมพ์ของ ChatGPT ปัจจุบันเป็น contenteditable `role=textbox`
  aria-label "ถาม ChatGPT" (ไม่มี `#prompt-textarea` แล้ว) ปุ่มส่ง
  (aria "ส่ง") โผล่และกดได้หลังพิมพ์ ขณะกำลังตอบจะมีปุ่มหยุด (aria "หยุด")
- คำตอบล่าสุดในหน้าแชทอยู่ใต้หัวข้อระดับ 4 "ChatGPT พูดว่า:" และข้อความ
  ของคำตอบคือ `innerText` ของ parent ของหัวข้อนั้น (ตรวจกับแชทเดิม
  `c/6b1e9fc7-...` ได้ 23,339 ตัวอักษรตรงกับคำตอบที่ดึงด้วยวิธีนี้ก่อนหน้า)
- ไฟล์แนบ: หน้าเว็บมี `input[type=file]` หลายตัว ตัวที่รับไฟล์ทั่วไปคือตัวที่
  `accept=""` และ `multiple=true` (ตรวจตำแหน่งด้วย eval ก่อนอัปโหลดทุกครั้ง
  ไม่จับชื่อ aria-label ตามภาษา UI)

## ทางเลือกที่พิจารณา

| ทางเลือก | ผล | เหตุผล |
|---|---|---|
| A. `gpt.js` สปอว์น `browse` CLI (เลือก) | เลือก | ใช้ login/extension ตัวเดียวกับ agent, ไม่มี dependency ใหม่, ไม่ต้องยุ่ง token |
| B. สปอว์น `browse mcp` แล้วพูด JSON-RPC เอง | ไม่เลือก | โค้ด framing/request id มากกว่า เสี่ยงพังเมื่อโปรโตคอลเปลี่ยน |
| C. ยิง relay HTTP ตรง ๆ | ไม่เลือก | 401 ต้องมี pairing token เป็นความลับ โปรโตคอลภายใน |

## สเปกของเครื่องมือ

ไฟล์: `test/gpt.js` (CommonJS, Node stdlib ล้วน ตามแบบ `test/chatgpt-50p.js`)
และบรรทัดเดียวใน `package.json`: `"gpt": "node test/gpt.js"`

flags:

| flag | ความหมาย |
|---|---|
| `--prompt=TEXT` | คำถาม (บังคับ) รับแบบ `--prompt TEXT` ด้วย |
| `--new` | เปิดแชทใหม่ที่ `https://chatgpt.com/` |
| (ไม่มี `--new`) | ต่อแชทล่าสุดจาก `test/gpt-data/session.json` ถ้ามีและ `--chat` ไม่ได้ระบุ ถ้าไม่มี session ให้เปิดแชทใหม่ |
| `--chat=URL` | เปิด URL แชทนั้นโดยตรงและจำลง session |
| `--file=PATH` | แนบไฟล์นี้เข้าแชทก่อนส่ง (ส่งซ้ำได้หลายไฟล์) |
| `--out=NAME` | ชื่อไฟล์ออกภายใต้ `test/gpt-data/` ไม่ใส่นามสกุลให้ ไม่ใส่เลยใช้ `<เวลา>-<slug จาก prompt>` |
| `--timeout=SEC` | เวลารอคำตอบสูงสุด ดีฟอลต์ 300 |
| `--help` | พิมพ์ usage |

ขั้นตอนทำงาน:

1. อ่าน args, ตรวจ `--prompt` มี, อ่าน `session.json` (ถ้ามีและไม่ได้ `--new`)
2. `browse status --json` — ถ้า browser ไม่เชื่อม (`extension.connected`
   ไม่จริง) ให้หยุดพร้อมข้อความบอกให้เปิด Edge และเปิดส่วนขยาย browse
   ห้ามลองวนซ้ำ
3. `browse navigate <url> --json` เปิดแท็บใหม่ (กลุ่ม `gpt`) ได้ tab id
4. รอช่องพิมพ์โผล่: snapshot หา `textbox` ที่ชื่อ Ask ChatGPT/ถาม ChatGPT
   (regex หลายภาษา) ถ้าเจอหน้า login แทน ให้หยุดพร้อมบอกให้ login
   ในแท็บนั้นแล้วรันใหม่
5. ถ้ามี `--file`: eval หา index ของ file input ที่รับไฟล์ทั่วไป
   แล้ว `browse upload` ด้วย selector `input[type=file] >> nth=<index>`
   รอชื่อไฟล์โผล่ในหน้า
6. `browse fill` ช่องพิมพ์ด้วย prompt แล้ว snapshot หาปุ่มส่ง
   (`ส่ง`/`Send`) ที่ไม่ disabled แล้ว click
7. poll ทุก ~3 วินาทีด้วย eval: กำลังตอบอยู่ = มีปุ่ม aria หยุด/Stop;
   จบเมื่อปุ่มหยุดหายและข้อความคำตอบล่าสุดเท่าเดิม 2 รอบติดกัน
   เกิน `--timeout` ให้หยุดแบบ error โดยยังเซฟคำตอบที่ได้บางส่วน
   ถ้ามี พร้อมหมายเหตุในไฟล์ว่า timeout
8. ดึงคำตอบล่าสุดจาก parent ของหัวข้อ "ChatGPT พูดว่า:" ตัวสุดท้าย
   (fallback: หา h4 ที่มีคำว่า ChatGPT) อ่าน `location.href` เป็น URL แชท
9. เขียน `test/gpt-data/<ชื่อ>.md` (ไม่เขียนทับ ห้ามชนชื่อเดิม ให้เติม
   `-2`, `-3` ต่อท้าย) โครงไฟล์: หัวข้อคำถาม, ไฟล์แนบ, เวลา, URL แชท,
   คำตอบดิบ และอัปเดต `session.json` เป็น `{conversationUrl, updatedAt}`
10. พิมพ์บรรทัดสรุป `OK: saved test/gpt-data/<file>.md` และปิดแท็บที่เปิดเอง

ข้อห้ามในตัวเครื่องมือ: ห้ามเขียนทับไฟล์ใน `gpt-data/` ที่มีอยู่,
ห้ามส่งคำถามซ้ำอัตโนมัติเมื่อไม่แน่ใจว่าส่งสำเร็จ (หยุดถามผู้ใช้),
ห้ามเก็บ token/cookie ใด ๆ ในไฟล์ที่เซฟ

## เกณฑ์ตรวจ

1. `node test/gpt.js --help` พิมพ์ usage และจบ exit 0
2. ไม่ใส่ `--prompt` → exit 1 พร้อมข้อความ usage สั้น
3. รันจริงคำถามสั้นแบบเปิดแชทใหม่: ได้ไฟล์ `.md` ใหม่ใน `gpt-data/`
   มีคำถาม คำตอบไม่ใช่ค่าว่าง และมี URL แชท
4. รันต่อแชทเดิมทันทีโดยไม่ใส่ `--new`: URL ในไฟล์ที่สองเป็นแชทเดียวกัน
   กับไฟล์แรก และคำตอบอ้างบริบทของคำถามแรกได้
5. `npm run check` ผ่าน (มี eslint ครอบ `test/*.js`)
