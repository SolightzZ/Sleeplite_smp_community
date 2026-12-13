# AGENTS.md — Sleeplite SMP (world: smp-dev)

ไฟล์นี้เป็นดัชนีและกฎเหล็ก เนื้อหาแยกเป็น 4 ไฟล์:

| ต้องการอะไร | ไปที่ |
|---|---|
| ข้อเท็จจริงถาวร: แพ็ก, เวอร์ชัน API, โครงสคริปต์, กฎโค้ด, ข้อควรระวัง, เครื่องมือ `test/`, dependency, skill | `MEMORY.md` |
| ขั้นตอนทำงาน: เริ่มงาน, เพิ่มฟีเจอร์, อัปเดตเวอร์ชัน, ตรวจก่อนส่ง | `PLAN.md` |
| งานที่ยังค้าง | `TODO.md` |
| ประวัติงานตามวันที่ | `CHANGELOG.md` |
| คำศัพท์เรื่องโค้ด (component, quality, performance, architecture, design, implementation) | `GLOSSARY.md` |
| มีอะไรอยู่ในแพ็ก | `ARCHITECTURE/<แพ็ก>/ARCHITECTURE.md` |
| จะลงมือแก้แพ็ก | `IMPLEMENTATION/<แพ็ก>/IMPLEMENTATION.md` |
| เหตุผลการออกแบบ | `SOFTWAREDESIGN/<แพ็ก>/SOFTWAREDESIGN.md` |
| หา field หรือ component ของ JSON | `npm run docs -- --search=TEXT` |
| ตรวจ JSON กับ schema | `npm run schemas` |
| ตรวจก่อนส่งงาน | `npm run qa` (หรือ `npm run check` และ `npm test`) |

ถ้าไม่แน่ใจเรื่องโครงสร้าง ให้รัน `node test/structure.js`

## กฎเหล็ก (อ่านทุกครั้ง)

- **ห้ามแตะ `db/`** และห้ามแก้หรือลบข้อมูล world
- **ห้ามอ้างผล test ที่ไม่ได้รันจริง** อ้างได้เฉพาะผลที่รันแล้ว เช่น
  `node test/unit.js --record` หรือ `npm run qa`
- **ก่อนส่งงาน** รัน `npm run qa` (staticcheck, check, unit, leakcheck,
  bench, report) และอ่านสรุปที่ `temp/qa-report.md`
- **ตัวเลข bench/leak/report เป็นเวลา Node ใต้ mock** ไม่ใช่ TPS/CPU/RAM
  ในเกม ห้ามอ้างเป็นประสิทธิภาพในเกม
- **ชื่อโฟลเดอร์มีช่องว่างและ `&`** ต้องใส่ quote ทุกครั้งในคำสั่ง
- **สคริปต์ obfuscated** ของ `ArmoredElytras (Addon)/scripts/elytra/`
  ห้ามแก้หรือ reformat
- **โค้ด shared ของ `Javascript For Bedrock BP` และ `Economy-Addon`**
  ต้องเหมือนกันทุกไบต์ แก้ไฟล์หนึ่งให้ copy ไปอีกไฟล์ทันที
  (`events/logger.js` ต่างกันโดยตั้งใจ)
- **JSON เข้มงวด** ห้ามคอมเมนต์ ห้าม trailing comma
- ใช้ ES module ไม่ใช้ TypeScript และตรวจผู้เล่นด้วย `pcheck(player)` ก่อนใช้

รายละเอียดทั้งหมดอยู่ใน `MEMORY.md` และ `PLAN.md`
