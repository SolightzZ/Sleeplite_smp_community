# คำถาม: ปรับ Minecraft Bedrock addon ให้รองรับ 50 คนแบบนิ่งได้อย่างไร

ตอบเป็นภาษาไทย โค้ดทั้งหมดอยู่ด้านล่าง เป็นแพ็กสคริปต์หลักของเซิร์ฟเวอร์เดียวกัน

## บริบทแพ็ก

- Engine: Minecraft Bedrock 1.26.70 (`min_engine_version` [1, 26, 70])
- API: `@minecraft/server 2.13.0-beta`, `@minecraft/server-ui 2.5.0-beta`, `@minecraft/server-admin 1.0.0-beta` (server-admin ใช้ได้เฉพาะ BDS)
- โครงแพ็ก: `scripts/main.js` import router ทุกตัว, router ลงทะเบียน handler กับ pub/sub กลางใน `events/` แล้วเรียกฟีเจอร์ใน `module/` หรือ `plugin/`
- กฎบังคับในโค้ด: ตรวจผู้เล่นด้วย `pcheck(player)` ก่อนใช้งานเสมอ และเรียก API ซ้ำในติ๊กเดียวกันให้ผ่าน `shared/cache.js` (cache ต่อติ๊ก)
- งานไม้/แร่มีงบเวลาแยกตัวอยู่แล้ว: treeCapitator 2 ms, veinMiner 3 ms, ตัวสแกนเส้นแร่แบ่งทำ 1 ms ต่อส่วน
- เซิร์ฟเวอร์เป้าหมาย: BDS ผู้เล่นออนไลน์พร้อมกัน 50 คน

## โค้ดจุดร้อน

ไฟล์ข้างล่างนี้คือไฟล์ที่ทำงานทุกติ๊กหรือถูกเรียกวนซ้ำต่อผู้เล่นมากที่สุด:

### behavior_packs/Javascript For Bedrock BP/scripts/events/interval.js

```js
import { system } from '@minecraft/server';
import { guard } from '../shared/errorHandler.js';

const _intervals = [];

export const Interval = {
   register(fn, ticks) {
      _intervals.push({ fn, ticks, counter: 0 });
   },

   tick() {
      for (let i = 0; i < _intervals.length; i++) {
         const iv = _intervals[i];
         iv.counter++;

         if (iv.counter < iv.ticks) continue;
         iv.counter = 0;
         const name = iv.fn?.name || `anonymous_interval[${i}]`;
         guard('Interval', `${name} error`, iv.fn);
      }
   },
};

system.runInterval(() => {
   guard('Tick', 'main loop error', () => Interval.tick());
}, 1);
```

### behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js

```js
import { system } from '@minecraft/server';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';
import { guard } from '../shared/errorHandler.js';

const _registry = new Map();
const _entriesBuf = [];
const _playersBuf = [];

export const Registry = {
   add(player) {
      if (!pcheck(player) || _registry.has(player.id)) return;
      _registry.set(player.id, {
         player,
         data: { kills: 0, deaths: 0, coins: 0, afkTicks: 0 },
         joinedAt: Date.now(),
      });
   },

   remove(playerId) {
      _registry.delete(playerId);
   },

   get(id) {
      return _registry.get(id) ?? null;
   },

   getEntries() {
      _entriesBuf.length = 0;
      for (const entry of _registry.values()) {
         if (pcheck(entry.player)) {
            _entriesBuf.push(entry);
         }
      }
      // Copy: callers may store or nest the result; the buffer is reused.
      return [..._entriesBuf];
   },

   getPlayers() {
      _playersBuf.length = 0;
      for (const entry of _registry.values()) {
         if (pcheck(entry.player)) {
            _playersBuf.push(entry.player);
         }
      }
      // Copy: callers may store or nest the result; the buffer is reused.
      return [..._playersBuf];
   },

   sweep() {
      for (const [id, entry] of _registry) {
         if (!pcheck(entry.player)) {
            _registry.delete(id);
         }
      }
   },

   init() {
      guard('Registry', 'Failed to initialize existing players', () => {
         for (const player of cache.getAllPlayers()) {
            this.add(player);
         }
      });
   },
};

system.runInterval(() => {
   Registry.sweep();
}, 600);
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js

```js
import { BlockComponentTypes, EntityComponentTypes, ItemComponentTypes, ItemStack, system, world } from '@minecraft/server';

