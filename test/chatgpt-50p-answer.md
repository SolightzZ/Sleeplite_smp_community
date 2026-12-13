# คำตอบ ChatGPT — รองรับ 50 คน

ไฟล์นี้เก็บคำตอบจาก chatgpt.com เรื่องการปรับ `Javascript For Bedrock BP`
ให้รองรับ 50 คน ตามแผนใน `test/chatgpt-50p-plan.md`
ห้ามเขียนทับส่วน `## คำตอบดิบ` ด้วยการสรุป ให้วางคำตอบตามตัวอักษรเสมอ

## Baseline (ก่อนแก้)

รัน `npm run bench` วันที่ 2026-12-13 (5 รอบต่อฉาก, เวลา Node ใต้ mock ไม่ใช่ TPS/CPU ในเกม — ใช้เทียบก่อน/หลังแก้เท่านั้น):

| Scenario | Avg(ms) | Max(ms) | Callbacks | Handlers | Ticks |
|---|---:|---:|---:|---:|---:|
| players-40 | 0.47 | 0.79 | 60 | 80 | 20 |
| players-50 | 0.46 | 0.80 | 70 | 100 | 20 |
| players-60 | 0.49 | 0.86 | 80 | 120 | 20 |

ข้อสังเกต baseline: ฉาก mock ปัจจุบันยิงแค่ chat ธรรมดา ไม่ครอบคลุมงานหนักจริงในเกม (ขุดต่อเนื่อง, scan บล็อก, interact พร้อมกัน) เลขจึงแบนตามจำนวนคน — ห้ามสรุปว่ารองรับ 50 คนแล้วจากตารางนี้ ต้องดูคำตอบ ChatGPT ขั้น 3 และพิสูจน์ในเกมจริงด้วย IngameQA BP

## สรุปคำตอบ

1. โครงปัจจุบันมีพื้นฐานดี (Map/Set/WeakMap, cache ต่อติ๊ก, rotating cursor, time budget) แต่ 3 ช่องหลักคือ งานชนติ๊กเดียวกัน, Registry คัดลอก+ตรวจผู้เล่นซ้ำ, JobQueue ไม่มี admission cap
2. P0-01 Registry per-tick snapshot (คง contract เดิมของ `getPlayers()` ที่คืน copy, caller ใหม่ใช้ snapshot ตรง) ลดการกรองซ้ำตามสมมติฐาน 10 caller × 50 คนจาก 500 เหลือ 50 ครั้ง
3. P0-02 เพิ่ม offset ให้ `Interval.register()` กระจายงาน periodic โดยเฉพาะ tick 20/40 โดยไม่เปลี่ยนความถี่ (ห้ามลดความถี่ processJobs/processVeinJobs)
4. P0-03 JobQueue เพิ่ม capacity ต่อผู้เล่น/ต่อคิว + timeout cleanup จริง + exception isolation ระดับ Job (ตัวเลข cap เป็นค่าเริ่มทดสอบ ไม่ใช่ค่าพิสูจน์แล้ว)
5. P1 (cache allocation, messaging/broadcast, timing wheel) ChatGPT ระบุเองว่าข้อมูล call sites ไม่พอและยังไม่ควรรีบแก้ และยังไม่มีหลักฐาน BDS ยืนยัน 50 คน — ห้ามสรุปว่าพร้อมรองรับแล้ว

## คำตอบดิบ

วิเคราะห์ chatgpt-50p-prompt.md — ปรับ Minecraft Bedrock ให้รองรับ 50 Players

อ่านไฟล์ครบ 606 บรรทัด ยังไม่มีหลักฐานยืนยัน 50 Players บน BDS

จากโค้ดที่ให้มา ผมแยกการวิเคราะห์เป็น 3 ระดับ:

P0 — Critical: จุดที่อาจทำให้ภาระงานสะสม งานค้าง หรือเกิด latency เมื่อผู้เล่นจำนวนมากทำกิจกรรมพร้อมกัน ต้องจัดการก่อน

P1 — Optimization: ลด overhead และปรับปรุงประสิทธิภาพ โดยต้องรักษาพฤติกรรมเกมเดิม

Unverified: ประเด็นที่ต้องตรวจสอบเพิ่มเติม เพราะไม่มี implementation ของ module/router หรือผลทดสอบ BDS จริง

## 1. สรุปผลการตรวจสอบ

| หัวข้อ | สถานะ | ความสำคัญ |
|---|---|---|
| 1. Player iteration | พบจุดที่ลดรอบการวนซ้ำได้ | P0 |
| 2. Tick scheduling | พบการชนกันของรอบติ๊ก | P0 |
| 3. Registry snapshot | พบการคัดลอก Array ซ้ำ | P0 |
| 4. Broadcast / Form / Command | ข้อมูล call sites ไม่เพียงพอ | P1 |
| 5. JobQueue | มีข้อจำกัดด้าน throughput และ cleanup | P0 |
| 6. Architecture bottlenecks | ต้องตรวจ router และ module เพิ่ม | P1 |

ข้อสรุปสำคัญ: โครงสร้างปัจจุบันมีพื้นฐานที่ดี ได้แก่ Map, Set, WeakMap, cache ต่อติ๊ก, rotating cursor และ time budget แต่ยังมีช่องว่างสำคัญ 3 จุด:

- งานหลายประเภทเริ่มทำงานใน tick เดียวกัน
- Registry สร้าง Array ใหม่และตรวจสอบผู้เล่นซ้ำ
- JobQueue จำกัดจำนวนงานที่ประมวลผลต่อ tick แต่ไม่มี queue admission control ที่เห็นได้ในโค้ด

## P0 — ควรทำก่อน

### P0-01: ลดการวน Registry และการตรวจสอบผู้เล่นซ้ำ

ตอบคำถามข้อ 1 และ 3

จุดที่พบ — ไฟล์ `scripts/events/registry.js` (บรรทัดในคำตอบอ้างตามไฟล์ prompt ที่แนบ ไม่ใช่บรรทัดในไฟล์ต้นฉบับ):

| บรรทัดใน prompt | การทำงาน | ปัญหา |
|---|---|---|
| 79–87 | `getEntries()` | วน Registry และสร้าง Array ใหม่ |
| 90–99 | `getPlayers()` | วน Registry และสร้าง Array ใหม่ |
| 81–83 | `pcheck()` | ตรวจสอบ Player ทุกครั้งที่เรียก |
| 92–94 | `pcheck()` | ตรวจสอบ Player ซ้ำอีกรอบ |
| 101–107 | `sweep()` | วน Registry ทั้งหมด |
| 118–120 | Sweep ทุก 600 ticks | ตรวจสอบสถานะ Player ซ้ำตามรอบ |

