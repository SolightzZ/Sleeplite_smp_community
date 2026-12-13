# Mock helpers (`test/units/mock/`)

พฤติกรรมจริงทดสอบผ่าน `__test.emitWorld(...)` + `__test.advanceTicks(...)` ไม่ต้องเปิดเกม

| helper | ใช้ทำอะไร |
|---|---|
| `makePlayer({id,name,tags,inventory,equipment,location,dimension})` | ผู้เล่นปลอม: เก็บ `messages/effects/tags`, inventory 36 ช่อง, equipment |
| `makeItem(typeId,{amount,enchantments,maxDurability,damage,lore})` | ไอเทมปลอมพร้อม enchantable/durability component |
| `makeContainer(size)` | กล่อง  `getItem/setItem/addItem/emptySlotsCount` |
| `makeBlock({typeId,location,states,inventory})` | บล็อกปลอม: `permutation.getState/withState/setPermutation`, container ถ้ามี `inventory` |
| `makeEntity({typeId,location})` | entity ปลอม |
| `makeDimension(name)` / `setDimensionOverride(name, obj)` | dimension จำลอง เก็บ `commands/sounds` |
| `__test.emitWorld(name, payload)` | ยิง world event (before+after) ไปยัง router |
| `__test.advanceTicks(n)` | ขยับเวลา mock, รัน `system.run*` |
| `__test.worldPlayers` | รายชื่อผู้เล่นที่ `world.getPlayers()` จะคืน |
| `__test.stats()` / `__test.resetStats()` | เวลาจริง (Node) + จำนวน callback/event ที่รัน; ไม่ใช่ TPS ในเกม |
| `spawnPlayers(n)` / `leaveAllPlayers(ps)` (ใน `support.js`) | สร้างและให้ผู้เล่นหลายคนออกพร้อมกัน |

ตัวอย่าง (แพ็กหลัก):

```js
import { __test, makePlayer, makeItem } from '../../../mock/minecraft-server.js';
import '../../../../behavior_packs/Javascript For Bedrock BP/scripts/main.js';

const player = makePlayer({ id: 'p1', name: 'Steve', tags: ['admin'] });
__test.worldPlayers.push(player);
__test.emitWorld('chatSend', { sender: player, message: '!help' });
```