const _dimensions = new Map();
const _components = new WeakMap();
const _dynCache = new Map();
const _playerDynCache = new Map();

let _tick = -1;
let _playersCache = null;
let _spawnCache = null;

const _ensureTick = () => {
   const t = system.currentTick;
   if (t !== _tick) {
      _tick = t;
      _playersCache = null;
      _spawnCache = null;
      _dynCache.clear();
      _playerDynCache.clear();
   }
};

let _instance;

class ApiCache {
   getDimension(id) {
      let dim = _dimensions.get(id);
      if (dim === undefined) {
         dim = world.getDimension(id);
         _dimensions.set(id, dim);
      }
      return dim;
   }

   getComponent(entity, typeId) {
      if (!entity) return undefined;
      let map = _components.get(entity);
      if (map === undefined) {
         map = new Map();
         _components.set(entity, map);
      }
      if (map.has(typeId)) return map.get(typeId);
      const comp = entity.getComponent(typeId);
      map.set(typeId, comp);
      return comp;
   }

   getInventory(player) {
      const comp = _instance.getComponent(player, EntityComponentTypes.Inventory);
      return comp ? comp.container : null;
   }

   getInventoryComponent(player) {
      return _instance.getComponent(player, EntityComponentTypes.Inventory) ?? null;
   }

   getEquippable(player) {
      return _instance.getComponent(player, EntityComponentTypes.Equippable) ?? null;
   }

   getEnchantable(item) {
      return _instance.getComponent(item, ItemComponentTypes.Enchantable) ?? null;
   }

   getDurability(item) {
      return _instance.getComponent(item, ItemComponentTypes.Durability) ?? null;
   }

   getBlockInventory(block) {
      const comp = _instance.getComponent(block, BlockComponentTypes.Inventory);
      return comp ? comp.container : null;
   }

   getContainerItems(container) {
      const out = [];
      if (!container) return out;
      const size = container.size;
      for (let i = 0; i < size; i++) out.push(container.getItem(i));
      return out;
   }

   getDynamicProperty(key) {
      _ensureTick();
      if (_dynCache.has(key)) return _dynCache.get(key);
      const value = world.getDynamicProperty(key);
      _dynCache.set(key, value);
      return value;
   }

   setDynamicProperty(key, value) {
      // World first: a rejected write must not poison the tick cache.
      const result = world.setDynamicProperty(key, value);
      _dynCache.set(key, value);
      return result;
   }

   getPlayerDynamicProperty(player, key) {
      _ensureTick();
      const k = `${player.id} ${key}`;
      if (_playerDynCache.has(k)) return _playerDynCache.get(k);
      const value = player.getDynamicProperty(key);
      _playerDynCache.set(k, value);
      return value;
   }

   setPlayerDynamicProperty(player, key, value) {
      const k = `${player.id} ${key}`;
      // World first: a rejected write must not poison the tick cache.
      const result = player.setDynamicProperty(key, value);
      _playerDynCache.set(k, value);
      return result;
   }

   getPlayers() {
      _ensureTick();
      if (_playersCache === null) _playersCache = world.getPlayers();
      return _playersCache;
   }

   getAllPlayers() {
      return _instance.getPlayers();
   }

   getDefaultSpawnLocation() {
      _ensureTick();
      if (_spawnCache === null) _spawnCache = world.getDefaultSpawnLocation();
      return _spawnCache;
   }