ปัญหาที่เห็นได้ชัดคือ `getEntries()` และ `getPlayers()` ใช้แนวทางเดียวกันในการกรองผู้เล่น แต่สร้างผลลัพธ์คนละชุด หากมี 50 คน และมี caller หลายตัวเรียกสองเมธอดนี้ใน tick เดียวกัน จะเกิดการวน Registry ซ้ำหลายรอบ

วิธีแก้: แนะนำให้สร้าง Registry Snapshot ต่อ Tick โดยใช้ `system.currentTick` เป็นตัวกำหนดอายุข้อมูล ไฟล์ที่แก้: `scripts/events/registry.js`

```js
let _snapshotTick = -1;
let _playersSnapshot = Object.freeze([]);
let _entriesSnapshot = Object.freeze([]);

const refreshSnapshot = () => {
    const tick = system.currentTick;

    if (_snapshotTick === tick) return;

    const players = [];
    const entries = [];

    for (const entry of _registry.values()) {
        if (!pcheck(entry.player)) continue;

        players.push(entry.player);
        entries.push(entry);
    }

    _playersSnapshot = Object.freeze(players);
    _entriesSnapshot = Object.freeze(entries);
    _snapshotTick = tick;
};
```

จากนั้นเพิ่มเมธอดใหม่:

```js
getPlayersSnapshot() {
    refreshSnapshot();
    return _playersSnapshot;
},

getEntriesSnapshot() {
    refreshSnapshot();
    return _entriesSnapshot;
},
```

ข้อสำคัญ: อย่าเปลี่ยน `getPlayers()` เดิมให้คืน Snapshot ที่แชร์ร่วมกันทันที เพราะ caller บางตัวอาจเก็บผลลัพธ์ไว้ใช้นาน หรืออาจแก้ไข Array ที่ได้รับ ควรรักษา contract เดิม:

```js
getPlayers() {
    return [...this.getPlayersSnapshot()];
}
```

และให้ caller ที่ยืนยันแล้วว่าใช้เฉพาะภายใน tick เปลี่ยนมาใช้ `getPlayersSnapshot()` โดยตรง

ผลที่คาด (สมมติผู้เล่น 50 คน, caller 10 ตัวเรียกใน tick เดียวกัน): ก่อนปรับวน Registry 10 รอบ, ตรวจ `pcheck()` 500 ครั้ง, สร้าง Array 10 ชุด หลังปรับ (ถ้า caller ทั้งหมดใช้ Snapshot) วน 1 รอบ, ตรวจ 50 ครั้ง, สร้าง Array 1 ชุด ลดงานกรองได้ 90% — ตัวเลขนี้เป็นจำนวน operation ตามสมมติฐาน ไม่ใช่การรับประกันว่าจะลด CPU ลง 90%

ความเสี่ยง:

- Snapshot มีข้อมูล ณ tick ที่สร้างเท่านั้น Player อาจออกจากเกมหลังจากสร้าง Snapshot
- ห้ามใช้ Snapshot เป็นหลักฐานว่า Player ยัง valid ใน tick ถัดไป ต้องเรียก `pcheck(player)` ก่อนใช้งาน Player ตามกฎของแพ็ก
- `Object.freeze()` ป้องกันการแก้ Array แต่ไม่ได้ทำให้ Player object ภายใน immutable
- ดังนั้น Snapshot มีหน้าที่ลดการกรองและการสร้าง Array ไม่ใช่ใช้แทนการตรวจสอบความถูกต้องก่อนเรียก API

วิธีตรวจใต้ Mock: เพิ่มชุดทดสอบใหม่ทดสอบเรียก Snapshot 10 ครั้งใน tick เดียวกันและยืนยันว่า Registry ถูกวนเพียงครั้งเดียว, เปลี่ยน `system.currentTick` แล้วยืนยันว่ามี Snapshot ใหม่, ตรวจว่า Array จาก `getPlayers()` ยังเป็นคนละ reference, ตรวจ Snapshot เก่าไม่ถูกแก้เมื่อสร้างใหม่, ใช้ `npm run bench` เทียบก่อน/หลังโดยเพิ่ม scenario `registry-50x10`

### P0-02: กระจาย Tick Scheduling เพื่อลดงานชนกัน

ตอบคำถามข้อ 2 — ไฟล์ `scripts/router/System.RunInterval.js` (บรรทัด 547–556 ใน prompt):

| Function | Interval |
|---|---|
| FlashlightRunInterval | 4 |
| handleIdlePoller | 20 |
| processJobs | 1 |
| processVeinJobs | 1 |
| cinematicScheduler.tick | 2 |
| processTimers | 20 |
| processWelcomeQueue | 5 |
| processActiveAnimations | 5 |
| renderBorderParticles | 40 |
| magnetTick | MagnetConfig.TICK_SPEED |

ปัญหาการชนกัน: ไฟล์ `scripts/events/interval.js` ใช้ counter แยกแต่ละ interval แต่ทุกตัวเริ่มจาก counter: 0 ดังนั้นงานที่มี interval เป็นตัวหารร่วมของ tick เดียวกันจะทำงานพร้อมกัน ตัวอย่าง (สมมติเริ่มต้นพร้อมกัน):

- Tick 1: processJobs, processVeinJobs
- Tick 2: งาน Tick 1 + cinematicScheduler
- Tick 4: งาน Tick 1 + cinematicScheduler + Flashlight
- Tick 5: งาน Tick 1 + processWelcomeQueue + processActiveAnimations
- Tick 20: งาน Tick 1 + 2 + 4 + 5 + handleIdlePoller + processTimers
- Tick 40: งาน Tick 1 + 2 + 4 + 5 + 20 + renderBorderParticles

Tick 20 และ Tick 40 เป็นจุดที่ควรตรวจสอบเป็นพิเศษ

วิธีแก้: เพิ่ม offset ให้ `Interval.register()` โดยไม่เปลี่ยนความถี่ของแต่ละงาน ไฟล์: `scripts/events/interval.js`, `scripts/router/System.RunInterval.js`

```js
register(fn, ticks, offset = 0) {
    _intervals.push({
        fn,
        ticks,
        counter: offset % ticks,
    });
},
```

