# Minecraft Bedrock — Links

รวมลิงก์สำหรับพัฒนา addon / resource pack ของ Minecraft Bedrock Edition
รวมลิงก์ทางการและลิงก์ที่มีประโยชน์สำหรับการพัฒนา
ใช้คู่กับ [`AGENTS.md`](AGENTS.md) (ดัชนีและกฎเหล็ก), [`MEMORY.md`](MEMORY.md) (ข้อเท็จจริงของโปรเจกต์) และ [`README.md`](README.md) (ระบบในเซิร์ฟเวอร์)

**วิธีใช้:** เปิดสารบัญด้านล่าง หรือดูตาราง "หาอะไร → ไปไหน" ก่อน
ถ้าไม่เจอในตาราง แปลว่ายังไม่มีในไฟล์นี้ ให้เพิ่มในหมวดที่ตรงที่สุด

---

## สารบัญ

| # | หมวด | มีอะไร |
|---|------|--------|
| [1](#s1) | เอกสารหลัก | เอกสารทางการ, Script API Reference, BDS, bedrock.dev |
| [2](#s2) | Script API | หน้า API แต่ละคลาส, โมดูลอื่น, ไลบรารีเสริม |
| [3](#s3) | Bedrock Wiki | JSON ของ item/block/entity, JSON UI, particle, sound, fog |
| [4](#s4) | เครื่องมือ | editor, manifest, โมเดล, particle, UI, แปลง world |
| [5](#s5) | ดาวน์โหลด addon | ตลาด addon, texture pack, marketplace |
| [6](#s6) | ข้อมูลอ้างอิง | วิกิ, tutorial, เวอร์ชัน, effect list, UUID, unicode |
| [7](#s7) | เปิดเซิร์ฟเวอร์ | hosting, tunnel, panel |
| [8](#s8) | โปรเจกต์ของเรา | GitHub, เว็บดูลิสต์ API |
| [9](#s9) | เครื่องมือในโปรเจกต์ | `test/*.js` — ตรวจ API, อ่าน docs, อ่านโครงสร้าง |
| [10](#s10) | Skill ของ agent | skill ที่ติดตั้งไว้, ตัวช่วยเขียน skill |

## หาอะไร → ไปไหน

| อยากได้ | ไปที่ |
|---------|-------|
| เขียนสคริปต์ JS, event, world, system, player | [2](#s2) Script API |
| รู้ว่าคลาสไหนมีอะไร (Player, Block, ItemStack) | [2](#s2) รายการคลาส |
| ฟอร์ม/เมนูให้ผู้เล่นกดในเกม | [2](#s2) → [Server UI](#mod-ui) |
| เรียก HTTP, webhook, WebSocket | [2](#s2) → [Server Net](#mod-net) (BDS เท่านั้น) |
| op / kick / ย้ายผู้เล่น, secrets, allowlist | [2](#s2) → [Server Admin](#mod-admin) |
| เขียน test, สร้างผู้เล่นจำลอง | [2](#s2) → [GameTest](#mod-test) |
| วาดกล่อง/เส้นในโลกเพื่อ debug, วัดเวลา | [2](#s2) → [Debug Utilities](#mod-debug) |
| แสง สีน้ำ หมอก ตาม biome | [2](#s2) → [Server Graphics](#mod-gfx) |
| error ที่ API โยนมา (InvalidArgumentError ฯลฯ) | [2](#s2) → [common](#mod-common) |
| คำนวณเวกเตอร์, clamp, AABB | [2](#s2) → [math](#lib-math) |
| รอ event ถัดไปแบบ promise | [2](#s2) → [gameplay-utilities](#lib-gpu) |
| ชื่อ id ของ block/item/entity (กันพิมพ์ผิด) | [2](#s2) → [vanilla-data](#lib-vanilla) |
| JSON ของ item, block, entity, animation | [3](#s3) Bedrock Wiki |
| เรียนทำ / แก้ addon จาก tutorial | [6](#s6) Iced Fox Tutorials (ไม่ใช่เอกสารทางการ) |
| ทำ UI ด้วย JSON UI | [3](#s3) wiki + [4](#s4) ตัวช่วยสร้าง |
| ทำโมเดล 3D, texture, glyph | [4](#s4) → Blockbench / Glyph Tools |
| ทำ particle | [4](#s4) Snowstorm + [3](#s3) vanilla particles |
| สร้าง manifest, validate pack | [4](#s4) Manifest Generator / mctools |
| แปลง world Java ↔ Bedrock | [4](#s4) Chunker |
| หา addon / map มาลอง | [5](#s5) |
| ดูเวอร์ชันเกม, ประวัติเวอร์ชัน, ความต่างแต่ละเครื่อง | [6](#s6) minecraft.wiki |
| สร้าง UUID, แปลง unicode | [6](#s6) |
| เปิดเซิร์ฟให้เพื่อนเล่น | [7](#s7) |
| โค้ดโปรเจกต์นี้ (GitHub) | [8](#s8) |
| ดูว่า API ที่เขียนมีจริงไหม / enum ถูกไหม | [9](#s9) → `node test/apicheck.js --path=...` |
| ดู signature ของ API ในเครื่อง ไม่ต้องต่อเน็ต | [9](#s9) → `node test/api.js` |
| อ่าน changelog เวอร์ชันใหม่ | [9](#s9) → `node test/changelog.js` |
| ดูว่าไฟล์ไหน import ไฟล์ไหน | [9](#s9) → `node test/flowchart.js` |
| อยากได้ skill สำหรับงานหนึ่ง ๆ | [10](#s10) |

## ยังไม่มีในไฟล์นี้ (เพิ่มเมื่อเจอ)

หมวดที่ยังว่าง ถ้าเจอลิงก์ดี ๆ ให้เพิ่มในหมวดที่ตรง:

- **Script API:** ตัวอย่างโปรเจกต์ที่เปิดให้ดูโค้ด, วิธีทำ custom command แบบเต็ม, วิธีใช้ molang ใน script
- **เครื่องมือ:** ตัวแก้ lang file / localization, ตัวทำ animation controller, ตัวอัปโหลด Marketplace, Docker image ของ BDS, เครื่องมือ backup world
- **เซิร์ฟเวอร์:** ซอฟต์แวร์เซิร์ฟเวอร์นอก (LeviLamina, Nukkit), วิธีตั้ง BDS บน Linux
- **อื่น ๆ:** CI/CD สำหรับ addon, วิธี publish ไป Marketplace
- **เครื่องมือในโปรเจกต์:** ยังไม่มี test ของระบบที่ต้องรันในเกม
  (เช่น ร้านค้า, claim, AFK) เขียนได้โดยเพิ่ม `test/units/**/*.test.js`
  (โครงลอก `behavior_packs/` ลึก 10 ชั้น มี `.test.js` 1 ไฟล์ต่อ 1 สคริปต์
  เช่น `test/units/Javascript For Bedrock BP/scripts/shared/cache.test.js`)
  และใช้ stub ใน `test/units/mock/`

---

<a id="s1"></a>
## 1. เอกสารหลัก (Official Docs)

- [Minecraft Creator Documentation](https://learn.microsoft.com/en-us/minecraft/creator/?view=minecraft-bedrock-stable) — ศูนย์รวมเอกสาร addon, entity, item, block
- [Script API Reference (Microsoft Learn)](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/?view=minecraft-bedrock-stable) — API `@minecraft/server`
- [Minecraft Creator (minecraft.net)](https://www.minecraft.net/en-us/creator) — หน้าผู้สร้างคอนเทนต์
- [Download Bedrock Dedicated Server](https://www.minecraft.net/en-us/download/server/bedrock) — โหลด BDS สำหรับทดสอบ
- [bedrock.dev](https://bedrock.dev/) — เอกสาร JSON ของ Bedrock (เวอร์ชันต่าง ๆ)
- [Mojang/bedrock-samples](https://github.com/Mojang/bedrock-samples) — ไฟล์ตัวอย่างและ asset อย่างเป็นทางการ

<a id="s2"></a>
## 2. Script API

### คลาสหลัก (@minecraft/server)

- [Script API Docs (JaylyDev)](https://jaylydev.github.io/scriptapi-docs/latest/index.html) — doc ที่อ่านง่ายกว่าเว็บ Mojang
- [@minecraft/server](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server.html) — module หลัก: entity, block, dimension, event
  - ตัวแปรหลัก: [world](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server.world-1.html), [system](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server.system-1.html), [TicksPerSecond](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server.TicksPerSecond-1.html) (มี `TicksPerDay` ด้วย)
  - registry: [DimensionTypes](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.DimensionTypes-1.html), [EntityTypes](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.EntityTypes-1.html), [BlockTypes](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.BlockTypes-1.html), [ItemTypes](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.ItemTypes-1.html), [CustomCommandRegistry](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.CustomCommandRegistry-1.html)
  - ระบบในเกม: [GameRules](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.GameRules-1.html), [Scoreboard](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.Scoreboard-1.html), [StructureManager](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.StructureManager-1.html), [TickingAreaManager](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.TickingAreaManager-1.html)
  - type ที่ใช้บ่อย: [Vector3](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_server.Vector3-1.html), [TeleportOptions](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_server.TeleportOptions-1.html), [EntityQueryOptions](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_server.EntityQueryOptions-1.html)
- [Player](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.Player-1.html)
- [World](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.World-1.html)
- [System](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.System-1.html)
- [Entity](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.Entity-1.html)
- [Block](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.Block.html)
- [ItemStack](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.ItemStack-1.html)
- [ScreenDisplay](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.ScreenDisplay-1.html)
- [Camera](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.Camera-1.html)
- [WorldAfterEvents](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.WorldAfterEvents-1.html)
- [WorldBeforeEvents](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server.WorldBeforeEvents-1.html)
- [Hierarchy Summary](https://jaylydev.github.io/scriptapi-docs/latest/hierarchy.html)
- [JaylyDev/ScriptAPI (GitHub)](https://github.com/JaylyDev/ScriptAPI) — ตัวอย่างโค้ดและ utility
- [Intro to Scripting — Bedrock Wiki](https://wiki.bedrock.dev/scripting/scripting-intro)
- [Effect command](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/effect?view=minecraft-bedrock-stable)

<a id="mod"></a>
### Module อื่น

<a id="mod-common"></a>
- [@minecraft/common](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_common.html) — type และ error ที่ module อื่นใช้ร่วมกัน (เป็น dependency ของ server/admin/net/ui)
  - error ที่พบบ่อย: [InvalidArgumentError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_common.InvalidArgumentError.html), [ArgumentOutOfBoundsError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_common.ArgumentOutOfBoundsError.html), [EngineError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_common.EngineError.html), [UnsupportedFunctionalityError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_common.UnsupportedFunctionalityError.html)
  - [NumberRange](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_common.NumberRange.html), [InvalidArgumentErrorType](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_common.InvalidArgumentErrorType.html)

<a id="mod-admin"></a>
- [Server Admin](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server-admin.html) — ใช้ได้กับ Bedrock Dedicated Server (BDS) เท่านั้น ใช้ไม่ได้บน client หรือ Realms
  - ข้อมูลจากไฟล์ config: [ServerVariables](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-admin.ServerVariables.html), [ServerSecrets](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-admin.ServerSecrets.html), [secrets](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server-admin.secrets.html)
  - จัดการผู้เล่น: [AllowList](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-admin.AllowList.html), [opPlayer](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-admin.opPlayer.html), [deopPlayer](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-admin.deopPlayer.html), [kickPlayer](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-admin.kickPlayer.html), [transferPlayer](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-admin.transferPlayer.html)
  - อื่น ๆ: [DedicatedServerUtils](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-admin.DedicatedServerUtils.html), [AdminBeforeEvents](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-admin.AdminBeforeEvents.html)

<a id="mod-debug"></a>
- [Debug Utilities](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_debug-utilities.html) — วาดรูปและข้อความในโลกเพื่อ debug (ใช้ได้ใน world ทดสอบ)
  - วาดรูป: [debugDrawer](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_debug-utilities.debugDrawer.html), [DebugDrawer](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_debug-utilities.DebugDrawer.html), [DebugShape](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_debug-utilities.DebugShape.html)
  - วัดประสิทธิภาพ: [diagnosticsManager](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_debug-utilities.diagnosticsManager.html), [DiagnosticsManager](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_debug-utilities.DiagnosticsManager.html), [collectRuntimeStats](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_debug-utilities.collectRuntimeStats.html), [collectPluginStats](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_debug-utilities.collectPluginStats.html), [disableWatchdogTimingWarnings](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_debug-utilities.disableWatchdogTimingWarnings.html)

<a id="mod-gfx"></a>
- [Server Graphics](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server-graphics.html) — ปรับแสง สี น้ำ และบรรยากาศตาม biome หรือตามผู้เล่น
  - class: [BiomeAtmospherics](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-graphics.BiomeAtmospherics-1.html), [BiomeLighting](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-graphics.BiomeLighting-1.html), [BiomeWater](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-graphics.BiomeWater-1.html), [BiomeColorGrading](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-graphics.BiomeColorGrading-1.html)
  - function: [getBiomeAtmospherics](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-graphics.getBiomeAtmospherics-1.html), [getPlayerLighting](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-graphics.getPlayerLighting-1.html), [getPlayerAtmospherics](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-graphics.getPlayerAtmospherics-1.html)

<a id="mod-test"></a>
- [GameTest](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server-gametest.html) — เขียน test ให้ addon และสร้างผู้เล่นจำลอง (ใช้ใน world ทดสอบเท่านั้น)
  - ผู้เล่นจำลอง: [SimulatedPlayer](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-gametest.SimulatedPlayer.html), [spawnSimulatedPlayer](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-gametest.spawnSimulatedPlayer.html), [MoveToOptions](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_server-gametest.MoveToOptions.html), [LookDuration](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_server-gametest.LookDuration.html)
  - ลงทะเบียนและรอผล test: [RegistrationBuilder](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-gametest.RegistrationBuilder.html), [registerAsync](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_server-gametest.registerAsync.html), [GameTestSequence](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-gametest.GameTestSequence.html), [Test](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-gametest.Test.html), [GameTestError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-gametest.GameTestError.html)

<a id="mod-net"></a>
- [Server Net](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server-net.html) — เรียก HTTP และ WebSocket ใช้ได้กับ BDS เท่านั้น และต้องลง `@minecraft/server-admin` ด้วย
  - HTTP: [HttpClient](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.HttpClient.html), [HttpRequest](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.HttpRequest.html), [HttpResponse](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.HttpResponse.html), [http](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server-net.http.html), [HttpRequestMethod](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_server-net.HttpRequestMethod.html)
  - WebSocket: [WebSocketClient](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.WebSocketClient.html), [websocket](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_server-net.websocket.html)
  - ข้อผิดพลาดที่พบบ่อย: [UriNotAllowedError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.UriNotAllowedError.html), [TLSOnlyError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.TLSOnlyError.html), [HttpRequestLimitExceededError](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-net.HttpRequestLimitExceededError.html)

<a id="mod-ui"></a>
- [Server UI](https://jaylydev.github.io/scriptapi-docs/latest/modules/_minecraft_server-ui-1.html) — เมนูและฟอร์มในเกม
  - ฟอร์มหลัก: [ActionFormData](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.ActionFormData-1.html) (ปุ่มหลายปุ่ม), [MessageFormData](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.MessageFormData-1.html) (ใช่/ไม่ใช่), [ModalFormData](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.ModalFormData-1.html) (ช่องกรอก, slider, dropdown, toggle)
  - ผลที่ได้กลับมา: [ActionFormResponse](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.ActionFormResponse-1.html), [ModalFormResponse](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.ModalFormResponse-1.html), [FormResponse](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.FormResponse-1.html), [FormCancelationReason](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_server-ui.FormCancelationReason-1.html)
  - แบบใหม่: [MessageBox](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.MessageBox-1.html), [CustomForm](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.CustomForm-1.html), [UIManager](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_server-ui.UIManager-1.html)

<a id="lib"></a>
### ไลบรารีเสริม (ไม่ใช้ module ในตัวเกม)

<a id="lib-gpu"></a>
- [@minecraft/gameplay-utilities](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_gameplay-utilities.nextEvent.html) — `nextEvent()` หุ้ม event เป็น promise รอ event ถัดไปได้ (เติม filter ได้ เช่น รอ creeper ตาย)
  - [EventPromise](https://jaylydev.github.io/scriptapi-docs/latest/interfaces/_minecraft_gameplay-utilities.EventPromise.html) — promise ที่มี `cancel()`
  - [npm package](https://www.npmjs.com/package/@minecraft/gameplay-utilities) / [ไฟล์ standalone (CDN)](https://jaylydev.github.io/scriptapi-docs/meta/cdn-links.html)
  - วิธี bundle: [esbuild](https://jaylydev.github.io/posts/bundle-minecraft-scripts-esbuild/) / [Webpack](https://jaylydev.github.io/posts/scripts-bundle-minecraft/)
  - ต้องติดตั้ง lib เพิ่ม (`npm i @minecraft/gameplay-utilities`) ไม่ใช่ module ของ Mojang

<a id="lib-math"></a>
- [@minecraft/math](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.Vector3Utils.html) — คณิตศาสตร์และเวกเตอร์
  - แบบไม่แก้ค่าเดิม: [Vector3Utils](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.Vector3Utils.html), [Vector2Utils](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.Vector2Utils.html), [VectorXZUtils](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.VectorXZUtils.html)
  - แบบ builder (แก้ค่าในตัว): [Vector3Builder](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.Vector3Builder.html)
  - อื่น ๆ: [AABBUtils](https://jaylydev.github.io/scriptapi-docs/latest/classes/_minecraft_math.AABBUtils.html), [clampNumber](https://jaylydev.github.io/scriptapi-docs/latest/functions/_minecraft_math.clampNumber.html), [Colors](https://jaylydev.github.io/scriptapi-docs/latest/variables/_minecraft_math.Colors.html), [npm package](https://www.npmjs.com/package/@minecraft/math)

<a id="lib-vanilla"></a>
- [@minecraft/vanilla-data](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftBlockTypes.html) — ชื่อ id ของของในเกม พิมพ์ผิดจะเห็นตอน compile
  - [MinecraftBlockTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftBlockTypes.html), [MinecraftItemTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftItemTypes.html), [MinecraftEntityTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftEntityTypes.html)
  - [MinecraftDimensionTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftDimensionTypes.html), [MinecraftEffectTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftEffectTypes.html), [MinecraftEnchantmentTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftEnchantmentTypes.html), [MinecraftBiomeTypes](https://jaylydev.github.io/scriptapi-docs/latest/enums/_minecraft_vanilla-data.MinecraftBiomeTypes.html)
  - [npm package](https://www.npmjs.com/package/@minecraft/vanilla-data) / [ไฟล์ standalone (CDN)](https://jaylydev.github.io/scriptapi-docs/meta/cdn-links.html)

<a id="s3"></a>
## 3. Bedrock Wiki (JSON / gameplay)

- [Bedrock Wiki หน้าแรก](https://wiki.bedrock.dev/)
- [Items intro](https://wiki.bedrock.dev/items/items-intro) / [Item components](https://wiki.bedrock.dev/items/item-components)
- [Blocks intro](https://wiki.bedrock.dev/blocks/blocks-intro) / [Block events](https://wiki.bedrock.dev/blocks/block-events)
- [Entity events](https://wiki.bedrock.dev/entities/entity-events)
- [JSON UI intro](https://wiki.bedrock.dev/json-ui/json-ui-intro) / [JSON UI documentation](https://wiki.bedrock.dev/json-ui/json-ui-documentation) / [Buttons and toggles](https://wiki.bedrock.dev/json-ui/buttons-and-toggles)
- [Vanilla particles](https://wiki.bedrock.dev/particles/vanilla-particles)
- [Sound definitions](https://wiki.bedrock.dev/documentation/sound-definitions)
- [Fog IDs](https://wiki.bedrock.dev/documentation/fog-ids)
- [Bedrock-OSS/bedrock-wiki (GitHub)](https://github.com/Bedrock-OSS/bedrock-wiki) — ซอร์สของ wiki

<a id="s4"></a>
## 4. เครื่องมือเขียนและสร้าง (Tools / Editors)

- [bridge. (editor)](https://bridge-core.app/) — IDE สำหรับ addon
- [MCBE Scripts Editor](https://ajr-uribe-editor.vercel.app/) / [Script API Editor (Minato)](https://minato-mba.github.io/web-apps/web-editor.html)
- [Minecraft Creator Tools](https://mctools.dev/) — แก้ project, validate, สร้าง manifest
- [Manifest Generator (ZeonPlay)](https://zeonplay.github.io/Manifest-Generator-MB/)
- [JSON-UI Maker](https://sebthesigma.github.io/JSON-UI-Maker/)
- [Chest UI Editor](https://minato-mba.github.io/web-apps/chest-ui-editor/)
- [Nine-Slice Viewer](https://minato.beyondbedrock.org/web-apps/9slice/)
- [Qwo-UI](https://nperma.github.io/Qwo-UI/)
- [Skyls — code snippets + video](https://skyls.de/samples)
- [Crafting Recipe Generator](https://crafting.thedestruc7i0n.ca/)
- [Blockbench](https://web.blockbench.net/) — โมเดล 3D และ texture
- [Block Models](https://blockmodels.com/)
- [Snowstorm](https://snowstorm.app/) — ทำ particle
- [Glyph Tools](https://nhanaz.github.io/glyph/) — แก้ glyph (ตัวอักษร)
- [Chunker](https://www.chunker.app/) — แปลง world Java ↔ Bedrock
- [JSON Obfuscator (PixelPoly)](https://tools.pixelpoly.co/obfuscator)
- [MC Modding Suite (GassieBeans)](https://hellowgoghey.github.io/GassieBeansMinecraftModMakersV1/)
- [Bugrock JSON-UI Schemas](https://github.com/KalmeMarq/Bugrock-JSON-UI-Schemas) — autocomplete JSON UI
- [JSON UI Autocomplete (VS Code)](https://marketplace.visualstudio.com/items?itemName=Sugger.json-ui-autocomplete)
- [Ore UI (Mojang)](https://github.com/Mojang/ore-ui) — UI library ของ Mojang
- [QUICK ITEM DATABASE](https://github.com/Carchi777/QUICK-ITEM-DATABASE) — ฐานข้อมูล item สำหรับ script
- [Bedrock Resources](https://bedrock-resources.vercel.app/) — รวมไฟล์ resource

<a id="s5"></a>
## 5. ดาวน์โหลด addon / แพ็ก

- [MCPEDL](https://mcpedl.com/)
- [CurseForge — Bedrock](https://www.curseforge.com/minecraft-bedrock) / [Addons](https://www.curseforge.com/minecraft/search?class=mc-addons&page=1&pageSize=20&sortBy=relevancy)
- [Vatonage](https://vatonage.com/)
- [9Minecraft — MCPE mods/addons](https://www.9minecraft.net/category/minecraft-pe/mods-addons/)
- [CHUNK — Marketplace Explorer](https://chunk.gg/) / [Emotes](https://chunk.gg/emotes)
- [Marketplace Partners](https://www.bedrockexplorer.com/partners)
- [Faithful Pack](https://faithfulpack.net/) — texture pack
- [shadowGamer Add-ons](https://shadowgamer12k.github.io/index.html)
- [Kh4dr7 Textures](https://sites.google.com/view/kh4dr7-textures/home?authuser=0)

<a id="s6"></a>
## 6. ข้อมูลอ้างอิง / รายการ

- [Minecraft Wiki](https://minecraft.wiki/) — วิกิหลักของเกม (ข้อมูลเกม, เวอร์ชัน, ประวัติ)
- [Bedrock Edition](https://minecraft.wiki/w/Bedrock_Edition) — หน้า Bedrock Edition, เวอร์ชันล่าสุด, ตารางความต่างแต่ละเครื่อง
- [Bedrock Release Changelogs (feedback.minecraft.net)](https://feedback.minecraft.net/hc/en-us/sections/360001186971-Release-Changelogs) — changelog ทางการของ Bedrock Edition (ไม่ใช่ Java)
- [Bedrock Edition version history](https://minecraft.wiki/w/Bedrock_Edition_version_history) — ประวัติเวอร์ชัน Bedrock
- [DigMinecraft](https://www.digminecraft.com/index.php)
- [Effect list (Bedrock)](https://www.digminecraft.com/lists/effect_list_pe.php)
- [Sign color codes (Bedrock)](https://www.digminecraft.com/lists/sign_color_list_bedrock.php)
- [UUID Generator](https://www.uuidgenerator.net/) — สร้าง UUID ใน manifest
- [Unicode Converter (branah)](https://www.branah.com/unicode-converter) / [r12a converter](https://r12a.github.io/app-conversion/) / [CheckSERP](https://checkserp.com/encode/unicode/)
- [MCTools — skin editor, pack merger](https://mc-tools.net/)
- [Iced Fox Studios Tutorials](https://www.icedfoxstudios.com/tutorials/) — คู่มือภาษาอังกฤษ: ทำ Bedrock addon, Script API, `manifest.json`, แก้ pack พัง (ไม่ใช่เอกสารทางการ ต้องตรวจกับเอกสารทางการก่อนใช้)

<a id="s7"></a>
## 7. เปิดเซิร์ฟเวอร์ (Hosting)

- [Aternos](https://aternos.org/server/) — ฟรี
- [Foxynotail](https://foxynotail.com/)
- [Realms.in.th](https://realms.in.th/) / [Realms panel](https://panel.realms.in.th/instance/create)
- [SvMine](https://svmine.com/)
- [MC4.in](https://mc4.in/) / [MC4 panel](https://panel.mc4.in/server/e8f441b2)
- [MinNu.Cloud](https://minnu.cloud/minecraft)
- [XVer Cloud](https://my.xver.cloud/deploy)
- [HappyHost](https://control.happy-host.net/broadcast)
- [playit.gg](https://playit.gg/account/setup) — tunnel ให้คนนอกเข้าเซิร์ฟในบ้าน

<a id="s8"></a>
## 8. โปรเจกต์ของเรา / ซอร์สโค้ด

- [Sleeplite_smp_community (GitHub)](https://github.com/SolightzZ/Sleeplite_smp_community) — โปรเจกต์นี้
- [Project_UHC_RUN (GitHub)](https://github.com/SolightzZ/Project_UHC_RUN)
- [SolightzZ (GitHub)](https://github.com/SolightzZ)
- [Minecraft Bedrock JS API (SolightzZ)](https://solightzz.github.io/bedrocknpm/) — ลิสต์เวอร์ชัน API บน npm
- [Skill Spec Sheets](https://solightzz.github.io/skill-spec-sheets/)

<a id="s9"></a>
## 9. เครื่องมือในโปรเจกต์ (`test/`)

รันด้วย Node.js จาก root ของโปรเจกต์ ไม่ต้องเปิดเกม
รายละเอียดทั้งหมดอยู่ใน [`MEMORY.md`](MEMORY.md) หัวข้อ "เครื่องมือใน `test/`"

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| `test/structure.js` | อ่านโครงสร้างโฟลเดอร์ (`--depth`, `--size`, `--files`, `--dirs`) |
| `test/api.js` | ค้นชื่อ API ใน `.d.ts` ของ `node_modules/@minecraft/` (ไม่ต่อเน็ต) |
| `test/scriptapi.js` | อ่าน Script API docs ของ Jayly (signature, parameter, ตัวอย่างโค้ด) |
| `test/changelog.js` | อ่าน changelog Bedrock แยกตามหัวข้อ |
| `test/apicheck.js` | ตรวจ `gameRules.*` และ `<Enum>.<Member>` (ทุกแพ็กเป็นค่าเริ่มต้น) |
| `test/flowchart.js` | อ่าน import แล้วพิมพ์ Mermaid flowchart (`--path` เลือกโฟลเดอร์) |
| `test/unit.js` | รัน unit test จาก `test/units/` พร้อม mock ของ `@minecraft/*` |

```
npm run check            # apicheck ทุกแพ็ก
npm test                 # unit test

node test/structure.js "behavior_packs/Javascript For Bedrock BP" --depth=2
node test/apicheck.js --path="behavior_packs/Javascript For Bedrock BP/scripts"
node test/api.js Player.teleport --beta
node test/scriptapi.js --search=teleport
node test/changelog.js 26.70 --section=API
```

<a id="s10"></a>
## 10. Skill ของ agent (`.agents/skills/`)

ติดตั้งไว้ 87 skill จาก 7 แหล่ง ล็อกเวอร์ชันใน [`skills-lock.json`](skills-lock.json)
โครงสร้าง: `.agents/skills/<ชื่อ>/SKILL.md`

| skill | ใช้เมื่อ |
|---|---|
| `caveman-explore` | อ่านโปรเจกต์เพื่อหาว่าโค้ดอยู่ตรงไหน |
| `systematic-debugging` | หาสาเหตุของบั๊กก่อนแก้ |
| `surgical-patch` | แก้บั๊กเล็ก ให้แตะโค้ดน้อยที่สุด |
| `code-review` | ตรวจ diff ก่อน commit |
| `verification-before-completion` | ยืนยันงานด้วยหลักฐานก่อนบอกว่าเสร็จ |

- ตัวช่วยเขียน skill: [skill-creator (Anthropic)](https://github.com/anthropics/skills)
- แนวทางเขียนเอกสารให้ agent อ่าน: skill `writing-for-agents` ใน `.agents/skills/`
- ตัวอย่าง skill ทางการ: [anthropics/skills (GitHub)](https://github.com/anthropics/skills)
- สร้าง skill ผ่านเว็บ: [Skill Spec Sheets](https://solightzz.github.io/skill-spec-sheets/)