    playSound(player, soundId, soundOptions) {
       if (!player || !player.isValid || !player.dimension) return;
       const loc = player.location;
       let front = loc;
       try {
          const dir = player.getViewDirection();
          front = { x: loc.x + dir.x, y: loc.y + dir.y, z: loc.z + dir.z };
       } catch {
          front = loc;
       }
       try {
          player.dimension.playSound(soundId, front, soundOptions);
       } catch {
          // swallow: sound playback must never break caller logic
       }
    }

   sendMessage(entity, message) {
      if (!entity || !entity.isValid) return;
      entity.sendMessage(message);
   }

   setTitle(display, title, options) {
      if (!display) return;
      display.setTitle(title, options);
   }

    setActionBar(display, text, options) {
       if (!display) return;
       // Native ScreenDisplay.setActionBar accepts exactly one argument.
       // Forard `options` only when a caller actually supplies it; passing
       // `undefined` as a second argument throws "Expected 1, received 2".
       if (options !== undefined) {
          display.setActionBar(text, options);
       } else {
          display.setActionBar(text);
       }
    }

    addEffect(entity, effect, duration, options) {
       if (!entity) return;
       entity.addEffect(effect, duration, options);
    }

   createItemStack(typeId, amount = 1) {
      return new ItemStack(typeId, amount);
   }

   getOrCreateObjective(id, displayName = id) {
      const existing = world.scoreboard.getObjective(id);
      if (existing) return existing;
      return world.scoreboard.addObjective(id, displayName);
   }

   runCommand(dimension, command) {
      if (!dimension) return;
      return dimension.runCommand(command);
   }
}

_instance = new ApiCache();

export const cache = _instance;
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js