กำหนด phase ตัวอย่าง: processJobs (1, offset 0), processVeinJobs (1, 0), cinematicScheduler (2, 0), Flashlight (4, 1), processWelcomeQueue (5, 2), processActiveAnimations (5, 0), handleIdlePoller (20, 3), processTimers (20, 10), renderBorderParticles (40, 15) — ตารางนี้เป็นค่าเริ่มต้นสำหรับทดลอง ไม่ใช่ค่าที่พิสูจน์แล้วว่าเหมาะสมที่สุด และงาน interval 1 กระจาย offset ไม่ได้เพราะต้องทำทุก tick อยู่แล้ว

งานที่อาจลดความถี่ได้ (ทดลองเท่านั้น): renderBorderParticles คงเดิม 40, handleIdlePoller ทดลอง 40 (ต้องตรวจ AFK detection), processWelcomeQueue ทดลอง 10 (ต้องตรวจเวลาส่ง Welcome), processActiveAnimations คงเดิมก่อน (ต้องตรวจ animation timing), processTimers คงเดิม (อาจกระทบ timer accuracy) ไม่แนะนำให้ลดความถี่ processJobs และ processVeinJobs เพราะเป็นงานขุดที่มีผลโดยตรงต่อความรู้สึกของผู้เล่น

ผลที่คาด: ลดการรวมตัวของงาน periodic ใน tick เดียวกัน, ลดโอกาส frame-time spike จากงาน interval มากกว่า 1, ไม่ลดจำนวนครั้งที่เรียกงานในระยะยาวหากยังใช้ interval เดิม, ไม่สามารถประเมิน CPU ที่ลดลงได้จากข้อมูลปัจจุบัน

ความเสี่ยง: Welcome อาจมาช้าขึ้น, AFK detection อาจช้าขึ้น, Animation อาจมีจังหวะเปลี่ยน, Timer อาจคลาดเคลื่อนหากแก้ความถี่ ต้องแยกการเปลี่ยน offset ออกจากการเปลี่ยน interval เพื่อให้ระบุสาเหตุ regression ได้

วิธีตรวจใต้ Mock: เพิ่ม `interval-scheduler.test.js` ตรวจจำนวน callback ต่อ 200 ticks, tick ที่แต่ละ callback ทำงาน, ไม่มี callback หาย/ถี่เกินกำหนด, เทียบ peak callbacks per tick ก่อน/หลัง, ใช้ `npm run bench` เพิ่ม scenario `interval-collision-200`

### P0-03: แก้ JobQueue Throughput และป้องกัน Queue โตไม่จำกัด

ตอบคำถามข้อ 5 — ไฟล์ `behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js` (บรรทัดในคำตอบอ้างตามไฟล์ prompt):

| บรรทัดใน prompt | จุด | ปัญหา |
|---|---|---|
| 338–340 | `pushJob()` | ไม่มีการจำกัดจำนวน Job |
| 379–381 | Queue state | ไม่มี queue capacity |
| 414–417 | `cleanupPlayerState()` | ลบเฉพาะ Map ไม่ได้ลบ Job |
| 448–455 | Load factor | ลดจำนวน block ไม่ได้ลดจำนวน Job ที่เข้าคิว |
| 459–462 | maxJobs | จำกัดจำนวน Job ต่อ tick |
| 463–464 | while | ประมวลผลตามจำนวน Job และ budget |
| 490–493 | timeout | ตรวจ timeout เมื่อ Job ถูกหยิบมาประมวลผล |
| 503 | advanceScan | เรียก scan ก่อนทำลาย block |
| 507–512 | block loop | มี budget ตรวจทุก 4 ครั้ง |
| 525–527 | catch | หากเกิด exception จะหยุดรอบ processing |

วิเคราะห์เมื่อมี 50 คนขุดพร้อมกัน (สมมติทุกคนมี Job อย่างละ 1, `maxJobsPerTick` ค่าเริ่มต้น 4): Queue 50 Jobs, สูงสุด 4 Jobs ต่อ Tick, จำนวนรอบขั้นต่ำ ⌈50/4⌉ = 13 Ticks — เป็นเพียงรอบการเข้าถึง Job ไม่ใช่เวลาขุดเสร็จ แต่ถ้า 50 คนมีหลาย Job เวลารอจะเพิ่มขึ้น นอกจากนี้ treeCapitator มีงบ 2 ms และ veinMiner มีงบ 3 ms ถ้าแต่ละโมดูลมี queue แยกกัน งบ 2 ms และ 3 ms จะไม่ใช่งบรวมของระบบ แต่เป็นงบแยกตาม processor

วิธีแก้:

1. เพิ่ม Queue Capacity — กำหนดจำนวน Job สูงสุดต่อผู้เล่นและต่อโมดูล เช่น `MAX_JOBS_PER_PLAYER = 2`, `MAX_JOBS_PER_QUEUE = 100` ก่อน pushJob() ให้ตรวจจำนวน Job ของผู้เล่น, จำนวนทั้ง Queue, สถานะ pending, สถานะ Player เมื่อเกินให้ปฏิเสธ Job ใหม่อย่างชัดเจนและแจ้งผู้เล่น — ค่า 2 และ 100 เป็นค่าเริ่มต้นสำหรับทดสอบ ไม่ใช่ค่าอนุมานจาก benchmark
2. เพิ่ม Timeout Cleanup ที่ทำงานได้จริง — timeout ปัจจุบันตรวจเฉพาะเมื่อ Job ถูกประมวลผล หาก Queue โตมาก Job หมดอายุอาจค้างนาน ควรติดตามเวลารอและกวาด Job หมดอายุ โดยยังใช้ `cleanup(job)` คืน pending/bookkeeping
3. ป้องกัน Exception ทำให้ Job ค้าง — catch ปัจจุบันครอบทั้ง processor หาก `breakBlock()`/`advanceScan()` โยน exception จะออกจากรอบทั้งหมด ควรแยก exception ระดับ Job และกำหนด retry/cleanup ตามชนิดความผิดพลาด

ผลที่คาด: จำกัด Job สะสม, ป้องกันผู้เล่นคนเดียวสร้างภาระไม่จำกัด, ลดเวลารอ Job หมดอายุ, ลดโอกาส exception ของ Job เดียวหยุด Job อื่น — คำนวณเวลาขุดเสร็จสำหรับ 50 คนไม่ได้ เพราะไม่มีค่า `blocksPerTickBase`, `maxJobsPerTick` แต่ละโมดูล และรายละเอียด scan/breakBlock

ความเสี่ยง: ปฏิเสธ Job อาจเปลี่ยนพฤติกรรมขุด, capacity ต่ำเกินไปทำให้ขุดไม่ได้, cleanup ผิดจังหวะทำให้ pending ถูกปล่อยก่อนงานเสร็จ, retry อาจทำลาย block ซ้ำต้องออกแบบ idempotency

วิธีตรวจใต้ Mock: เพิ่ม `job-queue-load.test.js` และ `job-queue-cleanup.test.js` scenario Normal 10 คน×1, Target 50×1, Heavy 50×3, Stress 50×5 ตรวจ Queue size สูงสุด, wait ticks, completed, expired, rejected, pending หลังผู้เล่นออก, PlayerJobCount หลัง cleanup แยก treeCapitator/veinMiner เพราะ facade/bookkeeping คนละชุด

## P1 — ทำหลังจาก P0

### P1-01: ลด Array Allocation และปรับ API Cache

ตอบคำถามข้อ 1 และ 3 — ไฟล์ `scripts/shared/cache.js` (บรรทัดใน prompt): `_ensureTick()` 137–146 เคลียร์ cache ทุก tick, `getComponent()` 160–170 ใช้ WeakMap/Map, `getContainerItems()` 199–205 สร้าง Array ใหม่ทุกครั้ง, `getDynamicProperty()` 207–212 cache ต่อติ๊ก, `getPlayerDynamicProperty()` 222–228 สร้าง key string ทุกครั้ง, `getPlayers()` 239–243 cache รายชื่อผู้เล่น, `sendMessage()` 272–275 ตรวจ isValid ทุกครั้ง

วิธีแก้:

1. หลีกเลี่ยงการสร้าง Array โดยไม่จำเป็น — `getContainerItems()` สร้าง Array ใหม่ทุกครั้ง ถ้าเรียกหลายครั้งต่อ tick จะเกิด allocation ซ้ำ แนะนำ API วน Container โดยตรงหรือรับ callback หาก caller ไม่จำเป็นต้องเก็บ Array ไว้ อย่าใช้ Array ที่แชร์ร่วมกันหาก caller เก็บ/แก้ไขข้อมูลได้
2. Cache Dynamic Property ให้สอดคล้องกัน — ปัจจุบัน `getPlayerDynamicProperty()` สร้าง key `` `${player.id} ${key}` `` สามารถลด string ซ้ำด้วย Map ซ้อน `playerId -> Map<propertyKey, value>` โดยรักษาการ clear เมื่อเปลี่ยน tick และ update หลังเขียนสำเร็จ

```js
const _playerDynCache = new Map();

// playerId -> Map<propertyKey, value>
```

ผลที่คาด: ลด temporary Array, ลด string key ซ้ำ, ลด allocation เมื่ออ่าน Container/Dynamic Property มาก — ประเมินเป็นเปอร์เซ็นต์ไม่ได้เพราะไม่มี call sites/จำนวนครั้งเรียกจริง

ความเสี่ยง: Container อาจเปลี่ยนระหว่างอ่าน, cache Array อาจทำให้ได้ข้อมูลเก่า, Nested Map เพิ่มความซับซ้อน memory

วิธีตรวจใต้ Mock: เพิ่ม `cache-allocation.test.js` ทดสอบ `getContainerItems()` 200 ครั้ง, Dynamic Property เดิม 40 ครั้ง/tick, ต่าง key, หลายผู้เล่น, เขียนแล้วอ่าน tick เดียวกัน, เปลี่ยน tick ต้อง reset ใช้ scenario `cache-200x40` เป็น baseline (ผลเดิม: Avg 8.45 ms, Max 12.89 ms ภายใต้ Node mock เท่านั้น)

### P1-02: รวมการส่งข้อความและลดการเรียก API ซ้ำต่อผู้เล่น

ตอบคำถามข้อ 4 — ไฟล์ `scripts/shared/cache.js` คือ wrapper เท่านั้น (`playSound` 255–270, `sendMessage` 272–275, `setTitle` 277–280, `setActionBar` 282–292, `addEffect` 294–297, `runCommand` 309–312 ใน prompt) ไม่ได้แสดงว่า router/module ใดเรียกแบบ broadcast จึงยังระบุไฟล์:บรรทัดของการ broadcast/form/runCommand ต่อผู้เล่นไม่ได้อย่างถูกต้อง

วิธีแก้ที่เสนอ: แยก 2 ประเภท — (1) ข้อมูลเหมือนกันทุกคน (ประกาศข้อความเดียวกัน แจ้งสถานะกิจกรรม ผลการแข่งขัน) ให้รวมกลุ่มผู้รับและส่งแบบกลุ่มครั้งเดียวเมื่อ API/ขอบเขตผู้รับตรวจแล้ว (2) ข้อมูลเฉพาะบุคคล (ActionBar พิกัด, Title คะแนน, Effect เงื่อนไขต่างกัน) ยังส่งแยกต่อคน แต่รวมการคำนวณในแต่ละ tick, หลีกเลี่ยงคำนวณซ้ำ, กรองเฉพาะผู้ต้องได้รับ, จำกัดความถี่การอัปเดตที่ไม่ต้องเปลี่ยนทุก tick ห้ามเปลี่ยนข้อมูลส่วนบุคคลเป็น broadcast

ผลที่คาด: ถ้า 50 คนต้องได้ข้อความเดียวกัน วิธีวนรายบุคคลสูงสุด 50 การส่ง วิธีกลุ่มลดตามจำนวนกลุ่ม — ระบุตัวเลขแน่นอนไม่ได้เพราะไม่มี call sites และ API broadcast จริงในไฟล์ที่แนบ

ความเสี่ยง: ผู้เล่นอาจได้ข้อความที่ไม่ควรได้, ข้อมูลส่วนบุคคลรั่ว, รวมข้อความมากไปข้อมูลแสดงช้า, ลดความถี่ ActionBar/Title ทำให้ UI ไม่ตอบสนอง

วิธีตรวจใต้ Mock: เพิ่ม `player-messaging-load.test.js` ผู้เล่น 50 คนทดสอบ Broadcast 1 ข้อความ, ส่งเฉพาะ 50 คน, Title/ActionBar 50 คน ตรวจจำนวน API calls และว่าผู้เล่นได้ข้อมูลถูกต้อง ข้อมูลที่ยังขาด: ไฟล์ที่เรียก `cache.sendMessage()/setTitle()/setActionBar()/runCommand()` และไฟล์สร้าง Form จริง จึงยังไม่ควรแก้ implementation broadcast/form/command จากหลักฐานชุดนี้