```js
import { BlockPermutation, system } from '@minecraft/server';
import { logError } from './logger.js';
import { pcheck } from './player.js';

/**
 * Plain FIFO-ish list of jobs plus a rotating cursor, so a per-tick
 * processor can visit a few jobs per tick instead of restarting at 0.
 * `popJob` fills the hole with the last job (order does not matter here).
 */
export class JobQueue {
   constructor() {
      this.jobQueue = [];
      this.lastProcessedIndex = 0;
   }

   pushJob(job) {
      this.jobQueue.push(job);
   }

   popJob(idx) {
      const last = this.jobQueue.pop();
      if (idx < this.jobQueue.length) {
         this.jobQueue[idx] = last;
      }
   }

   getJob(idx) {
      return this.jobQueue[idx];
   }

   getJobQueueLength() {
      return this.jobQueue.length;
   }

   getLastProcessedIndex() {
      return this.lastProcessedIndex;
   }

   setLastProcessedIndex(idx) {
      this.lastProcessedIndex = idx;
   }

   incrementLastProcessedIndex() {
      this.lastProcessedIndex++;
   }
}

/**
 * One facade per module (veinMiner, treeCapitator, ...). Each facade owns
 * its queue AND its bookkeeping: the pending-block set, the per-player job
 * counts and the per-player cooldown timestamps. Two facades therefore
 * never block or clean up each other; call `cleanupPlayerState` on the
 * facade(s) of the modules a leaving player was using.
 */
export const createJobQueue = () => {
   const queue = new JobQueue();
   const pending = new Set();
   const playerJobCount = new Map();
   const playerLastJobEnd = new Map();

   return {
      pushJob: (job) => queue.pushJob(job),
      popJob: (idx) => queue.popJob(idx),
      getJob: (idx) => queue.getJob(idx),
      getJobQueueLength: () => queue.getJobQueueLength(),
      getLastProcessedIndex: () => queue.getLastProcessedIndex(),
      setLastProcessedIndex: (idx) => queue.setLastProcessedIndex(idx),
      incrementLastProcessedIndex: () => queue.incrementLastProcessedIndex(),

      isPending: (key) => pending.has(key),
      addPending: (key) => pending.add(key),
      removePending: (key) => pending.delete(key),

      getPlayerJobCount: (playerId) => playerJobCount.get(playerId) || 0,
      incrementPlayerJobCount: (playerId) => {
         playerJobCount.set(playerId, (playerJobCount.get(playerId) || 0) + 1);
      },
      decrementPlayerJobCount: (playerId) => {
         const current = playerJobCount.get(playerId) || 0;
         if (current <= 1) {
            playerJobCount.delete(playerId);
         } else {
            playerJobCount.set(playerId, current - 1);
         }
      },

      getPlayerLastJobEnd: (playerId) => playerLastJobEnd.get(playerId) || 0,
      setPlayerLastJobEnd: (playerId, time) => {
         playerLastJobEnd.set(playerId, time);
      },

      cleanupPlayerState: (playerId) => {
         playerLastJobEnd.delete(playerId);
         playerJobCount.delete(playerId);
      },

      // Internal raw queue for the shared tick loop; modules do not use it.
      _queue: queue,
   };
};

let _airPermutation;

/**
 * Shared per-tick job loop. The module supplies only what differs between
 * its jobs; everything else (guards, timeouts, budgets, block quota,
 * durability bookkeeping, removal) lives here once.
 *
 * hooks:
 * - `tag` / `crashMessage`: log tag and outer-catch message
 * - `cfg`: `{ blocksPerTickBase, tickBudgetMs, jobTimeoutTicks, maxJobsPerTick? }`
 * - `getTool(job)`: the held tool if the job may continue, else falsy
 * - `advanceScan(job, ctx)` (optional): continue an unfinished scan;
 *   ctx is `{ startTime, tickBudgetMs }`
 * - `breakBlock(job, loc, AIR)`: break one block; return true if it broke
 * - `damageTool(job, tool, brokenCount)` (optional): wear the tool out
 * - `isFinished(job)`: blocks done AND scan (if any) done
 * - `cleanup(job)`: release pending marks, counts and cooldown for the job
 */
export const processJobQueue = (facade, hooks) => {
   const { tag, cfg, getTool, advanceScan, breakBlock, damageTool, isFinished, cleanup } = hooks;
   const AIR = _airPermutation || (_airPermutation = BlockPermutation.resolve('minecraft:air'));
   const tickBudgetMs = cfg.tickBudgetMs ?? 5;

   try {
      const totalJobs = facade.getJobQueueLength();
      if (totalJobs === 0) {
         facade.setLastProcessedIndex(0);
         return;
      }

      const loadFactor = Math.max(1, Math.floor(totalJobs / 4));
      const blocksPerTick = Math.max(1, Math.ceil(cfg.blocksPerTickBase / loadFactor));
      const startTime = Date.now();
      const ctx = { startTime, tickBudgetMs };

      let jobsDone = 0;
      let budgetChecked = 0;
      const maxJobs = Math.min(totalJobs, cfg.maxJobsPerTick ?? 4);

      while (jobsDone < maxJobs && facade.getJobQueueLength() > 0) {
         if (++budgetChecked % 4 === 0 && Date.now() - startTime > tickBudgetMs) break;

         let lastProcessedIndex = facade.getLastProcessedIndex();
         if (lastProcessedIndex >= facade.getJobQueueLength()) {
            lastProcessedIndex = 0;
            facade.setLastProcessedIndex(0);
         }

         const job = facade.getJob(lastProcessedIndex);
         if (!job) {
            facade.popJob(lastProcessedIndex);
            continue;
         }

         if (!Array.isArray(job.locations) || typeof job.index !== 'number') {
            logError(tag, 'Dropping malformed job', {
               playerId: job.playerId,
               targetId: job.targetId ?? job.typeId,
               hasLocations: Array.isArray(job.locations),
               indexType: typeof job.index,
            });
            cleanup(job);
            facade.popJob(lastProcessedIndex);
            continue;
         }

         if (!pcheck(job.player) || system.currentTick - job.startTick > cfg.jobTimeoutTicks) {
            cleanup(job);
            facade.popJob(lastProcessedIndex);
            continue;
         }

         const tool = getTool(job);
         if (!tool) {
            cleanup(job);
            facade.popJob(lastProcessedIndex);
            continue;
         }

         if (advanceScan) advanceScan(job, ctx);

         let broken = 0;
         let blockBudgetChecked = 0;
         while (broken < blocksPerTick && job.index < job.locations.length) {
            if (++blockBudgetChecked % 4 === 0 && Date.now() - startTime > tickBudgetMs) break;
            const loc = job.locations[job.index++];
            if (!loc || typeof loc.x !== 'number') continue;
            if (breakBlock(job, loc, AIR)) broken++;
         }

         if (broken > 0 && damageTool) damageTool(job, tool, broken);

         if (isFinished(job)) {
            cleanup(job);
            facade.popJob(lastProcessedIndex);
         } else {
            facade.incrementLastProcessedIndex();
         }

         jobsDone++;
      }
   } catch (e) {
      logError(tag, hooks.crashMessage ?? 'processJobs crash', e);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/System.RunInterval.js

```js
import { handleIdlePoller } from '../module/AFKCinematic/index.js';
import { FlashlightRunInterval } from '../module/flashlight/index.js';
import { processJobs } from '../module/treeCapitator/index.js';
import { processVeinJobs } from '../module/veinMiner/index.js';
import { cinematicScheduler } from '../module/AFKCinematic/index.js';
import { processTimers } from '../module/jobs/index.js';
import { processWelcomeQueue } from '../module/welcome/index.js';
import { processActiveAnimations } from '../plugin/title.js';
import { renderBorderParticles } from '../module/protection/index.js';
import { magnetTick } from '../module/magNet/index.js';
import { MagnetConfig } from '../module/magNet/index.js';
import { Interval } from '../events/interval.js';