### P1-03: ปรับปรุง Interval Registry ให้รองรับ Scheduler ที่ควบคุมได้

ไฟล์ `scripts/events/interval.js` (`_intervals` 24, `register()` 27–29, `tick()` 31–42, Main loop 44–46 ใน prompt): ทุก tick ต้องวน `_intervals` ทั้งหมดแม้ callback ส่วนใหญ่ยังไม่ถึงเวลา ในแพ็กนี้มี 10 callback ดังนั้น main loop ตรวจ 10 interval ทุก tick แม้มีเพียง 2 callback ต้องทำงานจริง

วิธีแก้: หลังปรับ offset ใน P0-02 ค่อยพิจารณา scheduler แบบ bucket/timing wheel: เก็บ callback ตาม tick ที่ต้องทำงาน, ประมวลผลเฉพาะ bucket ถึงเวลา, รักษาความถี่/offset และ `guard()` error isolation — อย่างไรก็ตามไม่ควรเปลี่ยน scheduler ทันที เพราะมีเพียง 10 ตัว

ผลที่คาด: ถ้า callback เพิ่มเป็น 100/500 การจัดกลุ่มอาจช่วย แต่สำหรับ 10 ตัวปัจจุบัน overhead อาจน้อยกว่าความซับซ้อนที่เพิ่มขึ้น

ความเสี่ยง: callback ผิด tick, callback หายเมื่อเปลี่ยน bucket, exception กระทบตัวอื่น, ลำดับทำงานเปลี่ยน

วิธีตรวจใต้ Mock: เพิ่ม `interval-wheel.test.js` เทียบ scheduler เดิม/ใหม่ที่ callback 10/50/100/500 ตรวจ callback count และ execution tick ให้ตรงกันทุกตัว

## 2. วิเคราะห์ JobQueue เชิงลึกเพิ่มเติม

แยกปัญหาเป็น 4 ส่วน: Queue ไม่มี Capacity (งานสะสมไม่จำกัด), จำกัด Jobs/Tick (throughput ถูกจำกัด), Budget ตรวจทุก 4 ครั้ง (งานบางส่วนอาจเกินงบก่อนตรวจ), Timeout ตรวจเมื่อเข้าถึง Job (Job รอใน Queue อาจ cleanup ช้า)

จุดที่ควรแก้เป็นพิเศษ: Budget Check ปัจจุบัน:

```js
if (++budgetChecked % 4 === 0 &&
    Date.now() - startTime > tickBudgetMs) break;
```

และใน block loop เช่นกัน หมายความว่าโค้ดไม่ได้ตรวจเวลาทุก iteration นี่เป็นการลด overhead ของ `Date.now()` แต่หาก `breakBlock()` ใช้เวลานานแต่ละครั้งอาจเกิน budget ก่อนรอบตรวจสอบ ข้อเสนอ: คงการตรวจทุก 4 ครั้งไว้เป็น baseline แล้วเพิ่มการวัด execution time ของ `breakBlock()` และ `advanceScan()` แยกกันก่อนปรับความถี่ตรวจ ไม่ควรสรุปว่า `tickBudgetMs = 2` หมายความว่า processor จะใช้เวลาไม่เกิน 2 ms เสมอ อีกจุดคือ `advanceScan(job, ctx)` ถูกเรียกก่อน block loop และในไฟล์นี้ไม่มีการตรวจ budget ระหว่างฟังก์ชันนั้นทำงาน ดังนั้นงบ scan 1 ms ต้องควบคุมภายใน implementation ของโมดูลด้วย

## 3. Architecture Bottlenecks ที่ควรตรวจเพิ่ม

ตอบคำถามข้อ 6 — หัวข้อนี้เป็นข้อสันนิษฐาน ไม่ใช่ข้อสรุปว่ามีปัญหาจริง จุดที่ควรตรวจ: Event Router (event เดียวกระตุ้นหลาย handler — หลักฐาน `events/`, `router/`), Player Lifecycle (Join/Leave สร้างลบ state หลายโมดูล), Dynamic Property (อ่านเขียนจำนวนมาก), Scoreboard (objective/score ต่อผู้เล่นอาจต้นทุนสูง), Entity Scanning (ค้นหา entity พื้นที่กว้าง), Particle Rendering (ผู้เล่นใกล้กัน — `module/protection/`), Database/Persistence (บันทึกพร้อมกัน contention), Forms (สร้าง/จัดการพร้อมกัน), Command Execution (`runCommand` จำนวนมาก) ลำดับตรวจที่แนะนำ: module/ → plugin/ → router/ → events/ → shared/ → Persistence ไม่มีโค้ดส่วนเหล่านี้ครบในไฟล์ที่แนบ จึงระบุบรรทัดแก้จริงสำหรับสมมติฐานเหล่านี้ไม่ได้

## 4. แผนดำเนินการตามลำดับความสำคัญ

| ลำดับ | งาน | ไฟล์หลัก | Priority |
|---|---|---|---|
| 1 | Registry Snapshot | `events/registry.js` | P0 |
| 2 | Tick Offset Scheduling | `events/interval.js` | P0 |
| 3 | Queue Capacity | `shared/jobQueue.js` | P0 |
| 4 | Timeout / Cleanup | `shared/jobQueue.js` | P0 |
| 5 | Job Exception Isolation | `shared/jobQueue.js` | P0 |
| 6 | Cache Allocation | `shared/cache.js` | P1 |
| 7 | Messaging Optimization | `shared/cache.js` + callers | P1 |
| 8 | Scheduler Optimization | `events/interval.js` | P1 |
| 9 | ตรวจสอบ Router และ Event Lifecycle | `router/`, `events/` | P1 |
| 10 | ตรวจสอบ Persistence และ Entity Scanning | `module/`, `plugin/` | P1 |

## 5. Benchmark ที่ควรเพิ่ม

ปัจจุบันมี `npm run bench` และผลทดสอบ 8 scenarios แต่ยังขาดสถานการณ์จำลองภาระงานจริงพร้อมกัน ชื่อไฟล์ต่อไปนี้เป็นชื่อที่เสนอให้สร้าง ไม่ใช่ไฟล์ที่ยืนยันว่ามีอยู่แล้ว:

| ไฟล์ทดสอบที่เสนอ | สถานการณ์ | Priority |
|---|---|---|
| `registry-snapshot.test.js` | 50 Players × 10 callers × 200 ticks | P0 |
| `interval-scheduler.test.js` | ตรวจ callback collision และ offset 200 ticks | P0 |
| `job-queue-load.test.js` | 50 Players × 1, 3, 5 Jobs | P0 |
| `job-queue-cleanup.test.js` | Leave, timeout, exception, pending cleanup | P0 |
| `player-messaging-load.test.js` | Broadcast และ Individual Messaging 50 คน | P1 |
| `cache-allocation.test.js` | Cache 200 × 40 และ allocation comparison | P1 |
| `interval-wheel.test.js` | เทียบ Scheduler 10–500 callbacks | P1 |

เกณฑ์วัดผลที่ควรเก็บเพิ่ม: Avg/Max execution time, P95/P99, Jobs pending, Jobs completed/tick, Jobs expired, Queue wait ticks, API calls/player/tick, Callbacks/tick, Heap usage ข้อควรแยก: ผล Node mock ใช้เปรียบเทียบ implementation เท่านั้น ส่วนการยืนยันประสิทธิภาพ 50 คนต้องทดสอบบน BDS จริง โดยเก็บ TPS, server-side execution time, memory และ latency ขณะผู้เล่นทำกิจกรรมพร้อมกัน

## 6. ข้อสรุปสุดท้าย

สิ่งที่ควรแก้ก่อนเป็นอันดับแรก (5 รายการ):

- Registry Snapshot เพื่อลดการวนและการสร้าง Array ซ้ำ
- Tick Offset เพื่อลดการชนกันของงาน periodic
- Queue Capacity เพื่อป้องกัน Job สะสมไม่จำกัด
- Timeout Cleanup เพื่อป้องกัน Job หมดอายุค้างใน Queue
- Exception Isolation เพื่อไม่ให้ Job เดียวหยุด processor ทั้งรอบ

สิ่งที่ยังไม่ควรรีบแก้:

- เปลี่ยน Interval เป็น Timing Wheel เพราะมี callback เพียง 10 ตัว
- ลดความถี่ของ processJobs/processVeinJobs
- เปลี่ยนระบบส่งข้อความเป็น Broadcast โดยไม่ตรวจผู้รับ
- เปลี่ยน cache ให้คืน Array ที่แชร์ร่วมกันทุก caller
- เพิ่ม Queue Capacity โดยไม่มีการทดสอบภาระงานจริง

ข้อจำกัดของการวิเคราะห์ครั้งนี้ — ข้อมูลไม่เพียงพอยืนยัน 3 เรื่อง: (1) 50 Players Performance ไม่มี BDS profiling จริง (2) Per-player API calls ไม่มี caller ที่เรียก Form/Broadcast/runCommand (3) Module Bottlenecks ไม่มีโค้ดภายใน `module/`, `plugin/` และ event router ทั้งหมด ดังนั้นจะไม่ระบุบรรทัดที่ไม่มีหลักฐาน และจะไม่รับรองว่าแพ็กพร้อมรองรับ 50 คนจากผล mock ปัจจุบัน

แหล่งอ้างอิงหลัก: `chatgpt-50p-prompt.md` ที่แนบมา

คำแนะนำ: ให้เริ่มจาก P0-01 ถึง P0-03 ก่อน แล้วทดสอบ Mock ใหม่ จากนั้นนำผลไปตรวจสอบกับ BDS จริงที่มีผู้เล่น 50 คน โดยเน้นกรณีทุกคนขุดแร่ ใช้ระบบพร้อมกัน และมี Job ค้างใน Queue มากที่สุดครับ

## ข้อเสนอ P0/P1

หมายเหตุบรรทัด: ตัวเลขบรรทัดที่ ChatGPT อ้างในคำตอบดิบเป็นบรรทัดในไฟล์ prompt (606 บรรทัด) ไม่ใช่บรรทัดในไฟล์ต้นฉบับ ตารางคัดกรองด้านล่างแปลงกลับเป็นบรรทัดจริงในไฟล์ต้นฉบับวันที่ 2026-12-13 แล้ว

P0:

1. P0-01 Registry Snapshot ต่อติ๊ก ลดการวนซ้ำและ `pcheck` ซ้ำ คง contract เดิมของ `getPlayers()`/`getEntries()` (คืน copy) และเพิ่ม snapshot getter สำหรับ caller เฉพาะติ๊ก
2. P0-02 เพิ่ม offset ให้ `Interval.register()` กระจายงาน periodic ไม่เปลี่ยนความถี่ โดยเฉพาะ tick 20/40 และตารางทดลองลดความถี่ handleIdlePoller 20→40, processWelcomeQueue 5→10
3. P0-03a JobQueue capacity (`MAX_JOBS_PER_PLAYER=2`, `MAX_JOBS_PER_QUEUE=100` เป็นค่าเริ่มทดสอบ) ปฏิเสธ job ใหม่เมื่อเกิน
4. P0-03b Timeout/cleanup sweep สำหรับ job หมดอายุที่ยังค้างในคิว
5. P0-03c Exception isolation ระดับ job ใน `processJobQueue` ไม่ให้ job เดียวหยุดทั้งรอบ

P1:

6. P1-01a เลิกสร้าง Array จาก `getContainerItems()` ทุกครั้ง เพิ่ม API วน container/รับ callback
7. P1-01b เปลี่ยน player dynamic property cache จาก string key เป็น nested Map
8. P1-02 รวมการส่ง broadcast สำหรับข้อความเดียวกันทุกคน ลด `runCommand`/ส่งรายคนซ้ำ
9. P1-03 เปลี่ยน interval loop เป็น bucket/timing wheel
10. ตรวจ architecture เพิ่ม: router/event lifecycle, persistence, entity scanning, scoreboard, forms (หัวข้อ 3 ในคำตอบ)
11. ไฟล์ test ที่ ChatGPT เสนอไว้ที่ root `test/` (`registry-snapshot.test.js` ฯลฯ)

## ตารางคัดกรอง

ตรวจ API เพิ่มเติม: ข้อที่รับทั้งสามข้อไม่ใช้ชื่อ API ใหม่ของ Minecraft เลย — ใช้ `system.currentTick` ที่มีอยู่แล้วใน `shared/cache.js:14` และโครงสร้างเดิมทั้งหมด จึงไม่มีความเสี่ยงชื่อ API ผิดใน `2.13.0-beta` (Task 6 จะยืนยันด้วย `npm run check` อีกครั้ง)