Interval.register(FlashlightRunInterval, 4);
Interval.register(handleIdlePoller, 20);
Interval.register(processJobs, 1);
Interval.register(processVeinJobs, 1);
Interval.register(() => cinematicScheduler.tick(), 2);
Interval.register(processTimers, 20);
Interval.register(processWelcomeQueue, 5);
Interval.register(processActiveAnimations, 5);
Interval.register(renderBorderParticles, 40);
Interval.register(magnetTick, MagnetConfig.TICK_SPEED);
```

## ผล bench ล่าสุด

วัดด้วย `npm run bench` ในโปรเจกต์นี้ (เวลา Node ใต้ mock เท่านั้น ใช้เทียบกันเองระหว่างเวอร์ชัน)

<!-- BENCH OUTPUT: วางผลตรงนี้ -->
ผล `npm run bench` วันที่ 2026-12-13 (5 รอบต่อฉาก, เวลา Node ใต้ mock ไม่ใช่ TPS/CPU ในเกม):

| Scenario | Avg(ms) | Max(ms) | Callbacks | Handlers | Ticks |
|---|---:|---:|---:|---:|---:|
| cache-200x40 | 8.45 | 12.89 | 240 | 0 | 200 |
| players-1 | 1.59 | 3.21 | 21 | 2 | 20 |
| players-5 | 0.55 | 1.34 | 25 | 10 | 20 |
| players-16 | 0.57 | 1.16 | 36 | 32 | 20 |
| players-40 | 0.47 | 0.79 | 60 | 80 | 20 |
| players-50 | 0.46 | 0.80 | 70 | 100 | 20 |
| players-60 | 0.49 | 0.86 | 80 | 120 | 20 |
| sorter-compare-2000 | 1.46 | 2.35 | 0 | 0 | 0 |

ข้อสังเกต: ฉาก mock ยิงแค่ chat ธรรมดา ไม่ครอบคลุมงานหนักจริง (ขุดต่อเนื่อง/scan/interact พร้อมกัน) ตัวเลขจึงแบนตามจำนวนคน อย่าสรุปว่ารองรับ 50 คนแล้วจากตารางนี้
<!-- /BENCH OUTPUT -->

## คำถาม: รองรับ 50 คน

แพ็กนี้ต้องนิ่งเมื่อมีผู้เล่นพร้อมกัน 50 คน ช่วยตอบคำถามเหล่านี้โดยอ้างไฟล์และบรรทัดจากโค้ดด้านบนเท่านั้น:

1. งานต่อติ๊กที่ยังวนผู้เล่นทุกคนหรือวนซ้ำหลายรอบต่อติ๊กมีจุดไหนบ้าง ลดจำนวนรอบเหล่านี้ได้อย่างไรโดยไม่เปลี่ยนพฤติกรรมเกม
2. งานรอบติ๊กหลายตัวชนกันในติ๊กเดียวกันไหม (ดูตารางรอบติ๊กใน `router/System.RunInterval.js`) ควรกระจาย offset อย่างไร และมีงานตัวไหนย้ายไปรอบที่ถี่น้อยลงได้โดยผู้ใช้ไม่รู้สึก
3. การคัดลอกรายชื่อผู้เล่น (`Registry.getPlayers()`) และการตรวจ `isValid` ซ้ำทุกครั้งที่เรียกในติ๊กเดียวกัน ควรทำ snapshot ต่อติ๊กในลักษณะใดจึงปลอดภัย (caller บางตัวเก็บผลไว้ใช้นาน)
4. โค้ดส่วนไหนที่ broadcast/form/runCommand ต่อผู้เล่นทีละคนซึ่งจะหนักขึ้นแบบเส้นตรงที่ 50 คน ควรเปลี่ยนวิธีส่งอย่างไร
5. คิวงานไม้/แร่ (`shared/jobQueue.js` และงบ ms ของแต่ละโมดูล) จะโตอย่างไรเมื่อ 50 คนขุดพร้อมกัน มีจุดที่งานค้างหรือขาด timeout cleanup ไหม
6. นอกจากจุดในโค้ดด้านบน ยังมีจุดคอขวดเชิงสถาปัตยกรรมอื่นในแพ็กนี้ที่ควรระวังเมื่อเพิ่มเป็น 50 คนหรือไม่ (ระบุว่าเป็นข้อสันนิษฐานที่ตรวจจากโค้ดนี้ไม่ได้ ถ้าไม่มีโค้ดส่วนนั้นให้)

รูปแบบคำตอบที่ต้องการ: แยกข้อเสนอเป็น P0 (ควรทำก่อน) และ P1 (ทำทีหลัง) ทุกข้อต้องระบุ

- ไฟล์:บรรทัดที่แก้ (อ้างบรรทัดจริงจากโค้ดด้านบน)
- วิธีแก้แบบสั้นแต่ทำตามได้ทันที
- ผลที่คาดเมื่อผู้เล่น 50 คน (เชิงปริมาณถ้าประเมินได้ พร้อมสมมติฐาน)
- ความเสี่ยงและพฤติกรรมเกมที่อาจเปลี่ยน
- วิธีตรวจใต้ mock ในโปรเจกต์นี้ (ชื่อไฟล์ test หรือคำสั่ง bench ที่เกี่ยวข้อง)

## ข้อห้าม

- ห้ามอ้างเลข mock เป็น TPS: ตัวเลข bench ในโปรเจกต์นี้เป็นเวลา Node ใต้ mock ใช้เทียบกันเองเท่านั้น
- ห้ามเสนอ API ที่ไม่มีใน `@minecraft/server 2.13.0-beta` ให้ตรวจชื่อจากโค้ดด้านบนเป็นหลัก
- ห้ามเสนอให้เพิ่มการสมัครรับ event นอก router กลางของแพ็ก
- ห้ามสร้างตัวช่วยเช็คสิทธิ์ผู้ดูแลซ้ำนอก `shared/player.js`
- ถ้าข้อมูลไม่พอให้ตอบตรง ๆ ว่าขาดข้อมูลส่วนไหน ห้ามเดาบรรทัดโค้ดที่ไม่ได้ให้มา