| # | ข้อเสนอ | ไฟล์:บรรทัดจริง (2026-12-13) | ตัดสิน | เหตุผล | test ที่พิสูจน์ | Sync Economy copy |
|---|---|---|---|---|---|---|
| 1 | P0-01 Registry snapshot ต่อติ๊กแบบ version-aware (`system.currentTick` + เวอร์ชัน registry เปลี่ยนเมื่อ add/remove/sweep) คง contract คืน copy ของ `getPlayers()`/`getEntries()` | `events/registry.js:28-48` (getEntries/getPlayers), `:50-56` (sweep), `:67-69` (รอบ 600 ติ๊ก) | **รับ** | โค้ดจริงตรงคำอธิบาย เปลี่ยนเฉพาะชั้นใน registry พฤติกรรมเดิมคงอยู่เพราะ add/remove ทำให้ snapshot เก่าใช้ไม่ได้ทันทีในติ๊กเดียวกัน ไม่ migrate caller ไปใช้ snapshot ตรงในรอบนี้ | `registry.test.js` เพิ่ม test: ผลลัพธ์ที่เก็บไว้ไม่เปลี่ยนหลัง remove/แก้ array ที่ได้มา, เรียกซ้ำในติ๊กเดียวกันได้เนื้อหาเดิม, add กลางติ๊กเห็นทันที + bench `registry-50x10` | ไม่ต้อง — `registry.js` ไม่มีสำเนา byte-identical ใน Economy |
| 2 | P0-01 ส่วน migrate caller ทุกตัวไปใช้ snapshot ตรง | caller หลายไฟล์ (เช่น `protection/core/protection.js`) | คัดออก (เลื่อน) | snapshot ค้างตามอายุติ๊ก ผู้เล่นที่ออกกลางติ๊กยังอยู่ใน snapshot ต้อง audit ทีละ caller ว่าใช้ต่อในติ๊กเดียวกันเท่านั้นจริง ซึ่งหลักฐานใน prompt ไม่ครอบคลุม | — | — |
| 3 | P0-02 เพิ่ม offset parameter ให้ `Interval.register(fn, ticks, offset)` และกำหนด phase ใน router โดยไม่เปลี่ยนความถี่ | `events/interval.js:7-9`, `router/System.RunInterval.js:14-23` | **รับ** | counter เริ่ม 0 ทุกตัวจริงตามโค้ด การเปลี่ยน offset ไม่เปลี่ยนจำนวนครั้งต่อช่วงยาว test แยกพฤติกรรมเดิม/ใหม่ได้ | `interval.test.js` เพิ่ม test offset: ครั้งแรกที่ยิงต่างกันแต่จำนวนครั้งใน 8 ติ๊กเท่ากันที่ interval 4 | ไม่ต้อง — `events/interval.js` ไม่อยู่ในกฎสำเนา byte-identical |
| 4 | P0-02 ลดความถี่ handleIdlePoller 20→40 และ processWelcomeQueue 5→10 | `router/System.RunInterval.js:15,20` | **คัดออก** | เปลี่ยนพฤติกรรมที่ผู้ใช้เห็น (AFK detection ช้าลง, ข้อความต้อนรับช้าลง) ChatGPT ระบุเองว่าต้องตรวจเงื่อนไขก่อน และไม่มีหลักฐานจากโค้ดโมดูลใน prompt | — | — |
| 5 | P0-03a เพิ่ม queue capacity 2 ต่อผู้เล่น / 100 ต่อคิวที่ `pushJob` | `shared/jobQueue.js:62` (facade pushJob) | **คัดออก** | มีอยู่แล้วที่ชั้น caller: `veinMiner/core/events.js:18-21` และ `treeCapitator/core/events.js:20-23` เช็ค `maxGlobalJobs` (16 ทั้งคู่) และ `maxJobsPerPlayer` (1 ทั้งคู่) ก่อน push จาก `veinMiner/config.js:4-5` และ `treeCapitator/config.js:4-5` ตัวเลข 2/100 ของ ChatGPT ไม่ได้มาจาก benchmark และต่ำกว่าค่าจริงของระบบ (global 16 ต่อโมดูล) | test โมดูลเดิมของทั้งสองแพ็กย่อย | ไม่แตะ `shared/jobQueue.js` ในข้อนี้ |
| 6 | P0-03b sweep job หมดอายุทั้งคิวทุกติ๊ก | `shared/jobQueue.js:168` (timeout เช็คเมื่อ visit) | **คัดออก** | คิวถูก cap ที่ caller 16 ต่อโมดูลและ timeout 200/400 ติ๊ก (`treeCapitator/config.js:6`, `veinMiner/config.js:6`) การกวาดทั้งคิวทุกติ๊กเพิ่มงาน O(queue) ทุกติ๊กโดยไม่มีหลักฐานว่าคิวค้างจริงในระดับนี้ | — | — |
| 7 | P0-03c exception isolation ระดับ job: job ที่โยน exception ให้ cleanup + pop ออกแล้วทำ job ถัดไปในรอบเดียวกัน try/catch ครอบรอบคงไว้ | `shared/jobQueue.js:141-205` (loop หลัก), catch ครอบรอบ `:203-205` | **รับ** | ของจริง: exception จาก `breakBlock`/`advanceScan` ของ job เดียวออกจาก loop ทั้งรอบและ cursor ไม่ขยับ job เสียตัวเดิมจะถูกหยิบใหม่ทุกติ๊กจนหมดอายุ (200/400 ติ๊ก) ขวาง job อื่นทั้งโมดูล การแยก catch ราย job ไม่เปลี่ยนพฤติกรรมกรณีปกติ | `jobQueue.test.js` เพิ่ม test: `breakBlock` โยนเฉพาะ job แรก ต้อง cleanup+pop job แรกและ job ที่สองยังถูกประมวลผลจบในรอบเดียวกัน | ไม่ต้อง — `Economy-Addon/scripts/shared/jobQueue.js` (1,471 ไบต์) เป็นไฟล์คนละเนื้อหากับแพ็กหลัก (6,893 ไบต์) โดยตั้งใจ ไม่ใช่สำเนา byte-identical |
| 8 | P1-01a API วน container แทนสร้าง Array ใน `getContainerItems()` | `shared/cache.js:76-82` | **คัดออก** | prompt ไม่มี call site ที่เรียกซ้ำในติ๊กเดียวกันเลย เพิ่ม API surface โดยไม่รู้ caller ขัด YAGNI รอหลักฐาน call site จริง | — | ถ้าทำต้อง sync (ไม่ทำ) |
| 9 | P1-01b nested Map สำหรับ player dynamic property cache | `shared/cache.js:99-106` | **คัดออก** | ผลต่างเป็น string concat ราคาถูกต่อครั้ง เสี่ยงทำ cache invalidation พัง และถ้าแตะไฟล์นี้ต้อง sync Economy ทุกไบต์โดยไม่มีหลักฐานว่าคุ้ม | `cache.test.js` เดิม (ไม่แก้) | ใช่ถ้าทำ (ไม่ทำ) |
| 10 | P1-02 broadcast รวมการส่งข้อความ/`runCommand` | wrapper ใน `shared/cache.js` เท่านั้น | **คัดออก** | ChatGPT ระบุเองว่าไม่มี call site ของ broadcast/form/command ในหลักฐานชุดนี้ จึงยังไม่ควรแก้ implementation | — | — |
| 11 | P1-03 timing wheel แทนการวน `_intervals` ทุกติ๊ก | `events/interval.js:11-21` | **คัดออก** | ChatGPT ระบุเองว่ามี callback เพียง 10 ตัว overhead ต่ำกว่าความซับซ้อนที่จะเพิ่ม ข้อ 3 (offset) ให้ประโยชน์หลักโดยไม่เปลี่ยนโครง loop | — | — |
| 12 | ตรวจ architecture เพิ่ม (router lifecycle, persistence, entity scan, scoreboard, forms) | ไม่มีไฟล์เหล่านี้ใน prompt | **คัดออก (นอกขอบเขตชุดนี้)** | เป็นงานสืบสวนต้องส่งโค้ด `module/`, `router/`, persistence ชุดใหม่ก่อนจึงระบุบรรทัดได้ ไม่ใช่การแก้จากหลักฐานปัจจุบัน | — | — |
| 13 | ไฟล์ test ที่ ChatGPT เสนอไว้ที่ root `test/*.test.js` | — | **คัดออก (ย้ายที่)** | โครงโปรเจกต์บังคับ test อยู่ใต้ `test/units/` แบบ mirror (`npm run mirror` ตรวจ) แทนด้วย test เพิ่มในไฟล์ mirror เดิมของแต่ละโมดูลและ bench scenario | ตามแถว 1, 3, 7 | — |

## ผลตรวจหลังแก้

ผล interim ระหว่างแก้ทีละแถว (Task 6 จะเติมผลชุดตรวจเต็ม):

- แถว 1 Registry snapshot: `node test/unit.js registry` ผ่าน 9/9 (เพิ่ม 3 test ปักพฤติกรรม copy/เก็บผลข้าม remove/เห็น add กลางติ๊ก) bench `registry-50x10` ลดจาก avg 2.00 ms / max 8.03 ms เป็น avg 0.10–0.12 ms / max 0.13–0.15 ms (เวลา Node ใต้ mock)
- แถว 3 Interval offset: `node test/unit.js interval` ผ่าน 3/3 (test เดิมแดงก่อนแก้ที่ [4,8] เปลี่ยนเป็น [3,7] และ [1,5] ตาม offset) test โมดูลที่กระทบผ่าน: flashlight 19/19, welcome 10/10, AFKCinematic 34/34, perf.bench 9/9
- แถว 7 JobQueue exception isolation: `node test/unit.js jobQueue` ผ่าน 10/10 (เพิ่ม test job ที่ `breakBlock` โยน ต้อง cleanup+pop และ job ถัดไปประมวลผลจบในรอบเดียวกัน) veinMiner 16/16, treeCapitator 17/17
- bench `players-50` หลังแก้หลายรอบอยู่ราว avg 0.55–0.62 ms เทียบ baseline 0.46 ms (ก่อนแก้เคยวัดได้ถึง 1.06 ms ในรอบเดียวกันของเครื่อง — noise ของ mock สูง ไม่สรุปเป็น TPS)
- หมายเหตุ commit: โค้ดต้นทางของแถว 1 และ 3 commit แยกเฉพาะไฟล์แล้ว ส่วนแถว 7 อยู่ใน working tree ยังไม่ commit เพราะไฟล์ `shared/jobQueue/tick-loop.js` เป็นงาน restructure ที่ยัง untracked ของผู้ใช้ (ดูคำอธิบายในรายงานสรุป) และไฟล์ test ใต้ `test/units/` ทั้งชุดเป็น untracked ในสถานะ repo ปัจจุบัน

ผลชุดตรวจสุดท้าย (รันสด 2026-12-13 ขั้น Task 6):

- `npm run check` — ผ่าน: `OK: no unknown name in the checked packs.` (รวม eslint ที่ `package.json` เรียกก่อน apicheck) ตรวจ 281 ไฟล์กลุ่ม `@minecraft/server 2.13.0-beta` ไม่มีชื่อ API ไม่รู้จัก
- `npm run mirror` — ผ่าน: `Mirror ok: every test imports a real behavior_packs/ file.`
- `npm run leakcheck` — ผ่าน: `OK: no leak.` (join/leave วนซ้ำ listener/timer/registry ไม่โต)
- `node test/unit.js --record` — ผ่านทั้งชุด: PASS 256/256 ไฟล์ ดู `temp/test-record.md`
- `npm run bench` รอบสุดท้าย — `OK: all scenarios measured.` แถวสำคัญ: `players-50` avg 0.41 ms / max 0.47 ms (baseline ก่อนแก้ 0.46/0.80 ms, เวลา Node ใต้ mock มี noise ระหว่างรอบ), `registry-50x10` avg 0.10 ms / max 0.12 ms เทียบก่อนแก้แถว 1 avg 2.00 ms / max 8.03 ms, `cache-200x40` avg 9.91 ms

ข้อจำกัดที่ต้องแจ้ง: ยังไม่ได้ทดสอบในเกมจริงด้วย 50 คน ตัวเลข mock ไม่ใช่ TPS การพิสูจน์สุดท้ายต้องใช้ IngameQA BP บน BDS ตาม `behavior_packs/IngameQA BP/README.md` (ต้องมีคนจริงในเซิร์ฟเวอร์)
