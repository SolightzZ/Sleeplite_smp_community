# Sleeplite — full source listing
Generated 2026-12-12T19:47:49.800Z

## behavior_packs/Javascript For Bedrock BP/scripts (195 files)

### behavior_packs/Javascript For Bedrock BP/scripts/events/index.js

```javascript
import { world } from '@minecraft/server';
import { pcheck } from './../shared/player.js';
import { logError, logWarn } from './logger.js';
import { Registry } from './registry.js';
import { runEventHandlers, runEventHandlersWithCancel } from './utils.js';
import { playerTimeInit } from '../module/playerTime/index.js';

const subscribe = (signal, label, handler) => {
   signal.subscribe((event) => {
      try {
         handler(event);
      } catch (error) {
         logError('Router', `${label} error`, error);
      }
   });
};

const HANDLERS = {
   beforeChatSend: [],
   afterItemUse: [],
   afterPlayerSpawn: [],
   afterPlayerJoin: [],
   beforePlayerLeave: [],
   afterPlayerLeave: [],
   beforeEntityHurt: [],
   afterEntitySpawnByType: new Map(),
   afterEntityDieByType: new Map(),
   beforeExplosion: [],
   beforePlayerBreakBlock: [],
   afterPlayerBreakBlock: [],
   afterPlayerDimensionChange: [],
   beforePlayerInteractBlock: [],
   afterPlayerInteractBlock: [],
   beforePlayerInteractEntity: [],
   beforePlayerPlaceBlock: [],
};

export const router = {
   on(event, handler, options = {}) {
      const { typeId } = options;
      if (event === 'afterEntitySpawn' && typeId) {
         if (!HANDLERS.afterEntitySpawnByType.has(typeId)) {
            HANDLERS.afterEntitySpawnByType.set(typeId, []);
         }
         HANDLERS.afterEntitySpawnByType.get(typeId).push(handler);
         return;
      }
      if (event === 'afterEntityDie' && typeId) {
         if (!HANDLERS.afterEntityDieByType.has(typeId)) {
            HANDLERS.afterEntityDieByType.set(typeId, []);
         }
         HANDLERS.afterEntityDieByType.get(typeId).push(handler);
         return;
      }
      if (HANDLERS[event]) {
         HANDLERS[event].push(handler);
      } else {
         logWarn('Router', `Unknown event type registered: ${event}`);
      }
   },
};

subscribe(world.afterEvents.worldLoad, 'worldLoad', () => {
   Registry.init();
   playerTimeInit();
});

subscribe(world.beforeEvents.chatSend, 'chatSend', (event) => {
   const sender = event.sender;
   if (!pcheck(sender)) return;
   runEventHandlersWithCancel('ChatSend', HANDLERS.beforeChatSend, event);
});

subscribe(world.afterEvents.itemUse, 'itemUse', (event) => {
   const player = event.source;
   if (!pcheck(player) || !event.itemStack) return;
   runEventHandlers('ItemUse', HANDLERS.afterItemUse, event);
});

subscribe(world.afterEvents.entityDie, 'entityDie', (event) => {
   const deadEntity = event.deadEntity;
   if (!deadEntity || !deadEntity.isValid) return;

   const typeHandlers = HANDLERS.afterEntityDieByType.get(deadEntity.typeId);
   if (typeHandlers && typeHandlers.length > 0) {
      runEventHandlers('EntityDieByType', typeHandlers, event);
   }

});

subscribe(world.afterEvents.playerSpawn, 'playerSpawn', (event) => {
   const player = event.player;
   if (!pcheck(player)) return;

   Registry.add(player);

   if (event.initialSpawn) {
      runEventHandlers('PlayerJoin', HANDLERS.afterPlayerJoin, event);
   }
   runEventHandlers('PlayerSpawn', HANDLERS.afterPlayerSpawn, event);
});

subscribe(world.beforeEvents.playerLeave, 'playerLeave', (event) => {
   runEventHandlers('PlayerLeave(Before)', HANDLERS.beforePlayerLeave, event);
   Registry.remove(event.player.id);
});

subscribe(world.afterEvents.playerLeave, 'playerLeave(After)', (event) => {
   runEventHandlers('PlayerLeave(After)', HANDLERS.afterPlayerLeave, event.playerId);
});

subscribe(world.beforeEvents.entityHurt, 'entityHurt', (event) => {
   const hurtEntity = event.hurtEntity;
   if (!hurtEntity || !hurtEntity.isValid) return;
   runEventHandlers('EntityHurt', HANDLERS.beforeEntityHurt, event);
});

subscribe(world.afterEvents.entitySpawn, 'entitySpawn', (event) => {
   const entity = event.entity;
   if (!entity || !entity.isValid) return;

   const handlers = HANDLERS.afterEntitySpawnByType.get(entity.typeId);
   if (handlers && handlers.length > 0) {
      runEventHandlers('EntitySpawn', handlers, event);
   }
});

subscribe(world.beforeEvents.explosion, 'explosion', (event) => {
   runEventHandlers('Explosion', HANDLERS.beforeExplosion, event);
});

subscribe(world.beforeEvents.playerBreakBlock, 'playerBreakBlock', (event) => {
   const player = event.player;
   if (!pcheck(player) || !event.block) return;
   runEventHandlersWithCancel('PlayerBreakBlock(Before)', HANDLERS.beforePlayerBreakBlock, event);
});

subscribe(world.afterEvents.playerBreakBlock, 'playerBreakBlock(After)', (event) => {
   const player = event.player;
   if (!pcheck(player) || !event.block) return;
   runEventHandlersWithCancel('PlayerBreakBlock(After)', HANDLERS.afterPlayerBreakBlock, event);
});

subscribe(world.afterEvents.playerDimensionChange, 'playerDimensionChange', (event) => {
   const player = event.player;
   if (!pcheck(player)) return;
   runEventHandlers('PlayerDimensionChange', HANDLERS.afterPlayerDimensionChange, event);
});

subscribe(world.beforeEvents.playerInteractWithBlock, 'playerInteractWithBlock', (event) => {
   const player = event.player;
   if (!pcheck(player)) return;
   runEventHandlersWithCancel('PlayerInteractWithBlock(Before)', HANDLERS.beforePlayerInteractBlock, event);
});

subscribe(world.afterEvents.playerInteractWithBlock, 'playerInteractWithBlock(After)', (event) => {
   const player = event.player;
   if (!pcheck(player)) return;
   runEventHandlers('PlayerInteractWithBlock(After)', HANDLERS.afterPlayerInteractBlock, event);
});

subscribe(world.beforeEvents.playerInteractWithEntity, 'playerInteractWithEntity', (event) => {
   const player = event.player;
   const target = event.target;
   if (!pcheck(player) || !target) return;
   runEventHandlersWithCancel('PlayerInteractWithEntity', HANDLERS.beforePlayerInteractEntity, event);
});

subscribe(world.beforeEvents.playerPlaceBlock, 'playerPlaceBlock', (event) => {
   const player = event.player;
   const block = event.block;
   if (!pcheck(player) || !block) return;
   runEventHandlersWithCancel('PlayerPlaceBlock', HANDLERS.beforePlayerPlaceBlock, event);
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/events/interval.js

```javascript
import { system } from '@minecraft/server';
import { logError } from './logger.js';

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
         try {
            iv.fn();
         } catch (error) {
            const name = iv.fn?.name || `anonymous_interval[${i}]`;
            logError('Interval', `${name} error`, error);
         }
      }
   },
};

system.runInterval(() => {
   try {
      Interval.tick();
   } catch (error) {
      logError('Tick', 'main loop error', error);
   }
}, 1);
```

### behavior_packs/Javascript For Bedrock BP/scripts/events/logger.js

```javascript
export function logError(tag, message, error) {
   console.error(`[${tag}] ${message}:`, error instanceof Error ? error.message : String(error));
}

export function logWarn(tag, message) {
   console.warn(`[${tag}] ${message}`);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js

```javascript
import { system } from '@minecraft/server';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';
import { logError } from './logger.js';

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
      return _entriesBuf;
   },

   getPlayers() {
      _playersBuf.length = 0;
      for (const entry of _registry.values()) {
         if (pcheck(entry.player)) {
            _playersBuf.push(entry.player);
         }
      }
      return _playersBuf;
   },

   sweep() {
      for (const [id, entry] of _registry) {
         if (!pcheck(entry.player)) {
            _registry.delete(id);
         }
      }
   },

   init() {
      try {
         for (const player of cache.getAllPlayers()) {
            this.add(player);
         }
      } catch (error) {
         logError('Registry', 'Failed to initialize existing players', error);
      }
   },
};

system.runInterval(() => {
   Registry.sweep();
}, 600);
```

### behavior_packs/Javascript For Bedrock BP/scripts/events/utils.js

```javascript
import { logError } from './logger.js';

export function runEventHandlers(tag, handlers, event) {
   for (let i = 0; i < handlers.length; i++) {
      try {
         handlers[i](event);
      } catch (error) {
         logError(tag, `${handlers[i]?.name || `anonymous[${i}]`} error`, error);
      }
   }
}

export function runEventHandlersWithCancel(tag, handlers, event) {
   for (let i = 0; i < handlers.length; i++) {
      try {
         handlers[i](event);
      } catch (error) {
         logError(tag, `${handlers[i]?.name || `anonymous[${i}]`} error`, error);
      }
      if (event.cancel) return;
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/main.js

```javascript
// System
import './events/index.js';
import './router/Startup.js';
import './router/System.RunInterval.js';
import './shared/vanillaItems.js';

// World Events
import './router/Explosion.js';

// Player Lifecycle
import './router/PlayerJoin.js';
import './router/PlayerLeave.js';
import './router/PlayerSpawn.js';
import './router/PlayerDimensionChange.js';

// Player Interaction
import './router/ChatSend.js';
import './router/ItemUse.js';
import './router/PlayerInteractWithBlock.js';
import './router/PlayerInteractWithEntity.js';

// Block Events
import './router/PlayerPlaceBlock.js';
import './router/PlayerBreakBlock.js';

// Entity Lifecycle
import './router/EntitySpawn.js';
import './router/EntityDie.js';
import './router/EntityHurt.js';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/commands/afk-command.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { startCinematicNow } from '../core/poller.js';
import { pcheck } from './../../../shared/player.js';

function quickCommandAFK(origin) {
   try {
      const player = origin.sourceEntity;
      if (!pcheck(player)) return { status: CustomCommandStatus.Failure };
      system.run(() => startCinematicNow(player));
      return { status: CustomCommandStatus.Success };
   } catch (error) {
      logError('AFKCinematic', 'quickCommandAFK', error);
      return { status: CustomCommandStatus.Failure };
   }
}

export function registerCommandAFK(init) {
   try {
      init.customCommandRegistry.registerCommand(
         {
            name: 'addon:afk',
            description: 'Enter AFK Cinematic mode immediately.',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
         },
         quickCommandAFK,
      );
   } catch (error) {
      logError('AFKCinematic', 'registerCommandAFK', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/config.js

```javascript
const CONFIG = {
   defaultIdleSeconds: 300,
   warningSeconds: 5,
   movementTolerance: 0.15,
   rotationTolerance: 3.0,
   cinematicFov: 30,
   collisionStep: 0.45,
   collisionBuffer: 0.2,
   schedulerBudget: 4,
   blockCacheMax: 8192,
   blockCacheTTL: 400,
   swaySpeed: 0.87,
};

const PASS_THROUGH_BLOCKS = new Set([
   'minecraft:air',
   'minecraft:cave_air',
   'minecraft:void_air',
   'minecraft:water',
   'minecraft:flowing_water',
   'minecraft:lava',
   'minecraft:flowing_lava',
   'minecraft:short_grass',
   'minecraft:tall_grass',
   'minecraft:fern',
   'minecraft:large_fern',
   'minecraft:deadbush',
   'minecraft:vine',
   'minecraft:glow_lichen',
   'minecraft:seagrass',
   'minecraft:tall_seagrass',
   'minecraft:snow_layer',
]);

const SHOT_LIBRARY = [
   // CLOSE-UP
   {
      id: 'close-front',
      yawOffset: 0,
      distance: 2.2,
      height: 1.6,
      slide: 0.02,
      bob: 0.02,
      duration: 90,
      targetUp: 1.5,
   },
   {
      id: 'close-left',
      yawOffset: -60,
      distance: 2.5,
      height: 1.5,
      slide: 0.03,
      bob: 0.02,
      duration: 95,
      targetUp: 1.5,
   },
   {
      id: 'close-right',
      yawOffset: 60,
      distance: 2.5,
      height: 1.5,
      slide: 0.03,
      bob: 0.02,
      duration: 95,
      targetUp: 1.5,
   },
   {
      id: 'close-back',
      yawOffset: 180,
      distance: 2.7,
      height: 1.6,
      slide: 0.02,
      bob: 0.02,
      duration: 100,
      targetUp: 1.5,
   },
   {
      id: 'orbit-close',
      yawOffset: 45,
      distance: 3.2,
      height: 1.7,
      slide: 0.06,
      bob: 0.02,
      duration: 95,
      targetUp: 1.5,
   },

   // HERO / MEDIUM
   {
      id: 'dutch-hero',
      yawOffset: 52,
      distance: 6.8,
      height: 1.3,
      slide: 0.05,
      bob: 0.025,
      duration: 100,
      targetUp: 1.65,
   },
   {
      id: 'hero-center',
      yawOffset: 8,
      distance: 4.0,
      height: 1.5,
      slide: 0.04,
      bob: 0.025,
      duration: 110,
      targetUp: 1.58,
   },
   {
      id: 'front-medium',
      yawOffset: 32,
      distance: 4.8,
      height: 1.85,
      slide: 0.05,
      bob: 0.03,
      duration: 100,
      targetUp: 1.45,
   },
   {
      id: 'profile',
      yawOffset: 88,
      distance: 4.6,
      height: 1.9,
      slide: 0.06,
      bob: 0.03,
      duration: 95,
      targetUp: 1.45,
      targetRight: 0.3,
   },
   {
      id: 'over-shoulder',
      yawOffset: 146,
      distance: 3.9,
      height: 1.8,
      slide: 0.03,
      bob: 0.02,
      duration: 95,
      targetUp: 1.45,
      targetForward: 2.8,
      targetRight: -0.8,
   },
   {
      id: 'rear-hero',
      yawOffset: 175,
      distance: 5.6,
      height: 1.55,
      slide: 0.03,
      bob: 0.02,
      duration: 100,
      targetUp: 1.45,
      targetForward: 4.6,
   },
   {
      id: 'medium-back',
      yawOffset: -140,
      distance: 5.2,
      height: 1.7,
      slide: 0.04,
      bob: 0.025,
      duration: 100,
      targetUp: 1.5,
   },
   {
      id: 'medium-orbit',
      yawOffset: 120,
      distance: 5.5,
      height: 2.0,
      slide: 0.07,
      bob: 0.03,
      duration: 110,
      targetUp: 1.5,
   },
   {
      id: 'medium-top',
      yawOffset: 0,
      distance: 4.5,
      height: 4.0,
      slide: 0.03,
      bob: 0.03,
      duration: 105,
      targetUp: 1.2,
   },

   // TRACKING / FOLLOW
   {
      id: 'tracking-follow',
      yawOffset: 0,
      distance: 7,
      height: 1.8,
      slide: 0.18,
      bob: 0.02,
      duration: 220,
      targetUp: 1.45,
   },
   {
      id: 'side-tracking',
      yawOffset: 90,
      distance: 8,
      height: 2,
      slide: 0.22,
      bob: 0.025,
      duration: 210,
      targetUp: 1.45,
   },
   {
      id: 'peek-shot',
      yawOffset: 70,
      distance: 5,
      height: 1.8,
      slide: 0.04,
      bob: 0.02,
      duration: 120,
      targetUp: 1.5,
      targetRight: 1.5,
   },

   // WIDE / ESTABLISHING
   {
      id: 'hero-wide',
      yawOffset: -40,
      distance: 8.9,
      height: 3.1,
      slide: 0.08,
      bob: 0.035,
      duration: 125,
      targetUp: 1.45,
   },
   {
      id: 'orbit-wide',
      yawOffset: -45,
      distance: 9.5,
      height: 3.2,
      slide: 0.08,
      bob: 0.03,
      duration: 120,
      targetUp: 1.45,
   },
   {
      id: 'side-silhouette',
      yawOffset: -92,
      distance: 9.8,
      height: 2.4,
      slide: 0.05,
      bob: 0.03,
      duration: 110,
      targetUp: 1.5,
   },
   {
      id: 'centered-wide',
      yawOffset: -158,
      distance: 10.4,
      height: 3.5,
      slide: 0.05,
      bob: 0.03,
      duration: 120,
      targetUp: 1.45,
   },

   {
      id: 'cinematic-front',
      yawOffset: 0,
      distance: 11.5,
      height: 2.8,
      slide: 0.06,
      bob: 0.03,
      duration: 130,
      targetUp: 1.4,
   },
   {
      id: 'sweep-side',
      yawOffset: 90,
      distance: 13,
      height: 2.2,
      slide: 0.16,
      bob: 0.025,
      duration: 160,
      targetUp: 1.5,
   },
   {
      id: 'cinematic-back',
      yawOffset: 170,
      distance: 12.0,
      height: 2.5,
      slide: 0.06,
      bob: 0.03,
      duration: 130,
      targetUp: 1.4,
   },
   {
      id: 'cinema-orbit',
      yawOffset: 120,
      distance: 11,
      height: 2.8,
      slide: 0.14,
      bob: 0.025,
      duration: 180,
      targetUp: 1.45,
   },
   {
      id: 'spiral-rise',
      yawOffset: 140,
      distance: 10,
      height: 1.5,
      slide: 0.15,
      bob: 0.04,
      duration: 180,
      targetUp: 1.4,
   },
   {
      id: 'slow-push',
      yawOffset: 0,
      distance: 16,
      height: 2.0,
      slide: -0.12,
      bob: 0.015,
      duration: 190,
      targetUp: 1.45,
   },

   // AERIAL / DRONE
   {
      id: 'tower-shot',
      yawOffset: 18,
      distance: 7.2,
      height: 8.5,
      slide: 0.04,
      bob: 0.03,
      duration: 105,
      targetUp: 1.2,
   },
   {
      id: 'drone-pass',
      yawOffset: 35,
      distance: 14,
      height: 4.5,
      slide: 0.18,
      bob: 0.02,
      duration: 170,
      targetUp: 1.45,
   },
   {
      id: 'far-side',
      yawOffset: 90,
      distance: 16.0,
      height: 6.0,
      slide: 0.09,
      bob: 0.04,
      duration: 135,
      targetUp: 1.4,
   },
   {
      id: 'far-back',
      yawOffset: 180,
      distance: 14.0,
      height: 5.0,
      slide: 0.08,
      bob: 0.035,
      duration: 130,
      targetUp: 1.4,
   },
   {
      id: 'far-establishing',
      yawOffset: 126,
      distance: 15.5,
      height: 7.2,
      slide: 0.1,
      bob: 0.04,
      duration: 135,
      targetUp: 1.35,
   },
   {
      id: 'flyover',
      yawOffset: -70,
      distance: 18,
      height: 9,
      slide: 0.22,
      bob: 0.03,
      duration: 200,
      targetUp: 1.3,
   },
   {
      id: 'epic-overlook',
      yawOffset: -112,
      distance: 18.5,
      height: 10.8,
      slide: 0.1,
      bob: 0.04,
      duration: 145,
      targetUp: 1.35,
   },
   {
      id: 'top-down',
      yawOffset: 180,
      distance: 0,
      height: 14.5,
      slide: 0.03,
      bob: 0.05,
      duration: 95,
      targetUp: 1.1,
   },

   // CINEMATIC MOTION (arc / push / pull / rise)
   {
      id: 'dramatic-push',
      distance: 16,
      height: 2,
      slide: 0.04,
      bob: 0.02,
      duration: 120,
      targetUp: 1.5,
      yawOffset: 0,
   },
   {
      id: 'reveal-pull',
      distance: 5,
      height: 2,
      slide: 0.04,
      bob: 0.02,
      duration: 120,
      targetUp: 1.5,
      yawOffset: 0,
   },
   {
      id: 'arc-reveal',
      yawOffset: -40,
      distance: 7,
      height: 2,
      slide: 0.05,
      bob: 0.02,
      duration: 120,
      targetUp: 1.5,
   },

   {
      id: 'vertical-orbit',
      yawOffset: 0,
      distance: 10,
      height: 4,
      slide: 0.06,
      bob: 0.03,
      duration: 120,
      targetUp: 1.5,
   },
   {
      id: 'ascending-drone',
      yawOffset: 0,
      distance: 12,
      height: 8,
      slide: 0.06,
      bob: 0.03,
      duration: 120,
      targetUp: 1.5,
   },

   // CINEMATIC MOTION (new)
   {
      id: 'cinematic-arc-left',
      yawOffset: -90,
      distance: 8,
      height: 2.5,
      slide: 0.08,
      bob: 0.025,
      duration: 160,
      targetUp: 1.5,
   },
   {
      id: 'cinematic-rise',
      yawOffset: 0,
      distance: 6,
      height: 2,
      slide: 0.05,
      bob: 0.02,
      duration: 140,
      targetUp: 1.5,
   },
   {
      id: 'cinematic-drop',
      yawOffset: 180,
      distance: 7,
      height: 6,
      slide: 0.05,
      bob: 0.02,
      duration: 130,
      targetUp: 1.5,
   },
   {
      id: 'cinematic-pan-around',
      yawOffset: 0,
      distance: 5,
      height: 2,
      slide: 0.1,
      bob: 0.02,
      duration: 200,
      targetUp: 1.5,
   },
   {
      id: 'cinematic-zoom-out',
      distance: 4,
      height: 2,
      slide: 0.04,
      bob: 0.02,
      duration: 180,
      targetUp: 1.5,
      yawOffset: 0,
   },

   // FAR / DISTANT
   {
      id: 'far-panoramic',
      yawOffset: -30,
      distance: 20,
      height: 4.5,
      slide: 0.12,
      bob: 0.03,
      duration: 160,
      targetUp: 1.4,
   },
   {
      id: 'far-overlook',
      yawOffset: -45,
      distance: 22,
      height: 8,
      slide: 0.08,
      bob: 0.035,
      duration: 150,
      targetUp: 1.35,
   },
   {
      id: 'far-elevated-wide',
      yawOffset: 15,
      distance: 18,
      height: 12,
      slide: 0.06,
      bob: 0.04,
      duration: 140,
      targetUp: 1.3,
   },
   {
      id: 'far-distance-profile',
      yawOffset: 75,
      distance: 24,
      height: 3.5,
      slide: 0.07,
      bob: 0.03,
      duration: 130,
      targetUp: 1.45,
   },
   {
      id: 'far-orbital-wide',
      yawOffset: 110,
      distance: 25,
      height: 6,
      slide: 0.15,
      bob: 0.03,
      duration: 190,
      targetUp: 1.4,
   },

   // MEGA / SIGNATURE
   {
      id: 'mega-establishing',
      yawOffset: 0,
      distance: 35,
      height: 18,
      slide: 0.3,
      bob: 0.04,
      duration: 260,
      targetUp: 1.5,
   },
];

export { CONFIG, PASS_THROUGH_BLOCKS, SHOT_LIBRARY };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/afk.js

```javascript
import { HudVisibility } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { CONFIG } from '../config.js';
import { cloneVec3, faceTargetInto, hashString, rotateRelInto } from '../utils/math.js';
import { pcheck } from './../../../shared/player.js';
import { pullCamera } from './block.js';
import { framePool } from './state.js';
import { buildSequence } from './stateManager.js';

const safeCameraClear = (player) => {
   if (!pcheck(player)) return;

   try {
      player.camera.clear();
   } catch (error) {
      logError('AFKCinematic', 'camera clear failed', error);
   }
};

const safeSetFov = (player, fov) => {
   if (!pcheck(player)) return;

   try {
      player.camera.setFov({ fov });
   } catch (error) {
      logError('AFKCinematic', 'set fov failed', error);
   }
};

export function startAfk(player, state, cinematicScheduler) {
   state.isAfk = true;
   state.idleTicks = state.idleSecondsCache;
   state.anchor = cloneVec3(player.location);
   state.baseYaw = player.getRotation().y;
   state.sequence = buildSequence(state.baseYaw, hashString(player.id));
   state.sequenceIndex = Math.floor(Math.random() * state.sequence.length);
   state.shotTicks = 0;
   state.waveClock = Math.random() * Math.PI * 2;
   state.warningShown = false;

   player.onScreenDisplay.setHudVisibility(HudVisibility.Hide);
   player.camera.setCamera('minecraft:first_person', {
      easeOptions: { easeType: 'Linear', time: 0.2 },
   });
   safeSetFov(player, CONFIG.cinematicFov);

   cinematicScheduler.enqueue(player.id);
}

export function stopAfk(player, state, cinematicScheduler) {
   state.isAfk = false;
   state.idleTicks = 0;
   state.warningShown = false;

   cinematicScheduler.dequeue(player.id);

   player.onScreenDisplay.setHudVisibility(HudVisibility.Reset);
   safeCameraClear(player);
}

export function getCameraFrame(player, state) {
   const shot = state.sequence[state.sequenceIndex];
   const progress = shot.duration <= 0 ? 0 : state.shotTicks / shot.duration;
   const breath = Math.sin(state.waveClock + progress * Math.PI * 2);
   const drift = Math.cos(state.waveClock * CONFIG.swaySpeed + progress * Math.PI * 2);

   const desiredOff = framePool.desiredOff;
   rotateRelInto(desiredOff, shot.yaw, shot.distance, drift * shot.slide, shot.height + breath * shot.bob);

   const desired = framePool.desired;
   desired.x = state.anchor.x + desiredOff.x;
   desired.y = state.anchor.y + desiredOff.y;
   desired.z = state.anchor.z + desiredOff.z;

   const targetOff = framePool.targetOff;
   rotateRelInto(targetOff, state.baseYaw, shot.targetForward, shot.targetRight, shot.targetUp);

   const loc = player.location;
   const target = framePool.target;
   target.x = loc.x + targetOff.x;
   target.y = loc.y + targetOff.y;
   target.z = loc.z + targetOff.z;

   const position = pullCamera(player.dimension, target, desired, shot.height);
   const rotation = faceTargetInto(framePool.rotation, position, target);

   return { position, rotation };
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/block.js

```javascript
import { PASS_THROUGH_BLOCKS, CONFIG } from '../config.js';
import { dist3, lerp3Into } from '../utils/math.js';
import { blockCache, framePool } from './state.js';

let blockCacheTick = 0;

export function tickBlockCache() {
    if (++blockCacheTick >= CONFIG.blockCacheTTL) {
        blockCache.clear();
        blockCacheTick = 0;
    }
}

function getBlockTypeId(dimension, pos) {
    const x = Math.floor(pos.x);
    const y = Math.floor(pos.y);
    const z = Math.floor(pos.z);

    const key = `${dimension.id}:${x},${y},${z}`;
    const storedType = blockCache.get(key);
    if (storedType !== undefined) return storedType === '\0' ? undefined : storedType;

    if (blockCache.size >= CONFIG.blockCacheMax) {
        const iter = blockCache.keys();
        for (let i = 0; i < 64; i++) {
            const cacheKey = iter.next().value;
            if (cacheKey === undefined) break;
            blockCache.delete(cacheKey);
        }
    }

    const typeId = dimension.getBlock({ x, y, z })?.typeId;
    blockCache.set(key, typeId ?? '\0');
    return typeId;
}

function isPassable(dim, pos) {
    return PASS_THROUGH_BLOCKS.has(getBlockTypeId(dim, pos) ?? '');
}

function liftAbove(dim, pos, skipLift = false) {
    const lifted = framePool.lifted;
    lifted.x = pos.x;
    lifted.y = pos.y;
    lifted.z = pos.z;
    if (skipLift) return lifted;
    for (let i = 0; i < 6; i++) {
        if (isPassable(dim, lifted)) return lifted;
        lifted.y += 0.5;
    }
    return lifted;
}

export function pullCamera(dim, focus, desired, shotHeight = 0) {
    const travel = dist3(focus, desired);
    if (travel <= 0.001) return liftAbove(dim, desired, shotHeight > 5);

    const steps = Math.min(24, Math.max(2, Math.ceil(travel / CONFIG.collisionStep)));
    const safe = framePool.safe;
    safe.x = focus.x;
    safe.y = focus.y;
    safe.z = focus.z;
    const sample = framePool.sample;

    for (let i = 1; i <= steps; i++) {
        lerp3Into(sample, focus, desired, i / steps);
        if (!isPassable(dim, sample)) {
            const retreat = Math.min(1, CONFIG.collisionBuffer / travel);
            lerp3Into(sample, desired, safe, retreat);
            return liftAbove(dim, sample, shotHeight > 5);
        }
        safe.x = sample.x;
        safe.y = sample.y;
        safe.z = sample.z;
    }

    return liftAbove(dim, desired, shotHeight > 5);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/poller.js

```javascript
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { cloneVec3 } from '../utils/math.js';
import { pcheck } from './../../../shared/player.js';
import { startAfk, stopAfk } from './afk.js';
import { cinematicScheduler } from './scheduler.js';
import { playerStates } from './state.js';
import { ensureState, hasMoved, refreshBaseline } from './stateManager.js';

export function handleIdlePoller() {
   try {
      const players = Registry.getPlayers();

      for (const player of players) {
         if (!pcheck(player)) continue;

         const state = ensureState(player);

         if (state.isAfk) {
            if (hasMoved(player, state)) {
               stopAfk(player, state, cinematicScheduler);
               refreshBaseline(player, state);
               state.anchor = cloneVec3(player.location);
            }
            continue;
         }

         if (hasMoved(player, state)) {
            refreshBaseline(player, state);
            state.idleTicks = 0;
            state.warningShown = false;
            state.anchor = cloneVec3(player.location);
            continue;
         }

         state.idleTicks++;

         const idleTicksTarget = state.idleSecondsCache * 20;
         const warningTicksTarget = state.warningSecondsCache * 20;
         const remaining = idleTicksTarget - state.idleTicks;
         const remainingSeconds = Math.ceil(remaining / 20);

         if (!state.warningShown && remaining <= warningTicksTarget) {
            state.warningShown = true;
         }
         if (state.warningShown && remaining > 0) {
            cache.setActionBar(player.onScreenDisplay, `§eAFK Cinematic in §c${remainingSeconds}s`);
         }

         if (remaining <= 0) {
            startAfk(player, state, cinematicScheduler);
         }
      }
   } catch (error) {
      logError('AFKCinematic', 'handleIdlePoller', error);
   }
}

export function playerLeaveAfk(playerId) {
   try {
      if (!playerId) return;
      cinematicScheduler.dequeue(playerId);
      playerStates.delete(playerId);
   } catch (error) {
      logError('AFKCinematic', 'playerLeaveAfk', error);
   }
}

export function startCinematicNow(player) {
   try {
      if (!pcheck(player)) return;
      const state = ensureState(player);
      if (state.isAfk) {
         cache.sendMessage(player, '§7[AFK] Cinematic is already running.');
         return;
      }
      refreshBaseline(player, state);
      startAfk(player, state, cinematicScheduler);
   } catch (error) {
      logError('AFKCinematic', 'startCinematicNow', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/scheduler.js

```javascript
import { HudVisibility } from '@minecraft/server';
import { Registry } from '../../../events/registry.js';
import { CONFIG } from '../config.js';
import { getCameraFrame } from './afk.js';
import { tickBlockCache } from './block.js';
import { playerStates } from './state.js';
import { hasMoved, refreshBaseline } from './stateManager.js';
import { logError } from '../../../events/logger.js';
import { pcheck } from './../../../shared/player.js';

function getPlayerById(playerId) {
   try {
      return Registry.get(playerId)?.player;
   } catch {
      return undefined;
   }
}

function setCinematicCamera(player, position, rotation) {
   player.camera.setCamera('minecraft:free', {
      location: position,
      rotation: { x: rotation.pitch, y: rotation.yaw },
   });
}

class CinematicScheduler {
   constructor() {
      this._ids = [];
      this._cursor = 0;
   }

   enqueue(playerId) {
      if (!this._ids.includes(playerId)) {
         this._ids.push(playerId);
      }
   }

   dequeue(playerId) {
      const idx = this._ids.indexOf(playerId);
      if (idx === -1) return;
      this._ids.splice(idx, 1);
      if (this._cursor > idx) this._cursor--;
      if (this._cursor >= this._ids.length) this._cursor = 0;
   }

   tick() {
      if (this._ids.length === 0) return;

      tickBlockCache();

      const budget = Math.min(CONFIG.schedulerBudget, this._ids.length);
      const toRemove = [];

      for (let i = 0; i < budget; i++) {
         if (this._ids.length === 0) break;
         if (this._cursor >= this._ids.length) this._cursor = 0;

         const playerId = this._ids[this._cursor++];
         const player = getPlayerById(playerId);

         if (!pcheck(player)) {
            toRemove.push(playerId);
            continue;
         }

         const state = playerStates.get(playerId);
         if (!state?.isAfk) {
            toRemove.push(playerId);
            continue;
         }

         if (hasMoved(player, state)) {
            state.isAfk = false;

            player.camera.clear();
            player.onScreenDisplay.setHudVisibility(HudVisibility.Reset);
            refreshBaseline(player, state);
            toRemove.push(playerId);
            continue;
         }

         try {
            const { position: pos, rotation: rot } = getCameraFrame(player, state);
            setCinematicCamera(player, pos, rot);
         } catch (error) {
            logError('AFKCinematic', 'CinematicScheduler', error);
            toRemove.push(playerId);
            continue;
         }

         state.shotTicks++;
         const shot = state.sequence[state.sequenceIndex];
         if (state.shotTicks >= shot.duration) {
            let nextIndex;
            do {
               nextIndex = Math.floor(Math.random() * state.sequence.length);
            } while (state.sequence.length > 1 && nextIndex === state.sequenceIndex);
            state.sequenceIndex = nextIndex;
            state.shotTicks = 0;
            state.waveClock = Math.random() * Math.PI * 2;
         }
      }

      for (const playerId of toRemove) {
         this.dequeue(playerId);
      }
   }

}

export const cinematicScheduler = new CinematicScheduler();
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js

```javascript
export const playerStates = new Map();

export const blockCache = new Map();

export const framePool = {
    rotation: { pitch: 0, yaw: 0 },
    desired: { x: 0, y: 0, z: 0 },
    target: { x: 0, y: 0, z: 0 },
    desiredOff: { x: 0, y: 0, z: 0 },
    targetOff: { x: 0, y: 0, z: 0 },
    safe: { x: 0, y: 0, z: 0 },
    sample: { x: 0, y: 0, z: 0 },
    lifted: { x: 0, y: 0, z: 0 },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/stateManager.js

```javascript
import { CONFIG, SHOT_LIBRARY } from '../config.js';
import { cloneVec3, cloneVec2, angleDiff, normalizeYaw } from '../utils/math.js';
import { playerStates, blockCache } from './state.js';

export function ensureState(player) {
    let state = playerStates.get(player.id);
    if (state) return state;

    const loc = player.location;
    const rot = player.getRotation();

    state = {
        lastPosition: cloneVec3(loc),
        lastRotation: cloneVec2(rot),
        dimensionId: player.dimension.id,
        idleTicks: 0,
        idleSeconds: CONFIG.defaultIdleSeconds,
        idleSecondsCache: CONFIG.defaultIdleSeconds,
        warningSecondsCache: CONFIG.warningSeconds,
        warningShown: false,
        isAfk: false,
        anchor: cloneVec3(loc),
        baseYaw: rot.y,
        sequence: [],
        sequenceIndex: -1,
        shotTicks: 0,
        waveClock: Math.random() * Math.PI * 2,
    };

    playerStates.set(player.id, state);
    return state;
}

export function refreshBaseline(player, state) {
    const newDimId = player.dimension.id;
    if (newDimId !== state.dimensionId) {
        const prefix = state.dimensionId + ':';
        for (const key of blockCache.keys()) {
            if (key.startsWith(prefix)) blockCache.delete(key);
        }
    }

    state.lastPosition = cloneVec3(player.location);
    state.lastRotation = cloneVec2(player.getRotation());
    state.dimensionId = newDimId;
}

export function hasMoved(player, state) {
    if (player.dimension.id !== state.dimensionId) return true;
    const loc = player.location;
    const rot = player.getRotation();
    const tol = CONFIG.movementTolerance;

    return (
        Math.abs(loc.x - state.lastPosition.x) > tol ||
        Math.abs(loc.y - state.lastPosition.y) > tol ||
        Math.abs(loc.z - state.lastPosition.z) > tol ||
        angleDiff(rot.y, state.lastRotation.y) > CONFIG.rotationTolerance ||
        Math.abs(rot.x - state.lastRotation.x) > CONFIG.rotationTolerance
    );
}

export function buildSequence(baseYaw, seed) {
    return SHOT_LIBRARY.map((shot, i) => {
        const mirror = ((seed >> (i % 8)) & 1) === 1 ? -1 : 1;

        return {
            yaw: normalizeYaw(baseYaw + (shot.yawOffset || 0) * mirror),
            distance: shot.distance,
            height: shot.height,
            slide: shot.slide,
            bob: shot.bob,
            duration: shot.duration,
            targetUp: shot.targetUp,
            targetForward: shot.targetForward ?? 0,
            targetRight: (shot.targetRight ?? 0) * mirror,
        };
    });
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/utils/math.js

```javascript
export const cloneVec3 = (vec) => ({ x: vec.x, y: vec.y, z: vec.z });
export const cloneVec2 = (vec) => ({ x: vec.x, y: vec.y });

export const normalizeYaw = (yaw) => ((((yaw + 180) % 360) + 360) % 360) - 180;
export const angleDiff = (yawA, yawB) => Math.abs(normalizeYaw(yawA - yawB));

export const dist3 = (pointA, pointB) => {
    const dx = pointA.x - pointB.x;
    const dy = pointA.y - pointB.y;
    const dz = pointA.z - pointB.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

export const lerp3Into = (out, from, to, progress) => {
    out.x = from.x + (to.x - from.x) * progress;
    out.y = from.y + (to.y - from.y) * progress;
    out.z = from.z + (to.z - from.z) * progress;
    return out;
};

export const rotateRelInto = (out, yaw, fwd, right, up = 0) => {
    const radians = (yaw * Math.PI) / 180;
    out.x = -Math.sin(radians) * fwd + Math.cos(radians) * right;
    out.y = up;
    out.z = Math.cos(radians) * fwd + Math.sin(radians) * right;
    return out;
};

export const hashString = (text) => {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return hash;
};

export const faceTargetInto = (rot, from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const horiz = Math.max(0.001, Math.sqrt(dx * dx + dz * dz));
    rot.pitch = -((Math.atan2(dy, horiz) * 180) / Math.PI);
    rot.yaw = normalizeYaw(-((Math.atan2(dx, dz) * 180) / Math.PI));
    return rot;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/commands/ban-command.js

```javascript
import { CommandPermissionLevel, CustomCommandParamType } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { Config } from '../config.js';
import { banPlayer, getBanList, kickAndNotify, unbanPlayer } from '../core/ban.js';
import { formatRemaining } from '../utils/format.js';
import { cmdResult, getOrValidateDuration, requireAdmin, validateCommandTargets } from '../utils/validation.js';
import { pcheck } from './../../../shared/player.js';

const iterateTargets = (targets, fn) => {
   for (const target of targets) {
      if (pcheck(target)) fn(target);
   }
};

const registerAdminCommand = (init, options, handler) => {
   try {
      init.customCommandRegistry.registerCommand(options, (origin, ...args) => {
         try {
            const player = requireAdmin(origin);
            if (!player) {
               return cmdResult.failure('§cท่านไม่มีสิทธิ์การใช้งานคำสั่งดังกล่าว');
            }
            return handler(player, ...args);
         } catch (error) {
            logError('BanCommand', 'failed to execute ' + options.name, error);
            return cmdResult.failure('§cเกิดข้อผิดพลาดในการดำเนินงานของคำสั่ง');
         }
      });
   } catch (error) {
       logError('BanCommand', `Failed to register command ${options.name}: ${error instanceof Error ? error.message : String(error)}`);
   }
};

export const registerBanCommands = (init) => {
   // คำสั่งแบนผู้เล่น (Ban)
   registerAdminCommand(
      init,
      {
         name: 'addon:ban',
         description: 'แบนผู้เล่นออกจากเซิร์ฟเวอร์',
         permissionLevel: CommandPermissionLevel.Any,
         mandatoryParameters: [{ name: 'target', type: CustomCommandParamType.PlayerSelector }],
         optionalParameters: [
            { name: 'duration', type: CustomCommandParamType.String },
            { name: 'reason', type: CustomCommandParamType.String },
         ],
         cheatsRequired: true,
      },
      (player, targetPlayers, durationStr, reason) => {
         const validation = validateCommandTargets(targetPlayers, 'แบน');
         if (!validation.ok) return cmdResult.failure(validation.error);

         const finalReason = reason && String(reason).trim() !== '' ? String(reason) : 'ฝ่าฝืนกฎระเบียบของเซิร์ฟเวอร์';
         const durationResult = getOrValidateDuration(durationStr, Config.defaultDuration);

         if (!durationResult.ok) {
            return cmdResult.failure('§cรูปแบบเวลาไม่ถูกต้อง กรุณาใช้รูปแบบ เช่น 7d (วัน), 7h (ชั่วโมง), 30m (นาที) perm(ถาวร)');
         }

         iterateTargets(validation.targets, (target) => {
            banPlayer(target.name, String(finalReason), durationResult.seconds, player);
         });

         return cmdResult.success;
      },
   );

   // คำสั่งปลดแบนผู้เล่น (Unban)
   registerAdminCommand(
      init,
      {
         name: 'addon:unban',
         description: 'ปลดแบนผู้เล่นออกจากเซิร์ฟเวอร์',
         permissionLevel: CommandPermissionLevel.Any,
         mandatoryParameters: [{ name: 'target', type: CustomCommandParamType.String }],
         cheatsRequired: true,
      },
      (player, targetName) => {
         if (!targetName || typeof targetName !== 'string') {
            return cmdResult.failure('§cกรุณาระบุชื่อผู้เล่นที่ต้องการปลดแบน');
         }

         unbanPlayer(String(targetName), player);
         return cmdResult.success;
      },
   );

   // คำสั่งเชิญผู้เล่นออกจากเซิร์ฟเวอร์ (Kick)
   registerAdminCommand(
      init,
      {
         name: 'addon:kick',
         description: 'เชิญผู้เล่นออกจากเซิร์ฟเวอร์ (เตะ)',
         permissionLevel: CommandPermissionLevel.Any,
         mandatoryParameters: [{ name: 'target', type: CustomCommandParamType.PlayerSelector }],
         optionalParameters: [{ name: 'reason', type: CustomCommandParamType.String }],
         cheatsRequired: true,
      },
      (player, targetPlayers, reason) => {
         const validation = validateCommandTargets(targetPlayers, 'เตะ');
         if (!validation.ok) return cmdResult.failure(validation.error);

         const finalReason = reason && String(reason).trim() !== '' ? String(reason) : 'ถูกดำเนินการให้ออกจากเซิร์ฟเวอร์โดยผู้ดูแลระบบ';

         iterateTargets(validation.targets, (target) => {
            kickAndNotify(target, String(finalReason), player.name);
         });

         return cmdResult.success;
      },
   );

   // คำสั่งแสดงรายชื่อผู้เล่นที่ถูกแบน (Banlist)
   registerAdminCommand(
      init,
      {
         name: 'addon:banlist',
         description: 'แสดงรายชื่อผู้เล่นที่ถูกแบน',
         permissionLevel: CommandPermissionLevel.Any,
         optionalParameters: [],
         cheatsRequired: false,
      },
      (player) => {
         if (!pcheck(player)) return cmdResult.success;
         const bans = getBanList();
         if (bans.length === 0) {
            cache.sendMessage(player, `${'§7'}[!] ไม่พบข้อมูลผู้เล่นที่ถูกแบน`);
            return cmdResult.success;
         }

         cache.sendMessage(player, `§6===== รายชื่อผู้ถูกแบน (${bans.length}) =====`);
         for (const ban of bans) {
            const remaining = ban.duration === 0 ? '§cถาวร' : `§e${formatRemaining(ban.expiresAt)}`;
            cache.sendMessage(player, `§7- §f${ban.name} §7| สาเหตุ: §f${ban.reason} §7| ระยะเวลาที่เหลือ: ${remaining} §7| ดำเนินการโดย: §f${ban.bannedBy}`);
         }

         return cmdResult.success;
      },
   );
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/config.js

```javascript
export const banReasons = ['Cheating / Hacking', 'Griefing', 'Harassment', 'Spamming', 'Exploiting Bugs', 'Inappropriate Build', 'Alt Account', 'Scamming', 'Combat Logging', 'Other'];

export const kickReasons = ['Server Restart', 'Lag / Performance', 'Inappropriate Behavior', 'AFK Too Long', 'Other'];

export const Config = {
   dbKey: 'BAN_DATA',
   adminTag: 'admin',
   defaultDuration: 3 * 3600,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/ban.js

```javascript
import { system } from '@minecraft/server';
import { kickPlayer } from '@minecraft/server-admin';
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { Config } from '../config.js';
import { formatDate, formatDuration, formatRemaining } from '../utils/format.js';
import { BanDatabase } from './database.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from './../../../shared/player.js';
import { nowUnix } from '../../../shared/datetime.js';

// ส่งเตะผู้เล่น
const execKick = (player, reason) => {
   try {
      if (!pcheck(player)) return false;

      system.run(() => {
         if (!pcheck(player)) return;
         kickPlayer(player, reason);
      });
      return true;
   } catch (error) {
      logError('Ban', 'kickPlayer failed for ' + (player?.name || 'unknown'), error);
      return false;
   }
};

const buildBanMessage = (entry) => {
   const lines = [`§4คุณถูกแบนจากเซิร์ฟเวอร์!`, `§7==============================`, `§cสาเหตุ: §f${entry.reason}`];

   if (entry.duration === 0) {
      lines.push(`§cระยะเวลา: §fถาวร`);
   } else {
      lines.push(`§cระยะเวลา: §f${formatDuration(entry.duration)}`);
      lines.push(`§cสิ้นสุดวันที่: §f${formatDate(entry.expiresAt)}`);
      lines.push(`§cระยะเวลาที่เหลือ: §f${formatRemaining(entry.expiresAt)}`);
   }

   lines.push(`§cดำเนินการโดย: §f${entry.bannedBy}`, `§cวันเวลาที่ดำเนินการ: §f${formatDate(entry.bannedAt)}`, `§7==============================`);

   return lines.join('\n');
};

export const kickAndNotify = (player, reason, adminName) => {
   try {
      if (!pcheck(player)) return false;

      cache.sendMessage(player, `§4คุณถูกเชิญออกจากเซิร์ฟเวอร์`);
      cache.sendMessage(player, `§cสาเหตุ: §f${reason}`);
      cache.sendMessage(player, `§cดำเนินการโดย: §f${adminName}`);

      return execKick(player, reason);
   } catch (error) {
      logError('Ban', 'kickPlayer error', error);
      return false;
   }
};

export const banPlayer = (name, reason, duration, adminPlayer) => {
   try {
      if (!pcheck(adminPlayer)) return { ok: false, message: 'Invalid admin' };

      if (adminPlayer.name === name) {
         return {
            ok: false,
            message: `§c[x] ไม่สามารถแบนตัวเองได้`,
         };
      }

      for (const target of Registry.getPlayers()) {
         if (target.name === name && target.hasTag(Config.adminTag)) {
            return {
               ok: false,
               message: `§c[x] ไม่สามารถแบนผู้ดูแลระบบได้`,
            };
         }
      }

      const existing = BanDatabase.get(name);
      if (existing) {
         const stillBanned = existing.duration === 0 || existing.expiresAt > nowUnix();
         if (stillBanned) {
            return {
               ok: false,
               message: `§c[x] ผู้เล่น ${name} ถูกแบนอยู่แล้วในระบบ`,
            };
         }
      }

      BanDatabase.add(name, reason, duration, adminPlayer.name);
      cache.sendMessage(adminPlayer, `${'§a'}[/] แบนผู้เล่น ${name} เสร็จสิ้น`);

      for (const target of cache.getPlayers()) {
         if (target.name === name && pcheck(target)) {
            const entry = BanDatabase.get(name);
            cache.sendMessage(target, buildBanMessage(entry));
            execKick(target, reason);
            break;
         }
      }

      return { ok: true };
   } catch (error) {
      logError('Ban', 'banPlayer error', error);
      return {
         ok: false,
         message: `§c[x] เกิดข้อผิดพลาดในการดำเนินการแบนผู้เล่น`,
      };
   }
};

export const unbanPlayer = (name, adminPlayer) => {
   try {
      if (!pcheck(adminPlayer)) return { ok: false, message: 'Invalid admin' };

      const existing = BanDatabase.get(name);
      if (!existing) {
         return {
            ok: false,
            message: `§c[x] ไม่พบประวัติการแบนของ ${name}`,
         };
      }

      BanDatabase.remove(name);
      cache.sendMessage(adminPlayer, `§a[/] ปลดแบนผู้เล่น ${name} เสร็จสิ้น`);
      return { ok: true };
   } catch (error) {
      logError('Ban', 'unbanPlayer error', error);
      return {
         ok: false,
         message: `§c[x] เกิดข้อผิดพลาดในการปลดแบนผู้เล่น`,
      };
   }
};

export const checkBanOnJoin = (player) => {
   try {
      const entry = BanDatabase.get(player.name);
      if (!entry) return false;

      const now = nowUnix();
      if (entry.duration !== 0 && entry.expiresAt <= now) {
         BanDatabase.remove(player.name);
         return false;
      }

      cache.sendMessage(player, buildBanMessage(entry));
      execKick(player, entry.reason);
      return true;
   } catch (error) {
      logError('Ban', 'checkBanOnJoin error', error);
      return false;
   }
};

export const getBanList = () => {
   return BanDatabase.getAll();
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/database.js

```javascript
import { world } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { nowUnix } from '../../../shared/datetime.js';
import { Config } from '../config.js';
import { BanState } from './state.js';

export class BanDatabase {
   static load() {
      try {
         const raw = world.getDynamicProperty(Config.dbKey);
         if (!raw) return {};
         const parsed = JSON.parse(raw);
         if (typeof parsed !== 'object' || parsed === null) return {};

         const now = nowUnix();
         const cleanData = {};

         for (const [name, entry] of Object.entries(parsed)) {
            if (entry.duration === 0 || entry.expiresAt > now) {
               cleanData[name] = entry;
            }
         }

         if (Object.keys(cleanData).length !== Object.keys(parsed).length) {
            world.setDynamicProperty(Config.dbKey, JSON.stringify(cleanData));
         }

         BanState.rebuildCache(cleanData);
         return cleanData;
      } catch (error) {
         logError('BanDB', 'Load error', error);
         return {};
      }
   }

   static save(data) {
      try {
         world.setDynamicProperty(Config.dbKey, JSON.stringify(data));
      } catch (error) {
         logError('BanDB', 'Save error', error);
      }
   }

   static add(name, reason, duration, adminName) {
      const data = this.load();
      const now = nowUnix();
      data[name] = {
         reason,
         duration,
         bannedAt: now,
         expiresAt: duration === 0 ? 0 : now + duration,
         bannedBy: adminName,
      };
      this.save(data);
   }

   static remove(name) {
      const data = this.load();

      if (!data[name]) return false;
      delete data[name];
      this.save(data);

      return true;
   }

   static get(name) {
      const data = this.load();
      return data[name] ?? null;
   }

   static getAll() {
      this.load();
      return BanState.getAllBans();
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/events.js

```javascript
import { system } from '@minecraft/server';
import { checkBanOnJoin } from './ban.js';
import { logError } from '../../../events/logger.js';
import { pcheck } from './../../../shared/player.js';

export const onPlayerJoinCheckBan = (event) => {
   try {
      const player = event.player;
      if (!pcheck(player)) return;

      system.run(() => {
         try {
            if (!pcheck(player)) return;
            checkBanOnJoin(player);
         } catch (error) {
            logError('BanEvents', `join check error for ${player.name}`, error);
         }
      });
   } catch (error) {
      logError('BanEvents', 'onPlayerJoinCheckBan error', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/state.js

```javascript
import { nowUnix } from '../../../shared/datetime.js';

const _banCache = new Map();

export const BanState = {
   rebuildCache(data) {
      _banCache.clear();
      const now = nowUnix();
      for (const [name, entry] of Object.entries(data)) {
         if (entry.duration === 0 || entry.expiresAt > now) {
            _banCache.set(name, entry);
         }
      }
   },

   getAllBans() {
      return Array.from(_banCache.entries()).map(([name, entry]) => ({
         name,
         ...entry,
      }));
   },

};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/ui/menu.js

```javascript
import { ActionFormData, MessageFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { banReasons, kickReasons } from '../config.js';
import { banPlayer, getBanList, kickAndNotify, unbanPlayer } from '../core/ban.js';
import { formatDate, formatRemaining } from '../utils/format.js';
import { isAdmin, validateDuration, validatePlayerName } from '../utils/validation.js';
import { pcheck } from './../../../shared/player.js';

const uiLockSet = new Set();

// ตรวจสอบการยกเลิกฟอร์มหรือสถานะผู้เล่น
const formGuard = async (form, player) => {
   const response = await form.show(player);

   if (response.canceled) return null;
   if (!pcheck(player)) return null;
   return response;
};

// ดึงดัชนีแบบปลอดภัยจากแบบฟอร์ม
const getFormIndex = (formValues, index) => {
   const val = formValues[index];
   return typeof val === 'number' ? val : -1;
};

// สร้างข้อความเหตุผลโดยรวมค่าจาก Dropdown และ Text Field
const buildReason = (formValues, reasonIndex, extraIndex, presets) => {
   const idx = getFormIndex(formValues, reasonIndex);
   let reason = '';

   if (idx >= 0 && idx < presets.length) reason = presets[idx];
   const extra = String(formValues[extraIndex] ?? '').trim();

   if (extra) reason += `: ${extra}`;
   return reason;
};

// ครอบฟังก์ชันของฟอร์มด้วย try/catch และการบันทึกข้อผิดพลาด
const withFormError = (name, handler) => async (player) => {
   try {
      await handler(player);
   } catch (error) {
      cache.sendMessage(player, `[x] เกิดข้อผิดพลาดในการดำเนินงาน`);
      logError('Ban', name + ' error', error);
   }
};

const buildBanlistBody = () => {
   const bans = getBanList();
   if (bans.length === 0) return '§7ไม่มีรายชื่อผู้เล่นที่ถูกแบนในระบบ';

   const lines = bans.map((ban, i) => {
      const remaining = ban.duration === 0 ? '§cถาวร' : `§e${formatRemaining(ban.expiresAt)}`;
      return `§7${i + 1}. §f${ban.name}\n   §7สาเหตุ: §f${ban.reason}\n   §7ระยะเวลาที่เหลือ: ${remaining}\n   §7ดำเนินการโดย: §f${ban.bannedBy} §7(${formatDate(ban.bannedAt)})`;
   });

   return lines.join('\n§7------------------------------\n');
};

export const openBanMenu = async (arg) => {
   const player = arg?.source ?? arg;
   if (!pcheck(player)) return;
   if (uiLockSet.has(player.name)) return cache.sendMessage(player, `[x] กรุณารอสักครู่ขณะระบบกำลังประมวลผล`);
   uiLockSet.add(player.name);

   try {
      cache.playSound(player, 'trial_spawner.charge_activate');
      const admin = isAdmin(player);

      const form = new ActionFormData();
      form.title('Ban | จัดการผู้เล่น');
      form.body('               จัดการผู้เล่นสำหรับผู้ดูแลระบบ');
      form.divider();

      if (admin) {
         form.button('แบนผู้เล่น', 'textures/ui/sidebar_icons/squaredonut');
         form.button('ปลดแบนผู้เล่น', 'textures/ui/sidebar_icons/promotag');
         form.button('เตะผู้เล่น', 'textures/ui/icons/icon_multiplayer');
      }
      form.button('รายชื่อผู้เล่นที่ถูกแบน', 'textures/ui/sidebar_icons/wish_list');
      form.label('                @Sleeplite 2026');
      const response = await formGuard(form, player);
      if (!response) return;
      const selection = response.selection;

      if (admin && selection === 0) await showBanForm(player);
      else if (admin && selection === 1) await showUnbanForm(player);
      else if (admin && selection === 2) await showKickForm(player);
      else await showBanlist(player);
   } catch (error) {
      cache.playSound(player, 'block.false_permissions');
      cache.sendMessage(player, `[x] เกิดข้อผิดพลาดในการเปิดเมนู`);
      logError('Ban', 'openMenu error', error);
   } finally {
      uiLockSet.delete(player.name);
   }
};

const showBanForm = withFormError('showBanForm', async (adminPlayer) => {
   const onlinePlayers = Registry.getPlayers().filter((p) => !isAdmin(p));
   const playerNames = onlinePlayers.map((p) => p.name);

   const form = new ModalFormData();
   form.title('แบนผู้เล่น');

   if (playerNames.length > 0) {
      form.dropdown('เลือกรายชื่อผู้เล่นออนไลน์', playerNames, {
         defaultValueIndex: 0,
      });
   }
   form.textField('หรือระบุชื่อผู้เล่นด้วยตนเอง', 'พิมพ์ชื่อผู้เล่นที่นี่');
   form.textField('ระยะเวลาแบน (ตัวอย่างเช่น 7d, 7h, 30m, 30s หรือ perm สำหรับถาวร)', '7h');
   form.dropdown('ระบุสาเหตุ', banReasons, { defaultValueIndex: 0 });
   form.textField('รายละเอียดเพิ่มเติม (ถ้ามี)', '');

   const response = await formGuard(form, adminPlayer);
   if (!response) return;

   let targetName = '';
   let offset = 0;

   if (playerNames.length > 0) {
      const selectedIndex = getFormIndex(response.formValues, 0);
      if (selectedIndex >= 0 && selectedIndex < playerNames.length) {
         targetName = playerNames[selectedIndex];
      }
      offset = 1;
   }

   const manualName = response.formValues[offset];
   if (!targetName && manualName) {
      targetName = String(manualName).trim();
   }

   if (!targetName || !validatePlayerName(targetName)) {
      cache.playSound(adminPlayer, 'block.false_permissions');
      return cache.sendMessage(adminPlayer, `[x] รูปแบบชื่อผู้เล่นไม่ถูกต้อง`);
   }

   const durationStr = String(response.formValues[offset + 1] ?? 'perm');
   const durationResult = validateDuration(durationStr);

   if (!durationResult.ok) {
      cache.playSound(adminPlayer, 'block.false_permissions');
      return cache.sendMessage(adminPlayer, `[x] รูปแบบเวลาไม่ถูกต้อง กรุณาใช้รูปแบบ เช่น 7d (วัน), 7h (ชั่วโมง), 30m (นาที) หรือ perm (ถาวร)`);
   }

   const reason = buildReason(response.formValues, offset + 2, offset + 3, banReasons);

   banPlayer(targetName, reason, durationResult.seconds, adminPlayer);
});

const showUnbanForm = withFormError('showUnbanForm', async (adminPlayer) => {
   const bans = getBanList();
   if (bans.length === 0) {
      return cache.sendMessage(adminPlayer, `[x] ไม่พบรายชื่อผู้เล่นที่ถูกแบนในขณะนี้`);
   }
   const banNames = bans.map((b) => `${b.name} (${b.reason})`);

   const form = new ModalFormData();
   form.title('ปลดแบนผู้เล่น');
   form.dropdown('เลือกรายชื่อผู้เล่นที่ต้องการปลดแบน', banNames, {
      defaultValueIndex: 0,
   });

   const response = await formGuard(form, adminPlayer);
   if (!response) return;

   const index = getFormIndex(response.formValues, 0);
   if (index < 0 || index >= bans.length) return;

   const selected = bans[index];
   const confirm = new MessageFormData();
   confirm.title('ยืนยันการปลดแบน');
   confirm.body(`§7คุณต้องการปลดแบนผู้เล่น\n§f${selected.name} §7หรือไม่?\n\n§7สาเหตุ: §f${selected.reason}\n§7ดำเนินการโดย: §f${selected.bannedBy}`);
   confirm.button1('ตกลง');
   confirm.button2('ยกเลิก');

   const confirmResponse = await confirm.show(adminPlayer);
   if (confirmResponse.canceled || confirmResponse.selection !== 0) {
      cache.playSound(adminPlayer, 'random.break');
      return;
   }

   unbanPlayer(selected.name, adminPlayer);
});

const showKickForm = withFormError('showKickForm', async (adminPlayer) => {
   const allPlayers = Registry.getPlayers();
   const otherPlayers = allPlayers.filter((p) => p.name !== adminPlayer.name && !isAdmin(p));
   const playerNames = otherPlayers.map((p) => p.name);

   if (playerNames.length === 0) {
      return cache.sendMessage(adminPlayer, `[x] ไม่พบผู้เล่นอื่นในเซิร์ฟเวอร์ขณะนี้`);
   }

   const form = new ModalFormData();
   form.title('เชิญผู้เล่นออกจากเซิร์ฟเวอร์');
   form.dropdown('เลือกรายชื่อผู้เล่น', playerNames, { defaultValueIndex: 0 });
   form.dropdown('เลือกเหตุผลการเชิญออก', kickReasons, {
      defaultValueIndex: 0,
   });
   form.textField('รายละเอียดเพิ่มเติม (ถ้ามี)', '');

   const response = await formGuard(form, adminPlayer);
   if (!response) return;

   const playerIndex = getFormIndex(response.formValues, 0);
   if (playerIndex < 0 || playerIndex >= playerNames.length) return;

   const targetName = playerNames[playerIndex];
   const reason = buildReason(response.formValues, 1, 2, kickReasons);

   for (const target of cache.getPlayers()) {
      if (target.name === targetName && pcheck(target)) {
         kickAndNotify(target, reason, adminPlayer.name);
         return;
      }
   }

   cache.sendMessage(adminPlayer, `§c[x] ไม่พบผู้เล่นชื่อ ${targetName} ในเซิร์ฟเวอร์`);
});

const showBanlist = async (player) => {
   const form = new ActionFormData();

   form.title('รายชื่อผู้ที่ถูกแบน');
   form.body(buildBanlistBody());
   form.button('ปิด');

   const response = await formGuard(form, player);
   if (!response) return;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/utils/format.js

```javascript
import { nowUnix, formatThaiDateTime } from '../../../shared/datetime.js';

export const formatDuration = (seconds) => {
   if (seconds <= 0) return 'ถาวร';
   const days = Math.floor(seconds / 86400);
   const hours = Math.floor((seconds % 86400) / 3600);
   const minutes = Math.floor((seconds % 3600) / 60);
   const secs = seconds % 60;

   const parts = [];
   if (days > 0) parts.push(`${days} วัน`);
   if (hours > 0) parts.push(`${hours} ชั่วโมง`);
   if (minutes > 0) parts.push(`${minutes} นาที`);
   if (secs > 0 || parts.length === 0) parts.push(`${secs} วินาที`);

   return parts.join(' ');
};

export const formatRemaining = (expiresAt) => {
   const remaining = expiresAt - nowUnix();
   if (remaining <= 0) return 'หมดอายุ';
   return formatDuration(remaining);
};

export const formatDate = (timestamp) => formatThaiDateTime(timestamp);
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/utils/validation.js

```javascript
import { CustomCommandStatus } from '@minecraft/server';
import { Config } from '../config.js';
import { pcheck } from './../../../shared/player.js';

// ตรวจสอบว่าผู้เล่นเป็นผู้ดูแลระบบ (Admin) หรือไม่
export const isAdmin = (player) => {
   return player?.hasTag?.(Config.adminTag) ?? false;
};

const requirePlayer = (origin) => {
   const player = origin?.sourceEntity;
   return pcheck(player) ? player : null;
};

// ตรวจสอบและคืนค่าผู้ดูแลระบบ (Admin)
export const requireAdmin = (origin) => {
   const player = requirePlayer(origin);
   if (!player) return null;
   return isAdmin(player) ? player : null;
};

const requireValidTargets = (targetPlayers) => {
   if (!Array.isArray(targetPlayers) || targetPlayers.length === 0) return null;
   const valid = targetPlayers.filter((p) => pcheck(p));
   return valid.length > 0 ? valid : null;
};

const findAdminTarget = (targetPlayers) => {
   for (const target of targetPlayers) {
      if (pcheck(target) && isAdmin(target)) return target;
   }
   return null;
};

// สร้างผลลัพธ์การตอบกลับคำสั่ง
export const cmdResult = {
   success: { status: CustomCommandStatus.Success },
   failure: (msg) => ({ status: CustomCommandStatus.Failure, message: msg }),
};

// ตรวจสอบความถูกต้องของระยะเวลา
export const validateDuration = (input) => {
   if (typeof input !== 'string') return { ok: false };
   const trimmed = input.trim().toLowerCase();

   if (trimmed === 'perm' || trimmed === 'permanent' || trimmed === '0') {
      return { ok: true, seconds: 0 };
   }

   const match = trimmed.match(/^(\d+)\s*(s|m|h|d|w|mo|y)?$/);
   if (!match) return { ok: false };

   const value = parseInt(match[1], 10);
   if (isNaN(value) || value <= 0) return { ok: false };

   const unit = match[2] || 's';
   const multipliers = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
      w: 604800,
      mo: 2592000,
      y: 31536000,
   };

   const seconds = value * (multipliers[unit] || 1);

   return { ok: true, seconds };
};

// ตรวจสอบความถูกต้องของชื่อผู้เล่น
export const validatePlayerName = (name) => {
   if (!name || typeof name !== 'string') return false;
   const trimmed = name.trim();

   if (trimmed.length < 3 || trimmed.length > 16) return false;
   return /^[a-zA-Z0-9_ ]+$/.test(trimmed);
};

// ตรวจสอบผู้เล่นเป้าหมายสำหรับคำสั่ง Admin
export const validateCommandTargets = (targetPlayers, actionName) => {
   const targets = requireValidTargets(targetPlayers);
   if (!targets) {
      return { ok: false, error: '§cไม่พบผู้เล่นเป้าหมายในระบบ' };
   }
   if (findAdminTarget(targetPlayers)) {
      return {
         ok: false,
         error: `§cไม่สามารถดำเนินการ${actionName}กับผู้ดูแลระบบได้`,
      };
   }
   return { ok: true, targets };
};

// วิเคราะห์ระยะเวลาการแบนและใช้ค่าเริ่มต้นหากไม่มีการระบุ
export const getOrValidateDuration = (durationStr, defaultSecs) => {
   if (
      durationStr === undefined ||
      durationStr === null ||
      String(durationStr).trim() === ''
   ) {
      return { ok: true, seconds: defaultSecs };
   }

   return validateDuration(String(durationStr));
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/database.js

```javascript
const biomeIdList = {
  "minecraft:the_end": "§dThe End",
  "minecraft:overworld": "§aOverworld",
  "minecraft:nether": "§cThe Nether",

  "minecraft:ocean": "Ocean",
  "minecraft:legacy_frozen_ocean": "Legacy Frozen Ocean",
  "minecraft:deep_ocean": "Deep Ocean",
  "minecraft:frozen_ocean": "Frozen Ocean",
  "minecraft:deep_frozen_ocean": "Deep Frozen Ocean",
  "minecraft:cold_ocean": "Cold Ocean",
  "minecraft:deep_cold_ocean": "Deep Cold Ocean",
  "minecraft:lukewarm_ocean": "Lukewarm Ocean",
  "minecraft:deep_lukewarm_ocean": "Deep Lukewarm Ocean",
  "minecraft:warm_ocean": "Warm Ocean",
  "minecraft:deep_warm_ocean": "Deep Warm Ocean",
  "minecraft:river": "River",
  "minecraft:frozen_river": "Frozen River",
  "minecraft:beach": "Beach",
  "minecraft:stone_beach": "Stony Shore",
  "minecraft:cold_beach": "Snowy Beach",
  "minecraft:forest": "Forest",
  "minecraft:forest_hills": "Wooded Hills",
  "minecraft:flower_forest": "Flower Forest",
  "minecraft:birch_forest": "Birch Forest",
  "minecraft:birch_forest_hills": "Birch Forest Hills",
  "minecraft:birch_forest_mutated": "Old Growth Birch Forest",
  "minecraft:birch_forest_hills_mutated": "Tall Birch Hills",
  "minecraft:roofed_forest": "Dark Forest",
  "minecraft:roofed_forest_mutated": "Dark Forest Hills",
  "minecraft:pale_garden": "Pale Garden",
  "minecraft:jungle": "Jungle",
  "minecraft:jungle_hills": "Jungle Hills",
  "minecraft:jungle_mutated": "Modified Jungle",
  "minecraft:jungle_edge": "Sparse Jungle",
  "minecraft:jungle_edge_mutated": "Modified Jungle Edge",
  "minecraft:bamboo_jungle": "Bamboo Jungle",
  "minecraft:bamboo_jungle_hills": "Bamboo Jungle Hills",
  "minecraft:taiga": "Taiga",
  "minecraft:taiga_hills": "Taiga Hills",
  "minecraft:taiga_mutated": "Taiga Mountains",
  "minecraft:cold_taiga": "Snowy Taiga",
  "minecraft:cold_taiga_hills": "Snowy Taiga Hills",
  "minecraft:cold_taiga_mutated": "Snowy Taiga Mountains",
  "minecraft:mega_taiga": "Old Growth Pine Taiga",
  "minecraft:mega_taiga_hills": "Giant Tree Taiga Hills",
  "minecraft:redwood_taiga_mutated": "Old Growth Spruce Taiga",
  "minecraft:redwood_taiga_hills_mutated": "Giant Spruce Taiga Hills",
  "minecraft:mushroom_island": "Mushroom Fields",
  "minecraft:mushroom_island_shore": "Mushroom Field Shore",
  "minecraft:swampland": "Swamp",
  "minecraft:swampland_mutated": "Swamp Hills",
  "minecraft:mangrove_swamp": "Mangrove Swamp",
  "minecraft:savanna": "Savanna",
  "minecraft:savanna_plateau": "Savanna Plateau",
  "minecraft:savanna_mutated": "Windswept Savanna",
  "minecraft:savanna_plateau_mutated": "Shattered Savanna Plateau",
  "minecraft:plains": "Plains",
  "minecraft:sunflower_plains": "Sunflower Plains",
  "minecraft:desert": "Desert",
  "minecraft:desert_hills": "Desert Hills",
  "minecraft:desert_mutated": "Desert Lakes",
  "minecraft:ice_plains": "Snowy Plains",
  "minecraft:ice_mountains": "Snowy Mountains",
  "minecraft:ice_plains_spikes": "Ice Spikes",
  "minecraft:extreme_hills": "Windswept Hills",
  "minecraft:extreme_hills_plus_trees": "Windswept Forest",
  "minecraft:extreme_hills_mutated": "Windswept Gravelly Hills",
  "minecraft:extreme_hills_plus_trees_mutated": "Modified Gravelly Mountains",
  "minecraft:extreme_hills_edge": "Mountain Edge",
  "minecraft:mesa": "Badlands",
  "minecraft:mesa_plateau": "Badlands Plateau",
  "minecraft:mesa_plateau_mutated": "Modified Badlands Plateau",
  "minecraft:mesa_plateau_stone": "Wooded Badlands",
  "minecraft:mesa_plateau_stone_mutated": "Modified Wooded Badlands Plateau",
  "minecraft:mesa_bryce": "Eroded Badlands",
  "minecraft:meadow": "Meadow",
  "minecraft:cherry_grove": "Cherry Grove",
  "minecraft:grove": "Grove",
  "minecraft:snowy_slopes": "Snowy Slopes",
  "minecraft:jagged_peaks": "Jagged Peaks",
  "minecraft:frozen_peaks": "Frozen Peaks",
  "minecraft:stony_peaks": "Stony Peaks",
  "minecraft:lush_caves": "Lush Caves",
  "minecraft:dripstone_caves": "Dripstone Caves",
  "minecraft:deep_dark": "Deep Dark",
  "minecraft:hell": "Nether Wastes",
  "minecraft:crimson_forest": "Crimson Forest",
  "minecraft:warped_forest": "Warped Forest",
  "minecraft:soulsand_valley": "Soul Sand Valley",
  "minecraft:basalt_deltas": "Basalt Deltas",
};

const EXCLUDED_BIOMES = new Set(["minecraft:the_end"]);
const Colors = {
  gold: "§6",
  white: "§f",
};

export { biomeIdList, EXCLUDED_BIOMES, Colors };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/functions.js

```javascript
import { logError } from '../../events/logger.js';
import { pcheck } from './../../shared/player.js';
import { biomeIdList, EXCLUDED_BIOMES } from './database.js';

const formatIdName = (id) => {
   if (!id) return 'Unknown';

   return id
      .split(':')
      .pop()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getBiomeIdAtLocation = (player) => {
   if (!pcheck(player)) return null;

   try {
      return player.dimension.getBiome(player.location)?.id ?? null;
   } catch (error) {
      logError('BiomeType', 'getBiomeIdAtLocation', error);
      return null;
   }
};

const getBiomeName = (biomeId) => {
   if (!biomeId || EXCLUDED_BIOMES.has(biomeId)) {
      return null;
   }

   return biomeIdList[biomeId] ?? formatIdName(biomeId);
};

const getDimensionName = (dimensionId) => {
   return biomeIdList[dimensionId] ?? formatIdName(dimensionId);
};

export { getBiomeIdAtLocation, getBiomeName, getDimensionName };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/biometype/system.js

```javascript
import { system } from '@minecraft/server';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck, pisPlayer } from './../../shared/player.js';
import { Colors } from './database.js';
import { getBiomeIdAtLocation, getBiomeName, getDimensionName } from './functions.js';

function handlePlayerDimensionChange(event) {
   const player = event.player;
   if (!pisPlayer(player)) return;

   const dimensionId = player.dimension.id;
   const dimensionName = getDimensionName(dimensionId);
   const biomeId = getBiomeIdAtLocation(player);
   const biomeName = getBiomeName(biomeId) || '';

   system.runTimeout(() => {
      if (!pcheck(player)) return;

      const options = {
         stayDuration: 150,
         fadeInDuration: 10,
         fadeOutDuration: 80,
      };

      if (biomeName) {
         options.subtitle = `${Colors.white}${biomeName}`;
      }

      try {
         cache.setTitle(player.onScreenDisplay, `${Colors.gold}${dimensionName}`, options);
      } catch (error) {
         logError('BiomeType', 'handlePlayerDimensionChange', error);
      }
   }, 60);
}

export { handlePlayerDimensionChange };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/cam/ui.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';

export function showCamMenu(event) {
   const player = event.source;
   if (!player) return;

   cache.playSound(player, 'ui.hardcore_enable');

   const form = new ActionFormData();
   form.title('FreeCam | มุมกล้องอิสระ');
   form.header('     Camera Mode');
   form.header('     Coming soon');
   form.divider();
   form.label('                @Sleeplite 2026');
   form.show(player).catch((error) => logError('Cam', 'showCamMenu', error));
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/config.js

```javascript
import { CommandPermissionLevel } from '@minecraft/server';

export const LOG_TAG = 'CustomCommands';

export const COMMAND = {
   name: 'addon:server',
   description: '§7Quick Server - เข้าร่วมเซิร์ฟเวอร์อื่นๆ',
   permissionLevel: CommandPermissionLevel.Any,
};

export const DEFAULT_ICON = 'textures/items/xbox4';

export const UI_TITLES = {
   serverMenu: 'เลือกเซิร์ฟเวอร์',
   customInput: 'กรอกเซิร์ฟเวอร์',
   confirm: 'ยืนยันการเชื่อมต่อ',
};

export const UI_BUTTONS = {
   customIp: 'กรอก IP ด้วยตัวเอง',
   confirm: 'ตกลง',
   back: 'กลับ',
};

export const UI_TEXT = {
   ipLabel: 'IP Address:',
   ipPlaceholder: 'เช่น 192.168.0.1 หรือ zeqa.net',
   portLabel: 'Port Number:',
   portPlaceholder: 'เช่น 19132',
   confirmBody: (serverName, ipAddress, portNumber) =>
      `§7ชื่อเซิร์ฟเวอร์: ${serverName}\nIP Address: ${ipAddress}\n§7Port Number: ${portNumber}`,
   customServerLabel: 'เซิร์ฟเวอร์ที่กำหนดเอง',
};

export const MESSAGES = {
   INVALID_IP: '§c[x] IP หรือ Port ไม่ถูกต้อง โปรดลองอีกครั้ง',
   TRANSFER_START: (ip, port) => `§a[/] กำลังย้ายคุณไปยัง ${ip}:${port}...`,
   TRANSFER_FAIL: '§c[x] ไม่สามารถย้ายผู้เล่นได้ อาจเกิดจากข้อจำกัดของเครือข่าย',
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/Register.js

```javascript
import { system, CustomCommandStatus } from '@minecraft/server';
import { pcheck, pisPlayer } from './../../shared/player.js';
import { showServerMenu } from './Transfer.js';
import { COMMAND } from './config.js';

const quickServersCommand = (origin) => {
   const player = origin.sourceEntity;

   if (!pisPlayer(player)) {
      return { status: CustomCommandStatus.Failure };
   }

   system.run(() => {
      if (pcheck(player)) showServerMenu(player);
   });

   return { status: CustomCommandStatus.Success };
};

export function registerCommands(init) {
   init.customCommandRegistry.registerCommand(
      {
         name: COMMAND.name,
         description: COMMAND.description,
         permissionLevel: COMMAND.permissionLevel,
      },
      quickServersCommand,
   );
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/Source.js

```javascript
export const SERVER_LIST = [
   {
      displayName: 'The Hive',
      ipAddress: 'geo.hivebedrock.network',
      portNumber: 19132,
      iconTexture: 'textures/items/4',
   },
   {
      displayName: 'Zeqa',
      ipAddress: 'zeqa.net',
      portNumber: 19132,
      iconTexture: 'textures/items/5',
   },
   {
      displayName: 'Cube Craft',
      ipAddress: 'play.cubecraft.net',
      portNumber: 19132,
      iconTexture: 'textures/items/6',
   },
   {
      displayName: 'Venity Network',
      ipAddress: 'play.venitymc.com',
      portNumber: 19132,
      iconTexture: 'textures/items/3',
   },
   {
      displayName: 'Nether Games',
      ipAddress: 'play.nethergames.org',
      portNumber: 19132,
      iconTexture: 'textures/items/2',
   },
   {
      displayName: 'Lifeboat',
      ipAddress: 'play.lbsg.net',
      portNumber: 19132,
      iconTexture: 'textures/items/1',
   },
   {
      displayName: 'PokeBedrock',
      ipAddress: 'play.pokebedrock.com',
      portNumber: 19132,
      iconTexture: 'textures/items/7',
   },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/Transfer.js

```javascript
import { system } from '@minecraft/server';
import { transferPlayer } from '@minecraft/server-admin';
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { SERVER_LIST } from './Source.js';
import {
   UI_TITLES,
   UI_BUTTONS,
   UI_TEXT,
   DEFAULT_ICON,
   LOG_TAG,
   MESSAGES,
} from './config.js';

export function showServerMenu(player) {
   if (!pcheck(player)) return;

   const form = new ActionFormData().title(UI_TITLES.serverMenu);

   for (const server of SERVER_LIST) {
      form.button(server.displayName, server.iconTexture || DEFAULT_ICON);
   }

   form.button(UI_BUTTONS.customIp);
   form
      .show(player)
      .then((response) => {
         if (!response || response.canceled) return;

         const idx = response.selection;
         if (idx === undefined) return;

         if (idx >= SERVER_LIST.length) {
            system.run(() => {
               if (pcheck(player)) showCustomServerInput(player);
            });
            return;
         }

         const server = SERVER_LIST[idx];
         system.run(() => {
            if (pcheck(player)) showConfirmationMenu(player, server.displayName, server.ipAddress, server.portNumber);
         });
      })
      .catch((error) => {
         logError(LOG_TAG, 'showServerMenu', error);
         system.run(() => {
            if (pcheck(player)) showCustomServerInput(player);
         });
         return;
      });
}

function showCustomServerInput(player) {
   if (!pcheck(player)) return;

   const form = new ModalFormData();
   form.title(UI_TITLES.customInput);
   form.textField(UI_TEXT.ipLabel, UI_TEXT.ipPlaceholder);
   form.textField(UI_TEXT.portLabel, UI_TEXT.portPlaceholder);

   form
      .show(player)
      .then((response) => {
         if (!response || response.canceled) return;

         const values = response.formValues;
         if (!values) return;

         const ipAddress = values[0];
         const portNumber = Number(values[1]);

         if (!ipAddress || !Number.isInteger(portNumber)) {
            cache.sendMessage(player, MESSAGES.INVALID_IP);
            return;
         }

         system.run(() => {
            if (pcheck(player)) showConfirmationMenu(player, UI_TEXT.customServerLabel, ipAddress, portNumber);
         });
      })
      .catch((error) => {
         logError(LOG_TAG, 'showCustomServerInput', error);
         system.run(() => {
            if (pcheck(player)) showServerMenu(player);
         });
         return;
      });
}

function showConfirmationMenu(player, serverName, ipAddress, portNumber) {
   if (!pcheck(player)) return;

   const form = new ActionFormData();
   form.title(UI_TITLES.confirm);
   form.body(UI_TEXT.confirmBody(serverName, ipAddress, portNumber));
   form.button(UI_BUTTONS.confirm);
   form.button(UI_BUTTONS.back);

   form
      .show(player)
      .then((response) => {
         if (!response || response.canceled) return;

         if (response.selection !== 0) {
            system.run(() => {
               if (pcheck(player)) showServerMenu(player);
            });
            return;
         }

         transferPlayerToServer(player, ipAddress, portNumber);
      })
      .catch((error) => {
         logError(LOG_TAG, 'showConfirmationMenu', error);
         system.run(() => {
            if (pcheck(player)) showServerMenu(player);
         });
         return;
      });
}

function transferPlayerToServer(player, ipAddress, portNumber) {
   if (!pcheck(player)) return;
   try {
      transferPlayer(player, { hostname: ipAddress, port: portNumber });
      cache.sendMessage(player, MESSAGES.TRANSFER_START(ipAddress, portNumber));
   } catch (error) {
      logError(LOG_TAG, 'transferPlayerToServer', error);
      cache.sendMessage(player, MESSAGES.TRANSFER_FAIL);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/config.js

```javascript
export const namespace = 'bluefirefroggy';

export const boardA = 'Deaths';
export const boardB = 'DeathsPlus';

export const playerType = 'minecraft:player';
export const dimEnd = 'minecraft:the_end';
export const endSpawnY = 64;

export const dimNames = {
   'minecraft:overworld': 'Overworld',
   'minecraft:nether': 'Nether',
   'minecraft:the_end': 'The End',
};

export const msgDied = '§7[/] {name} died at §c{x} {y} {z} §7in {dim}';
export const msgDropError = '[x] Drophead error: {name}';
export const loreKiller = '§r§8Killer: §9{killer}';
export const loreLocation = '§r§8Location: §9{x} {y} {z}';
export const loreDimension = '§r§8Dimension: §9{dim}';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/data.js

```javascript
import { namespace } from './config.js';

const headMap = {
    Bank5273: `${namespace}:player_head_1`,
    Cxnthiaz: `${namespace}:player_head_2`,
    KinorlSAO: `${namespace}:player_head_3`,
    DAM0NZ17: `${namespace}:player_head_4`,
    DeMonKung9987: `${namespace}:player_head_5`,
    DoomyZazaz: `${namespace}:player_head_6`,
    FewerHen6405811: `${namespace}:player_head_7`,
    GDuM71: `${namespace}:player_head_8`,
    GuyyaReiki: `${namespace}:player_head_9`,
    NamaewaHenry: `${namespace}:player_head_10`,
    Ironbongbang951: `${namespace}:player_head_11`,
    KartoZx: `${namespace}:player_head_12`,
    // 13: Freddy Fazbear
    // 14: Chica The Chicken
    // 15: Foxy The Pirate Fox
    SolightzZ: `${namespace}:player_head_16`,
    red2535a: `${namespace}:player_head_17`,
    SoulSkyCraft: `${namespace}:player_head_18`,
    TaFlookXD: `${namespace}:player_head_19`,
    Tawan8347T: `${namespace}:player_head_20`,
    winosata2009: `${namespace}:player_head_21`,
    XxsomponxX: `${namespace}:player_head_22`,
    zeerza22: `${namespace}:player_head_23`,
    NEUMAXz: `${namespace}:player_head_24`,
    NaraphatZ: `${namespace}:player_head_25`,
    Mutantbowl7440: `${namespace}:player_head_26`,
    sakumoii: `${namespace}:player_head_27`,
    maewsanCH8: `${namespace}:player_head_28`,
    'Love Bullet8722': `${namespace}:player_head_29`,
    yuyuKw: `${namespace}:player_head_30`,
};

export const getHead = (name) => {
    return headMap[name] || null;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/drop.js

```javascript
import { EntityDamageCause } from '@minecraft/server';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { getHead } from './data.js';
import { getKillerName, posInt, worldName } from './util.js';
import { dimEnd, endSpawnY, loreDimension, loreKiller, loreLocation, msgDied, msgDropError } from './config.js';

export const dropHead = (player, dmg) => {
   try {
      if (!pcheck(player)) return;

      const name = player.name;
      const dim = player.dimension;
      const loc = player.location;
      const pos = posInt(loc);
      const dimName = worldName(dim.id);

      cache.sendMessage(player, msgDied.replace('{name}', name).replace('{x}', pos.x).replace('{y}', pos.y).replace('{z}', pos.z).replace('{dim}', dimName));

      const headId = getHead(name);
      if (!headId) return;

      const killer = getKillerName(player, dmg);

      const item = cache.createItemStack(headId, 1);
      item.setLore([loreKiller.replace('{killer}', killer), loreLocation.replace('{x}', pos.x).replace('{y}', pos.y).replace('{z}', pos.z), loreDimension.replace('{dim}', dimName)]);

      if (dmg?.cause === EntityDamageCause.void) {
         const minY = dim.heightRange.min + 1;
         if (dim.id === dimEnd) {
            pos.y = endSpawnY;
         } else {
            pos.y = Math.max(pos.y, minY);
         }
      }

      dim.spawnItem(item, pos);
   } catch (error) {
      logError('Drophead', 'dropHead ' + player.name, error);
      cache.sendMessage(player, msgDropError.replace('{name}', player.name));
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/event.js

```javascript
import { system } from '@minecraft/server';
import { dropHead } from './drop.js';
import { addDeath, initBoards } from './score.js';
import { playerType } from './config.js';

export const DeathCounter = (event) => {
    const dead = event.deadEntity;
    if (!dead || dead.typeId !== playerType) return;

    const dmg = event.damageSource;

    system.run(() => {
        if (!dead.isValid) return;
        dropHead(dead, dmg);
        addDeath(dead);
    });
};

system.run(initBoards);
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/score.js

```javascript
import { world } from '@minecraft/server';
import { logError } from '../../events/logger.js';
import { pcheck } from './../../shared/player.js';
import { boardA, boardB } from './config.js';

let objA, objB;

const getBoard = (name) => {
   return world.scoreboard.getObjective(name) || world.scoreboard.addObjective(name, name);
};

export const addDeath = (player) => {
   if (!pcheck(player)) return;
   if (!objA || !objB) initBoards();
   if (!objA || !objB) return;

   try {
      objA.addScore(player, 1);
      objB.addScore(`*${player.name}`, 1);
   } catch (error) {
      logError('dropheads', 'addDeath', error);
   }
};

export const initBoards = () => {
   try {
      objA = getBoard(boardA);
      objB = getBoard(boardB);
   } catch (error) {
      logError('dropheads', 'initBoards', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/dropheads/util.js

```javascript
import { EntityDamageCause } from '@minecraft/server';
import { pcheck } from './../../shared/player.js';
import { dimNames } from './config.js';

const upperFirst = (str) => {
   if (!str) return '';
   return str[0].toUpperCase() + str.slice(1);
};

const formatName = (id) => {
   if (!id) return 'Unknown';

   return id.replace('minecraft:', '').replace(/_/g, ' ').split(' ').map(upperFirst).join(' ');
};

export const worldName = (id) => {
   return dimNames[id] || formatName(id);
};

export const posInt = (p) => ({
   x: Math.floor(p.x),
   y: Math.floor(p.y),
   z: Math.floor(p.z),
});

export const getKillerName = (player, dmg) => {
   const src = dmg?.damagingEntity;
   const cause = dmg?.cause;

   if (pcheck(src)) {
      if (src.typeId === 'minecraft:player') {
         return src.id === player.id ? 'Suicide' : src.name;
      }

      return formatName(src.typeId);
   }

   switch (cause) {
      case EntityDamageCause.selfDestruct:
         return 'Suicide';

      case EntityDamageCause.fall:
         return 'Fall Damage';

      case EntityDamageCause.fire:
      case EntityDamageCause.fireTick:
         return 'Fire';

      case EntityDamageCause.lava:
         return 'Lava';

      case EntityDamageCause.drowning:
         return 'Drowning';

      case EntityDamageCause.freezing:
         return 'Freezing';

      case EntityDamageCause.starve:
         return 'Starvation';

      case EntityDamageCause.void:
         return 'The Void';

      case EntityDamageCause.magic:
         return 'Magic';

      case EntityDamageCause.wither:
         return 'Wither';

      case EntityDamageCause.thorns:
         return 'Thorns';

      case EntityDamageCause.projectile:
         return 'Projectile';

      case EntityDamageCause.entityExplosion:
         return 'Entity Explosion';

      case EntityDamageCause.blockExplosion:
         return 'Block Explosion';

      case EntityDamageCause.suffocation:
         return 'Suffocation';

      case EntityDamageCause.contact:
         return 'Contact Damage';

      case EntityDamageCause.anvil:
         return 'Anvil';

      case EntityDamageCause.fallingBlock:
         return 'Falling Block';

      case EntityDamageCause.lightning:
         return 'Lightning';

      case EntityDamageCause.temperature:
         return 'Temperature';

      case EntityDamageCause.override:
         return 'Command';

      default:
         return formatName(cause);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/database.js

```javascript
export const setting = {
   stopCmd: 'creaking.sway',
   iconDefault: 'textures/ui/sidebar_icons/character_creator',
   soundOpen: 'note.hat',
   soundClick: 'random.pop',
};

export const emoteList = [
   {
      type: 'GROUP',
      name: 'Emote RieeMote',
      title: 'Emote RieeMote List',
      icon: 'textures/emotes/riee',
      items: [
         { name: 'Wave', anim: 'riee.wave', icon: 'textures/ui/Riee_wave' },
         { name: 'Sit', anim: 'riee.sit', icon: 'textures/ui/Riee_sit' },
         { name: 'Sleep', anim: 'riee.sleep', icon: 'textures/ui/Riee_sleep' },
         { name: '120fps', anim: 'riee.120fps', icon: 'textures/ui/Riee_120fps' },
         { name: 'Beach sit', anim: 'riee.beachsit', icon: 'textures/ui/Riee_beachsit' },
         { name: 'Beach sit2', anim: 'riee.beachsit2', icon: 'textures/ui/Riee_beachsit2' },
         { name: 'Boss sit', anim: 'riee.bosssit', icon: 'textures/ui/Riee_bosssit' },
         { name: 'Caterpillar', anim: 'riee.caterpillar', icon: 'textures/ui/Riee_caterpillar' },
         { name: 'Chill dance', anim: 'riee.chilldance', icon: 'textures/ui/Riee_chilldance' },
         { name: 'ConfesYL', anim: 'riee.cnylove', icon: 'textures/ui/Riee_cnylove' },
         {
            name: 'Contemplating',
            anim: 'riee.contemplating',
            icon: 'textures/ui/Riee_contemplating',
         },
         { name: 'Cool sit', anim: 'riee.coolsit', icon: 'textures/ui/Riee_coolsit' },
         { name: 'Cool sit2', anim: 'riee.coolsit2', icon: 'textures/ui/Riee_coolsit2' },
         { name: 'Cool sit3', anim: 'riee.coolsit3', icon: 'textures/ui/Riee_coolsit3' },
         { name: 'Cool sit4', anim: 'riee.coolsit4', icon: 'textures/ui/Riee_coolsit4' },
         { name: 'Cool sit5', anim: 'riee.coolsit5', icon: 'textures/ui/Riee_coolsit5' },
         { name: 'Cool sit6', anim: 'riee.coolsit6', icon: 'textures/ui/Riee_coolsit6' },
         { name: 'Cool sit7', anim: 'riee.coolsit7', icon: 'textures/ui/Riee_coolsit7' },
         { name: 'Cool sit8', anim: 'riee.coolsit8', icon: 'textures/ui/Riee_coolsit8' },
         { name: 'Cool sit9', anim: 'riee.coolsit9', icon: 'textures/ui/Riee_coolsit9' },
         { name: 'Cool stand', anim: 'riee.coolstand', icon: 'textures/ui/Riee_coolstand' },
         { name: 'Cool stand 2', anim: 'riee.coolstand2', icon: 'textures/ui/Riee_coolstand2' },
         { name: 'Cool stand 3', anim: 'riee.coolstand3', icon: 'textures/ui/Riee_coolstand3' },
         { name: 'Cool stand 4', anim: 'riee.coolstand4', icon: 'textures/ui/Riee_coolstand4' },
         { name: 'Cool stand 5', anim: 'riee.coolstand5', icon: 'textures/ui/Riee_coolstand5' },
         { name: 'Creepy stand', anim: 'riee.creepystand', icon: 'textures/ui/Riee_creepystand' },
         {
            name: 'Creepy stand 2',
            anim: 'riee.creepystand2',
            icon: 'textures/ui/Riee_creepystand2',
         },
         { name: 'Cute sit', anim: 'riee.cutesit', icon: 'textures/ui/Riee_cutesit' },
         { name: 'Cutie dance', anim: 'riee.cutiedance', icon: 'textures/ui/Riee_cutiedance' },
         { name: 'Cuite stand', anim: 'riee.cutiestand', icon: 'textures/ui/Riee_cutiestand' },
         { name: 'Cuite stand 2', anim: 'riee.cutiestand2', icon: 'textures/ui/Riee_cutiestand2' },
         { name: 'Cuite stand 3', anim: 'riee.cutiestand3', icon: 'textures/ui/Riee_cutiestand3' },
         { name: 'Cuite stand 4', anim: 'riee.cutiestand4', icon: 'textures/ui/Riee_cutiestand4' },
         { name: 'Cuite stand 5', anim: 'riee.cutiestand5', icon: 'textures/ui/Riee_cutiestand5' },
         { name: 'Dance', anim: 'riee.dance', icon: 'textures/ui/Riee_dance' },
         { name: 'Dance 2', anim: 'riee.dance2', icon: 'textures/ui/Riee_dance2' },
         { name: 'Dance 3', anim: 'riee.dance3', icon: 'textures/ui/Riee_dance3' },
         { name: 'Dance 4', anim: 'riee.dance4', icon: 'textures/ui/Riee_dance4' },
         { name: 'Dance 5', anim: 'riee.dance5', icon: 'textures/ui/Riee_dance5' },
         { name: 'Dance 6', anim: 'riee.dance6', icon: 'textures/ui/Riee_dance6' },
         { name: 'Dance 7', anim: 'riee.dance7', icon: 'textures/ui/Riee_dance7' },
         { name: 'Demon sit', anim: 'riee.demonsit', icon: 'textures/ui/Riee_demonsit' },
         { name: 'Die', anim: 'riee.die', icon: 'textures/ui/Riee_die' },
         { name: 'DJ sit', anim: 'riee.djsit', icon: 'textures/ui/Riee_djsit' },
         { name: 'Fight', anim: 'riee.fight', icon: 'textures/ui/Riee_fight' },
         { name: 'Fight 2', anim: 'riee.fight2', icon: 'textures/ui/Riee_fight2' },
         { name: 'Fight 3', anim: 'riee.fight3', icon: 'textures/ui/Riee_fight3' },
         { name: 'Flower', anim: 'riee.flower', icon: 'textures/ui/Riee_flower' },
         { name: 'Flower 2', anim: 'riee.flower2', icon: 'textures/ui/Riee_flower2' },
         { name: 'Flying pose', anim: 'riee.flyingpose', icon: 'textures/ui/Riee_flyingpose' },
         { name: 'Flying pose 2', anim: 'riee.flyingpose2', icon: 'textures/ui/Riee_flyingpose2' },
         { name: 'Flying Pose 3', anim: 'riee.flyingpose3', icon: 'textures/ui/Riee_flyingpose3' },
         { name: 'Flying Pose 4', anim: 'riee.flyingpose4', icon: 'textures/ui/Riee_flyingpose4' },
         { name: 'Flysword', anim: 'riee.flysword', icon: 'textures/ui/Riee_flysword' },
         { name: 'Glitch', anim: 'riee.glitch', icon: 'textures/ui/Riee_glitch' },
         { name: 'Guitar', anim: 'riee.guitar', icon: 'textures/ui/Riee_guitar' },
         { name: 'Half love', anim: 'riee.halflove', icon: 'textures/ui/Riee_halflove' },
         { name: 'Half love 2', anim: 'riee.halflove2', icon: 'textures/ui/Riee_halflove2' },
         { name: 'Happy', anim: 'riee.happy', icon: 'textures/ui/Riee_happy' },
         { name: 'Hold sword', anim: 'riee.holdsword', icon: 'textures/ui/Riee_holdsword' },
      ],
   },
   {
      type: 'GROUP',
      name: 'Emote Dexten',
      title: 'Emote Dexten List',
      icon: 'textures/emotes/icon_main_Dexten',
      items: [
         { name: 'Buggie dance', anim: 'buggie_dance', icon: 'textures/emotes/buggie_dance' },
         { name: 'Cute dance', anim: 'cute_dance', icon: 'textures/emotes/cute_dance' },
         { name: 'Dabdance', anim: 'dab_dance', icon: 'textures/emotes/dab_dance' },
         { name: 'Floss dance', anim: 'floss_dance', icon: 'textures/emotes/floss_dance' },
         { name: 'Griddy', anim: 'griddy', icon: 'textures/emotes/griddy' },
         { name: 'hakari_dance', anim: 'hakari_dance', icon: 'textures/emotes/hakari_dance' },
         { name: 'Jojo pose', anim: 'jojo_pose', icon: 'textures/emotes/jojo_pose' },
         { name: 'Kazoch kick', anim: 'kazoch_kick', icon: 'textures/emotes/kazoch_kick' },
         { name: 'Laugh', anim: 'laugh', icon: 'textures/emotes/laugh' },
         { name: 'Nop', anim: 'nop', icon: 'textures/emotes/nop' },
         { name: 'Club penguin', anim: 'club_penguin', icon: 'textures/emotes/club_penguin' },
         { name: 'Doodle dance', anim: 'doodle_dance', icon: 'textures/emotes/doodle_dance' },
         { name: 'Snow angel', anim: 'snow_angel', icon: 'textures/emotes/snow_angel' },
         { name: 'Rat dance', anim: 'rat_dance', icon: 'textures/emotes/rat_dance' },
         { name: 'Sad', anim: 'sad', icon: 'textures/emotes/sad' },
         { name: 'A5', anim: 'a5', icon: 'textures/emotes/a5' },
         { name: 'Cry', anim: 'cry', icon: 'textures/emotes/cry' },
         { name: 'Foldedarmspose', anim: 'foldedarmspose', icon: 'textures/emotes/foldedarmspose' },
         { name: 'Headspin', anim: 'headspin', icon: 'textures/emotes/headspin' },
         { name: 'Just dance', anim: 'justdance', icon: 'textures/emotes/justdance' },
         { name: 'Oddloop', anim: 'oddloop', icon: 'textures/emotes/oddloop' },
         { name: 'Rat2', anim: 'rat2', icon: 'textures/emotes/rat2' },
         { name: 'Rollinghead', anim: 'rollinghead', icon: 'textures/emotes/rollinghead' },
         { name: 'Shuba', anim: 'shuba', icon: 'textures/emotes/shuba' },
         { name: 'Sitinbeach', anim: 'sitinbeach', icon: 'textures/emotes/sitinbeach' },
         { name: 'Smile2', anim: 'smile2', icon: 'textures/emotes/smile2' },
         {
            name: 'Leaningonthefence',
            anim: 'leaningonthefence',
            icon: 'textures/emotes/leaningonthefence',
         },
         {
            name: 'Standupstraight',
            anim: 'standupstraight',
            icon: 'textures/emotes/standupstraight',
         },
         { name: 'Lookatthewatch', anim: 'lookatthewatch', icon: 'textures/emotes/lookatthewatch' },
         { name: 'Sitback', anim: 'sitback', icon: 'textures/emotes/sitback' },
         { name: 'Headphone', anim: 'headphone', icon: 'textures/emotes/headphone' },
         {
            name: 'Leaningagainstthewall',
            anim: 'leaningagainstthewall',
            icon: 'textures/emotes/leaningagainstthewall',
         },
         { name: 'Besmall', anim: 'besmall', icon: 'textures/emotes/besmall' },
         { name: 'Mockery', anim: 'mockery', icon: 'textures/emotes/mockery' },
         { name: 'Littledance', anim: 'littledance', icon: 'textures/emotes/littledance' },
         { name: 'Patpat1', anim: 'patpat1', icon: 'textures/emotes/patpat1' },
         { name: 'Patpat2', anim: 'patpat2', icon: 'textures/emotes/patpat2' },
         { name: 'Sl2', anim: 'sl2', icon: 'textures/emotes/sl2' },
         { name: 'Spinswordd', anim: 'spinswordd', icon: 'textures/emotes/spinswordd' },
         { name: 'St7', anim: 'st7', icon: 'textures/emotes/st7' },
         { name: 'Flower', anim: 'flower', icon: 'textures/emotes/flower' },
         { name: 'Flower2', anim: 'flower2', icon: 'textures/emotes/flower2' },
         { name: 'Dnc10', anim: 'dnc10', icon: 'textures/emotes/dnc10' },
         { name: 'Dnc11', anim: 'dnc11', icon: 'textures/emotes/dnc11' },
         { name: 'St8', anim: 'st8', icon: 'textures/emotes/st8' },
         { name: 'Wave', anim: 'wave', icon: 'textures/emotes/wave' },
      ],
   },
   {
      type: 'GROUP',
      name: 'Emote Euforia',
      title: 'Emote Euforia List',
      icon: 'textures/emotes/icon_main_Euforia',
      items: [
         { name: 'Floating', anim: 'floating', icon: 'textures/emotes/floating' },
         { name: 'St9', anim: 'st9', icon: 'textures/emotes/st9' },
         { name: 'St10', anim: 'st10', icon: 'textures/emotes/st10' },
         { name: 'Dnc12', anim: 'dnc12', icon: 'textures/emotes/dnc12' },
         { name: 'Stand9', anim: 'stand9', icon: 'textures/emotes/stand9' },
         { name: 'Kewer', anim: 'kewer', icon: 'textures/emotes/kewer' },
         { name: 'Ratdancere', anim: 'ratdancere', icon: 'textures/emotes/ratdancere' },
         { name: 'Stand10', anim: 'stand10', icon: 'textures/emotes/stand10' },
         { name: 'Superman', anim: 'superman', icon: 'textures/emotes/superman' },
         { name: 'Leftright', anim: 'leftright', icon: 'textures/emotes/leftright' },
         {
            name: 'Patfrontandback',
            anim: 'patfrontandback',
            icon: 'textures/emotes/patfrontandback',
         },
         { name: 'Sitonthefloor', anim: 'sitonthefloor', icon: 'textures/emotes/sitonthefloor' },
         { name: 'Onthefloor', anim: 'onthefloor', icon: 'textures/emotes/onthefloor' },
         {
            name: 'Justdanceremake',
            anim: 'justdanceremake',
            icon: 'textures/emotes/justdanceremake',
         },
         { name: 'Pushup', anim: 'pushup', icon: 'textures/emotes/pushup' },
         { name: 'Sitsword', anim: 'sitsword', icon: 'textures/emotes/sitsword' },
         { name: 'Sitsword2', anim: 'sitsword2', icon: 'textures/emotes/sitsword2' },
         { name: 'Sleepsword', anim: 'sleepsword', icon: 'textures/emotes/sleepsword' },
         { name: 'Sitsmoke', anim: 'sitsmoke', icon: 'textures/emotes/sitsmoke' },
         { name: 'Smoke', anim: 'smoke', icon: 'textures/emotes/smoke' },
         { name: 'Summon', anim: 'summon', icon: 'textures/emotes/summon' },
         { name: 'Sitinbeach.2', anim: 'sitinbeach.2', icon: 'textures/emotes/sitinbeach.2' },
         { name: 'Leantree', anim: 'leantree', icon: 'textures/emotes/leantree' },
         { name: 'Leantree.2', anim: 'leantree.2', icon: 'textures/emotes/leantree.2' },
         { name: 'Snow', anim: 'snow', icon: 'textures/emotes/snow' },
         { name: 'Sit333', anim: 'sit333', icon: 'textures/emotes/sit333' },
         { name: 'Sleep3', anim: 'sleep3', icon: 'textures/emotes/sleep3' },
         { name: 'Sit555', anim: 'sit555', icon: 'textures/emotes/sit555' },
         { name: 'Coverface', anim: 'coverface', icon: 'textures/emotes/coverface' },
         { name: 'Tposess', anim: 'tposess', icon: 'textures/emotes/tposess' },
         { name: 'Hskt1', anim: 'hskt1', icon: 'textures/emotes/hskt1' },
         { name: 'Napwyou.2', anim: 'napwyou.2', icon: 'textures/emotes/napwyou.2' },
         { name: 'Meme1', anim: 'meme1', icon: 'textures/emotes/meme1' },
         { name: 'Napwyou', anim: 'napwyou', icon: 'textures/emotes/napwyou' },
         { name: 'Hskt2', anim: 'hskt2', icon: 'textures/emotes/hskt2' },
         { name: 'Sword1', anim: 'sword1', icon: 'textures/emotes/sword1' },
         { name: 'Small', anim: 'small', icon: 'textures/emotes/small' },
         { name: 'Gojo', anim: 'gojo', icon: 'textures/emotes/gojo' },
         { name: 'Chill', anim: 'chill', icon: 'textures/emotes/chill' },
         { name: 'Sitwyou2', anim: 'sitwyou2', icon: 'textures/emotes/sitwyou2' },
         { name: 'Sitwyou', anim: 'sitwyou', icon: 'textures/emotes/sitwyou' },
         { name: 'Relaxsleep', anim: 'relaxsleep', icon: 'textures/emotes/relaxsleep' },
      ],
   },
   {
      type: 'GROUP',
      name: 'Emote Special',
      title: 'Special Emotes',
      icon: 'textures/emotes/icon_special',
      items: [
         { name: 'Twerking', anim: 'perreo', icon: 'textures/emotes/perreo' },
         { name: 'Helicopter', anim: 'helicopter', icon: 'textures/emotes/helicopter' },
         { name: 'Take the T', anim: 'baile_25', icon: 'textures/emotes/baile_25' },
         { name: 'Take the L', anim: 'baile_18', icon: 'textures/emotes/baile_18' },
         { name: 'Llorar', anim: 'llorar', icon: 'textures/emotes/llorar' },
         { name: 'Aquiestoy', anim: 'aquiestoy', icon: 'textures/emotes/aquiestoy' },
         { name: 'Arigato', anim: 'arigato', icon: 'textures/emotes/arigato' },
         { name: 'Floss', anim: 'baile', icon: 'textures/emotes/baile' },
         { name: 'Desperate', anim: 'baile_21', icon: 'textures/emotes/baile_21' },
         { name: 'Best Mates', anim: 'baile_19', icon: 'textures/emotes/baile_19' },
         { name: 'Dab', anim: 'dab', icon: 'textures/emotes/dab' },
         { name: 'Flip', anim: 'flip_atras', icon: 'textures/emotes/flip_atras' },
         { name: 'Naca', anim: 'naca', icon: 'textures/emotes/naca' },
         { name: 'Risa', anim: 'risa', icon: 'textures/emotes/risa' },
         { name: 'T Pose', anim: 't-pose', icon: 'textures/emotes/t-pose' },
         { name: 'Zero Two', anim: 'sneaking_1', icon: 'textures/emotes/sneaking_1' },
      ],
   },
   {
      type: 'GROUP',
      name: 'Emote General',
      title: 'General Emotes',
      icon: 'textures/emotes/icon_normal',
      items: [
         { name: 'Point Right', anim: 'so14', icon: 'textures/emotes/so14' },
         { name: 'No Way', anim: 'so15', icon: 'textures/emotes/so15' },
         { name: 'Chill', anim: 'so13', icon: 'textures/emotes/so13' },
         { name: 'Shy', anim: 'so8', icon: 'textures/emotes/so8' },
         { name: 'Act Cool', anim: 'so1', icon: 'textures/emotes/so1' },
         { name: 'Sit Chill', anim: 'so3', icon: 'textures/emotes/so3' },
         { name: 'Spin', anim: 'so5', icon: 'textures/emotes/so5' },
         { name: 'Are you here?', anim: 'so7', icon: 'textures/emotes/so7' },
         { name: 'Im here', anim: 'so9', icon: 'textures/emotes/so9' },
         { name: 'Point Up', anim: 'so10', icon: 'textures/emotes/so10' },
         { name: 'Sit Sad', anim: 'so11', icon: 'textures/emotes/so11' },
         { name: 'Nap', anim: 'so17', icon: 'textures/emotes/so17' },
         { name: 'Leg Pain', anim: 'so18', icon: 'textures/emotes/so18' },
         { name: 'Sit Play', anim: 'so19', icon: 'textures/emotes/so19' },
         { name: 'Moon Walk', anim: 'so16', icon: 'textures/emotes/so16' },
         { name: 'Size Large', anim: 'big', icon: 'textures/emotes/so2' },
         { name: 'Size Small', anim: 'so4', icon: 'textures/emotes/so4' },
         { name: 'Size Tiny', anim: 'so6', icon: 'textures/emotes/so6' },
      ],
   },
   {
      type: 'GROUP',
      name: 'Emote Post',
      title: 'Post Emotes',
      icon: 'textures/emotes/icon_post',
      items: [
         { name: 'Point Left', anim: 'play8', icon: 'textures/emotes/play8' },
         { name: 'Fight Stance', anim: 'play10', icon: 'textures/emotes/play10' },
         { name: 'Polite', anim: 'play13', icon: 'textures/emotes/play13' },
         { name: 'Begging', anim: 'play12', icon: 'textures/emotes/play12' },
         { name: 'Lay Flat', anim: 'play11', icon: 'textures/emotes/play11' },
         { name: 'Sit Play', anim: 'play17', icon: 'textures/emotes/play17' },
         { name: 'Sit Rest', anim: 'play2', icon: 'textures/emotes/play2' },
         { name: 'Sit Act Left', anim: 'play19', icon: 'textures/emotes/play19' },
         { name: 'Fold Legs', anim: 'play4', icon: 'textures/emotes/play4' },
         { name: 'Sit Act Right', anim: 'play5', icon: 'textures/emotes/play5' },
         { name: 'Hold Left Hand', anim: 'play6', icon: 'textures/emotes/play6' },
         { name: 'Hold Right Hand', anim: 'play7', icon: 'textures/emotes/play7' },
         { name: 'Lean', anim: 'play1', icon: 'textures/emotes/play1' },
         { name: 'Tilt', anim: 'play9', icon: 'textures/emotes/play9' },
         { name: 'Stand Act', anim: 'play3', icon: 'textures/emotes/play3' },
         { name: 'Lay Chill', anim: 'play14', icon: 'textures/emotes/play14' },
         { name: 'Leaning', anim: 'play15', icon: 'textures/emotes/play15' },
         { name: 'Why?', anim: 'play16', icon: 'textures/emotes/play16' },
         { name: 'Lean Chair', anim: 'play18', icon: 'textures/emotes/play18' },
      ],
   },
   {
      type: 'BUTTON',
      name: '[STOP]',
      icon: 'textures/emotes/ClearC',
      cmd: setting.stopCmd,
   },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/functions.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { addSound } from '../../shared/utils.js';
import { pcheck } from './../../shared/player.js';
import { emoteList, setting } from './database.js';

function playEmote(player, animName, emoteName) {
   if (!pcheck(player)) return;

   const cmd = `playanimation "${player.name}" animation.${animName} animation.${animName}`;
   system.run(() => {
      if (pcheck(player)) {
         try {
            cache.runCommand(player.dimension, cmd);
         } catch (error) {
            logError('Emote', 'play command failed', error);
         }
      }
   });

   cache.setActionBar(player.onScreenDisplay, `§aEmote: §f${emoteName}`);
   cache.playSound(player, setting.soundClick);
}

function stopEmote(player, animName) {
   if (!pcheck(player)) return;

   const cmd = `playanimation "${player.name}" animation.${animName}`;
   system.run(() => {
      if (pcheck(player)) {
         try {
            cache.runCommand(player.dimension, cmd);
         } catch (error) {
            logError('Emote', 'stop command failed', error);
         }
      }
   });

   cache.setActionBar(player.onScreenDisplay, '§cEmote: §fSTOPPED');
   cache.playSound(player, setting.soundClick);
}

function openSubMenu(player, group) {
   if (!pcheck(player)) return;

   const title = group.title ? `§e§m§o§t§e§f` + '§r§8' + `${group.title}` : 'Emotes';
   const form = new ActionFormData().title(title).body('§7เลือกท่าทาง:');

   const items = group.items;

   for (const item of items) {
      form.button(item.name, item.icon || setting.iconDefault);
   }

   form
      .show(player)
      .then((result) => {
         if (!result || result.canceled) return;

         const index = result.selection;
         if (index === undefined) return;

         const selected = items[index];
         if (selected) {
            system.run(() => {
               if (pcheck(player)) playEmote(player, selected.anim, selected.name);
            });
         }
      })
      .catch((error) => logError('Emote', 'OpenSubMenu UI Error', error));
}

export function showMenuEmote(event) {
   const player = event.source;
   if (!pcheck(player)) return;

   const form = new ActionFormData().title('Emote Packs | รวมท่าทาง');
   form.body('                     §7เลือกท่าทาง:');
   form.divider();
   for (const group of emoteList) {
      form.button(group.name, group.icon || setting.iconDefault);
   }

   form.label('                @Sleeplite 2026');
   if (setting.soundOpen) {
      addSound(player, setting.soundOpen);
   }

   form
      .show(player)
      .then((result) => {
         if (!result || result.canceled) return;

         const index = result.selection;
         if (index === undefined) return;

         const selected = emoteList[index];
         if (!selected) return;

         system.run(() => {
            if (!pcheck(player)) return;
            if (selected.type === 'BUTTON') {
               stopEmote(player, selected.cmd);
            } else if (selected.type === 'GROUP') {
               openSubMenu(player, selected);
            }
         });
      })
      .catch((error) => logError('Emote', 'ShowMain UI Error', error));
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/brain.js

```javascript
import { memoryMax, shop } from './config.js';

const memory = new Map();
let counter = 1;

const evictStale = () => {
   if (memory.size < memoryMax) return;
   const iter = memory.keys();
   for (let i = 0; i < 64; i++) {
      const key = iter.next().value;
      if (key === undefined) break;
      memory.delete(key);
   }
};

export const ask = (block) => {
   if (!block || !block.isValid) return shop[0];

   const loc = block.location;
   const key = `${block.dimension.id}_${loc.x}_${loc.y}_${loc.z}`;

   if (memory.has(key)) return memory.get(key);

   evictStale();

   const idx = (counter - 1) % shop.length;
   const gift = shop[idx];
   const data = { id: gift.id, hp: gift.hp };

   memory.set(key, data);
   counter++;

   return data;
};

export const forget = (block) => {
   if (!block || !block.isValid) return;

   const loc = block.location;
   const key = `${block.dimension.id}_${loc.x}_${loc.y}_${loc.z}`;
   memory.delete(key);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/config.js

```javascript
export const memoryMax = 500;

export const door = 'minecraft:end_portal_frame';
export const key = 'minecraft:ender_eye';
export const boss = 'admin';
export const zone = 10;
export const team = 1;

export const shop = [
   { id: 'minecraft:sniffer_egg', hp: 7, icon: 'textures/items/sniffer_egg' },
   { id: 'minecraft:conduit', hp: 8, icon: 'textures/ui/conduit_power_effect' },
   { id: 'minecraft:enchanted_golden_apple', hp: 10, icon: 'textures/items/apple_golden' },
   { id: 'minecraft:music_disc_5', hp: 9, icon: 'textures/items/record_5' },
   { id: 'minecraft:totem_of_undying', hp: 9, icon: 'textures/items/totem' },
   { id: 'minecraft:wild_armor_trim_smithing_template', hp: 9, icon: 'textures/items/wild_armor_trim_smithing_template' },
   { id: 'minecraft:mace', hp: 9, icon: 'textures/items/mace' },
   { id: 'minecraft:netherite_nautilus_armor', hp: 8, icon: 'textures/items/nautilus_armor/netherite_nautilus_armor' },
   { id: 'minecraft:beacon', hp: 10, icon: 'textures/blocks/beacon' },
   { id: 'minecraft:netherite_upgrade_smithing_template', hp: 9, icon: 'textures/items/netherite_upgrade_smithing_template' },
   { id: 'minecraft:piglin_head', hp: 9, icon: 'textures/items/spawn_eggs/spawn_egg_piglin' },
   { id: 'minecraft:rib_armor_trim_smithing_template', hp: 9, icon: 'textures/items/rib_armor_trim_smithing_template' },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/hand.js

```javascript
import { system } from '@minecraft/server';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { addSound } from '../../shared/utils.js';

export const see = (player, thing) => {
   if (!pcheck(player)) return false;

   const bag = cache.getInventory(player);
   if (!bag) return false;

   const items = cache.getContainerItems(bag);
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.typeId === thing) return true;
   }

   return false;
};

export const eat = (player, thing) => {
   if (!pcheck(player)) return;

   system.run(() => {
      if (!pcheck(player)) return;

      const bag = cache.getInventory(player);
      if (!bag) return;

      const items = cache.getContainerItems(bag);
      for (let i = 0; i < items.length; i++) {
         const item = items[i];
         if (item && item.typeId === thing) {
            if (item.amount > 1) {
               item.amount--;
               bag.setItem(i, item);
            } else {
               bag.setItem(i, undefined);
            }
            break;
         }
      }
   });
};

export const hit = (player, pain) => {
   if (!pcheck(player) || pain <= 0) return;

   system.run(() => {
      if (pcheck(player)) player.applyDamage(pain);
   });
};

export const say = (player, message) => {
   if (!pcheck(player)) return;

   system.run(() => {
      if (!pcheck(player)) return;
      cache.setActionBar(player.onScreenDisplay, message);
   });
};

export const sound = (player, soundId, options) => {
   if (!pcheck(player)) return;

   system.run(() => {
      if (pcheck(player)) addSound(player, soundId, options);
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/play.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { ask, forget } from './brain.js';
import { boss, door, key, shop, team, zone } from './config.js';
import { eat, hit, say, see, sound } from './hand.js';
import { count, fix } from './tools.js';

function showiconstest(player, title, message, icon) {
   const form = new ActionFormData();
   form.title(title);
   form.body(message);

   if (icon) {
      form.button(message, icon);
   } else {
      form.button(message);
   }

   form.button('Close');
   form.label('                @Sleeplite 2026');
   system.run(() => {
      form
         .show(player)
         .catch((error) => logError('EndPortalFrame', 'showiconstest', error));
   });
}

export const touch = (event) => {
   try {
      const player = event.player;
      const block = event.block;
      const item = event.itemStack;

      if (!pcheck(player)) return;
      if (!block || !block.isValid) return;
      if (block.typeId !== door) return;
      if (!item || item.typeId !== key) return;
      if (player.hasTag(boss)) return;
      if (block.permutation.getState('end_portal_eye_bit')) return;

      const friends = count(block);
      if (friends < team) {
         event.cancel = true;
         say(player, `§cNeed more friends! (${friends}/${team}) within ${zone} blocks.`);
         return;
      }

      const gift = ask(block);
      const name = fix(gift.id);

      if (!see(player, gift.id)) {
         event.cancel = true;
         const itemData = shop.find((i) => i.id === gift.id);
         sound(player, 'random.click');
         showiconstest(player, 'Portal Frame', `${name}`, itemData?.icon);
         return;
      }

      eat(player, gift.id);
      hit(player, gift.hp);
      forget(block);
      sound(player, 'block.end_portal_frame.fill');

      cache.sendMessage(player, `§d[Portal Success] §7Used: ${name} | Damage: ${gift.hp}`);
   } catch (error) {
      logError('EndPortalFrame', 'touch', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/endPortalFrame/tools.js

```javascript
import { Registry } from '../../events/registry.js';
import { pcheck } from './../../shared/player.js';
import { zone } from './config.js';

export const count = (block) => {
   if (!block || !block.isValid) return 0;

   const loc = block.location;
   const dimId = block.dimension.id;
   const zoneSq = zone * zone;

   const players = Registry.getPlayers();
   let nearbyCount = 0;

   for (const player of players) {
      if (!pcheck(player)) continue;
      if (player.dimension.id !== dimId) continue;

      const playerLoc = player.location;
      const dx = playerLoc.x - loc.x;
      const dy = playerLoc.y - loc.y;
      const dz = playerLoc.z - loc.z;

      if (dx * dx + dy * dy + dz * dz <= zoneSq) nearbyCount++;
   }

   return nearbyCount;
};

export const fix = (text) => {
   const raw = text.split(':')[1] || text;
   const words = raw.split('_');
   const len = words.length;

   for (let i = 0; i < len; i++) {
      const word = words[i];
      words[i] = word[0].toUpperCase() + word.slice(1);
   }

   return words.join(' ');
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/config.js

```javascript
export const FLASHLIGHT_ITEM = 'gao:flashlight';

export const LIGHT_BLOCK = 'minecraft:light_block';
export const LIGHT_LEVEL = 15;
export const BLOCK_AIR = 'minecraft:air';

export const TICK_RECONCILE = 80;
export const TICK_TARGET_LATENCY = 5;
export const BATCH_MIN_SIZE = 1;
export const BATCH_MAX_SIZE = 12;

export const THRESHOLD_MOVE = 0.15;

export const WORLD_Y_MIN = -64;
export const WORLD_Y_MAX = 320;
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/events.js

```javascript
import { logError } from '../../../events/logger.js';
import { pcheck } from '../../../shared/player.js';
import { isFlashlightHeld } from './held.js';
import { removeLightBlock } from './player-light.js';
import { markStale } from './runner.js';
import { activeHolders } from './state.js';

export function flashSpawn(event) {
   try {
      const player = event.player;

      if (!pcheck(player)) return;
      if (isFlashlightHeld(player)) {
         activeHolders.add(player.id);
         markStale();
      }
   } catch (error) {
      logError('flashlight', 'flashSpawn', error);
   }
}

export function flashLeave(playerId) {
   try {
      removeLightBlock(playerId);
      activeHolders.delete(playerId);
      markStale();
   } catch (error) {
      logError('flashlight', 'flashLeave', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/held.js

```javascript
import { EquipmentSlot, system } from '@minecraft/server';
import { cache } from '../../../shared/cache.js';
import { FLASHLIGHT_ITEM } from '../config.js';

const _ttlCache = new Map();
const TTL_TICKS = 8;

function pruneCache(currentTick) {
   for (const [key, entry] of _ttlCache) {
      if (currentTick - entry.tick >= TTL_TICKS) _ttlCache.delete(key);
   }
}

export function isFlashlightHeld(player) {
   try {
      const currentTick = system.currentTick;
      const pid = player.id;
      const cached = _ttlCache.get(pid);

      if (cached && currentTick - cached.tick < TTL_TICKS) return cached.result;

      if (_ttlCache.size > 128) pruneCache(currentTick);

      const equippable = cache.getEquippable(player);
      if (!equippable) {
         _ttlCache.set(pid, { result: false, tick: currentTick });
         return false;
      }

      const main = equippable.getEquipment(EquipmentSlot.Mainhand);
      if (main && main.typeId === FLASHLIGHT_ITEM) {
         _ttlCache.set(pid, { result: true, tick: currentTick });
         return true;
      }

      const off = equippable.getEquipment(EquipmentSlot.Offhand);
      const result = !!(off && off.typeId === FLASHLIGHT_ITEM);
      _ttlCache.set(pid, { result, tick: currentTick });

      return result;
   } catch {
      return false;
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/light.js

```javascript
import { BlockPermutation } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { BLOCK_AIR, LIGHT_BLOCK, LIGHT_LEVEL } from '../config.js';

let _airPerm;
let _lightPerm;

const getAirPerm = () => _airPerm || (_airPerm = BlockPermutation.resolve(BLOCK_AIR));
const getLightPerm = () => _lightPerm || (_lightPerm = BlockPermutation.resolve(LIGHT_BLOCK, { block_light_level: LIGHT_LEVEL }));

export function placeLightBlock(targetBlock) {
   targetBlock.setPermutation(getLightPerm());
}

export function removeLightBlockAt(pos, dimension) {
   if (!pos || !dimension) return;
   try {
      const block = dimension.getBlock(pos);
      if (block && block.matches(LIGHT_BLOCK)) {
         block.setPermutation(getAirPerm());
      }
   } catch (error) {
      logError('flashlight', 'removeLightBlockAt', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/player-light.js

```javascript
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from '../../../shared/player.js';
import { LIGHT_BLOCK } from '../config.js';
import { placeLightBlock, removeLightBlockAt } from './light.js';
import { playerLastPos, playerLights } from './state.js';
import { calcLightPos, hasPlayerMoved } from './view.js';

function resolveOldDim(oldLight) {
   try {
      return cache.getDimension(oldLight.dimId);
   } catch {
      return null;
   }
}

export function removeLightBlock(playerId) {
   const light = playerLights.get(playerId);
   if (!light) {
      playerLastPos.delete(playerId);
      return;
   }

   playerLights.delete(playerId);
   playerLastPos.delete(playerId);

   const dim = resolveOldDim(light);
   if (dim) removeLightBlockAt(light, dim);
}

export function placeLightForPlayer(player) {
   if (!pcheck(player)) return;

   const playerId = player.id;

   const pos = player.location;

   if (!hasPlayerMoved(playerId, pos)) return;

   const currentDim = player.dimension;
   const dimId = currentDim.id;
   const newPos = calcLightPos(pos, currentDim);
   const oldLight = playerLights.get(playerId);

   if (oldLight && newPos && oldLight.x === newPos.x && oldLight.y === newPos.y && oldLight.z === newPos.z && oldLight.dimId === dimId) return;

   if (!newPos) {
      if (oldLight) {
         const dim = resolveOldDim(oldLight);
         if (dim) removeLightBlockAt(oldLight, dim);
      }
      playerLights.delete(playerId);
      return;
   }

   try {
      if (oldLight) {
         const dim = resolveOldDim(oldLight);
         if (dim) removeLightBlockAt(oldLight, dim);
      }

      const targetBlock = currentDim.getBlock(newPos);
      if (!targetBlock) {
         playerLights.delete(playerId);
         playerLastPos.delete(playerId);
         return;
      }

      if (!targetBlock.isAir && !targetBlock.matches(LIGHT_BLOCK)) {
         playerLights.delete(playerId);
         playerLastPos.delete(playerId);
         return;
      }

      placeLightBlock(targetBlock);

      if (oldLight) {
         oldLight.x = newPos.x;
         oldLight.y = newPos.y;
         oldLight.z = newPos.z;
         oldLight.dimId = dimId;
      } else {
         playerLights.set(playerId, { x: newPos.x, y: newPos.y, z: newPos.z, dimId });
      }
   } catch (error) {
      playerLights.delete(playerId);
      logError('flashlight', 'placeLightForPlayer', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/reconciler.js

```javascript
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { pcheck } from '../../../shared/player.js';
import { isFlashlightHeld } from './held.js';
import { removeLightBlock } from './player-light.js';
import { activeHolders, playerLights } from './state.js';

export function syncReconcile() {
   try {
      const allPlayers = Registry.getPlayers();

      activeHolders.clear();
      for (const player of allPlayers) {
         if (pcheck(player) && isFlashlightHeld(player)) {
            activeHolders.add(player.id);
         }
      }

      for (const trackedId of [...playerLights.keys()]) {
         if (!activeHolders.has(trackedId)) {
            removeLightBlock(trackedId);
         }
      }
   } catch (error) {
      logError('flashlight', 'syncReconcile', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/runner.js

```javascript
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { pcheck } from '../../../shared/player.js';
import { BATCH_MAX_SIZE, BATCH_MIN_SIZE, TICK_RECONCILE, TICK_TARGET_LATENCY } from '../config.js';
import { isFlashlightHeld } from './held.js';
import { placeLightForPlayer, removeLightBlock } from './player-light.js';
import { syncReconcile } from './reconciler.js';
import { activeHolders, playerLights } from './state.js';

const holderOrder = [];
let _dirty = true;
let cursor = 0;
let tickCount = 0;

function rebuildOrder() {
   holderOrder.length = 0;
   for (const id of activeHolders) holderOrder.push(id);
   if (cursor >= holderOrder.length) cursor = 0;
   _dirty = false;
}

export function markStale() {
   _dirty = true;
}

export function FlashlightRunInterval() {
   try {
      tickCount++;

      if (tickCount % TICK_RECONCILE === 0) {
         syncReconcile();
         _dirty = true;
         return;
      }

      if (_dirty) rebuildOrder();
      if (holderOrder.length === 0) return;

      const batch = Math.min(BATCH_MAX_SIZE, Math.max(BATCH_MIN_SIZE, Math.ceil(holderOrder.length / TICK_TARGET_LATENCY)));

      const stale = [];

      for (let i = 0; i < batch; i++) {
         const id = holderOrder[cursor];
         cursor = (cursor + 1) % holderOrder.length;

         const entry = Registry.get(id);
         const player = entry ? entry.player : null;

         if (!player || !pcheck(player) || !isFlashlightHeld(player)) {
            stale.push(id);
            continue;
         }

         placeLightForPlayer(player);
      }

      if (stale.length > 0) {
         for (const id of stale) {
            activeHolders.delete(id);
            if (playerLights.has(id)) removeLightBlock(id);
         }
         _dirty = true;
      }
   } catch (error) {
      logError('flashlight', 'FlashlightRunInterval', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/state.js

```javascript
export const playerLights = new Map();
export const playerLastPos = new Map();
export const activeHolders = new Set();
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/flashlight/core/view.js

```javascript
import { THRESHOLD_MOVE, WORLD_Y_MAX, WORLD_Y_MIN } from '../config.js';
import { playerLastPos } from './state.js';

const _dimBounds = new Map();

function getDimBounds(dimension) {
   const cached = _dimBounds.get(dimension.id);
   if (cached) return cached;
   const range = dimension.heightRange;
   const b = { min: range ? range.min : WORLD_Y_MIN, max: range ? range.max : WORLD_Y_MAX };
   _dimBounds.set(dimension.id, b);
   return b;
}

export function calcLightPos(pos, dimension) {
   const b = getDimBounds(dimension);
   const y = Math.floor(pos.y) + 2;
   if (y < b.min || y > b.max) return null;
   return {
      x: Math.floor(pos.x),
      y,
      z: Math.floor(pos.z),
   };
}

export function hasPlayerMoved(playerId, pos) {
   const last = playerLastPos.get(playerId);
   if (!last) {
      playerLastPos.set(playerId, { x: pos.x, y: pos.y, z: pos.z });
      return true;
   }

   const dx = Math.abs(last.x - pos.x);
   const dy = Math.abs(last.y - pos.y);
   const dz = Math.abs(last.z - pos.z);

   if (dx < THRESHOLD_MOVE && dy < THRESHOLD_MOVE && dz < THRESHOLD_MOVE) {
      return false;
   }

   last.x = pos.x;
   last.y = pos.y;
   last.z = pos.z;
   return true;
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/config.js

```javascript
export const tag = 'bright';
export const effect = 'night_vision';
export const refreshTicks = 6000;

export const title = 'FullBright | มองในที่มืด';
export const headerEnabled = '       §aEnabled';
export const headerDisabled = '        §cDisabled';
export const btnOn = 'Turn On';
export const btnOff = 'Turn Off';
export const iconOn = 'textures/items/fullbright';
export const iconOff = 'textures/ui/icon_none';
export const soundOpen = 'mob.reset_growth';
export const soundOn = 'ominous_item_spawner.spawn_item_begin';
export const soundOff = 'ominous_item_spawner.spawn_item';
export const msgOn = '§aBright ON';
export const msgOff = '§cBright OFF';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/events.js

```javascript
import { pcheck } from './../../shared/player.js';
import { resetBright } from './state.js';
import { showMenu } from './ui.js';

export function FullBrightUseItem({ source }) {
   if (pcheck(source)) {
      showMenu(source);
   }
}

export function onLeaveFullBright({ player }) {
   resetBright(player);
}

export function onPlayerSpawnFullBright({ player }) {
   resetBright(player);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/state.js

```javascript
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { effect, refreshTicks, tag } from './config.js';

export const hasBright = (player) => {
   if (!pcheck(player)) return false;
   return player.hasTag(tag);
};

const apply = (player) => {
   if (!pcheck(player) || player.hasTag(tag)) return false;

   try {
      player.addTag(tag);
   } catch {
      return false;
   }

   try {
      cache.addEffect(player, effect, refreshTicks + 200, {
         amplifier: 0,
         showParticles: false,
      });
   } catch (error) {
      logError('fullbright', 'apply failed', error);
   }

   return true;
};

const remove = (player) => {
   if (!pcheck(player) || !player.hasTag(tag)) return false;

   try {
      player.removeTag(tag);
   } catch {
      return false;
   }

   if (player.getEffect(effect)) {
      try {
         player.removeEffect(effect);
      } catch (error) {
         logError('fullbright', 'remove failed', error);
      }
   }

   return true;
};

export const toggleBright = (player) => {
   if (!pcheck(player)) return false;
   return player.hasTag(tag) ? !remove(player) : apply(player);
};

export const resetBright = (player) => {
   if (!pcheck(player)) return;

   try {
      player.removeTag(tag);
   } catch {
      // ignore
   }

   try {
      player.removeEffect(effect);
   } catch {
      // ignore
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/ui.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { btnOff, btnOn, headerDisabled, headerEnabled, iconOff, iconOn, msgOff, msgOn, soundOff, soundOn, soundOpen, title } from './config.js';
import { hasBright, toggleBright } from './state.js';

export function showMenu(player) {
   if (!pcheck(player)) return;

   const isOn = hasBright(player);

   const form = new ActionFormData();
   form.title(title);
   form.header(isOn ? headerEnabled : headerDisabled);
   form.button(isOn ? btnOff : btnOn, isOn ? iconOn : iconOff);
   form.label('                @Sleeplite 2026');
   cache.playSound(player, soundOpen);

   form
      .show(player)
      .then((res) => {
         if (!res || res.canceled || res.selection !== 0) return;

         const next = toggleBright(player);

         if (pcheck(player)) {
            cache.playSound(player, next ? soundOn : soundOff);
            cache.setActionBar(player.onScreenDisplay, next ? `${msgOn} §f(${player.name})` : `${msgOff} §f(${player.name})`);
         }
      })
      .catch((error) => logError('FullBright', 'UI Error', error));
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/config.js

```javascript
export const GRAVESTONE_ENTITY = 'addon:gravestone_storage';
export const ITEM_ENTITY = 'minecraft:item';
export const INVENTORY_COMPONENT = 'minecraft:inventory';
export const MAX_ITEM_RADIUS = 4;
export const CENTER_OFFSET = 0.5;

export const DIMENSION_HEIGHT_RULE = {
   'minecraft:overworld': { minY: -64, baseY: -55 },
   'minecraft:the_end': { minY: 0, baseY: 50 },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/container.js

```javascript
import { logError } from '../../../events/logger.js';
import { ITEM_ENTITY, MAX_ITEM_RADIUS } from '../config.js';

export const findNearbyItems = (dimension, location) => {
   return dimension.getEntities({
      location,
      type: ITEM_ENTITY,
      maxDistance: MAX_ITEM_RADIUS,
   });
};

export const safeAddItem = (container, itemStack) => {
   if (container.emptySlotsCount <= 0) return false;
   try {
      container.addItem(itemStack);
      return true;
   } catch (error) {
      logError('Gravestone', 'Error adding item', error);
      return false;
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/interact.js

```javascript
import { system } from '@minecraft/server';
import { GRAVESTONE_ENTITY } from '../config.js';
import { pcheck } from './../../../shared/player.js';

export function onGravestoneInteract(event) {
    const { target, player } = event;
    
    if (!pcheck(player) || !target?.isValid) return;
    if (target.typeId !== GRAVESTONE_ENTITY) return;

    system.run(() => {
        if (target.isValid) target.kill();
    });
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/spawner.js

```javascript
import { EntityComponentTypes } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { pisPlayer } from './../../../shared/player.js';
import { CENTER_OFFSET, DIMENSION_HEIGHT_RULE, GRAVESTONE_ENTITY, INVENTORY_COMPONENT } from '../config.js';
import { floorPosition, getGraveY } from '../utils/location.js';
import { findNearbyItems, safeAddItem } from './container.js';

export function gravestone_main({ deadEntity: deadPlayer }) {
   if (!pisPlayer(deadPlayer)) return;

   const dimension = deadPlayer.dimension;
   const pos = floorPosition(deadPlayer.location);

   const items = findNearbyItems(dimension, pos);
   if (!items || items.length === 0) return;

   const graveY = getGraveY(dimension.id, pos.y, DIMENSION_HEIGHT_RULE);

   const grave = dimension.spawnEntity(GRAVESTONE_ENTITY, {
      x: pos.x - CENTER_OFFSET,
      y: graveY,
      z: pos.z - CENTER_OFFSET,
   });

   grave.nameTag = `§cGraveStone\n${deadPlayer.nameTag || deadPlayer.name || deadPlayer.id}`;

   const inventory = cache.getComponent(grave, INVENTORY_COMPONENT);
   const container = inventory?.container;
   if (!container) return;

   for (const drop of items) {
      if (!drop.isValid) continue;

      const itemData = cache.getComponent(drop, EntityComponentTypes.Item)?.itemStack;
      if (!itemData) continue;

      const added = safeAddItem(container, itemData);

      if (added) {
         try {
            drop.remove();
         } catch (error) {
            logError('Gravestone', 'Error removing drop', error);
         }
      } else {
         break;
      }
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/utils/location.js

```javascript
export const floorPosition = (location) => ({
    x: Math.floor(location.x),
    y: Math.floor(location.y),
    z: Math.floor(location.z),
});

export const getGraveY = (dimensionId, y, rules) => {
    const rule = rules[dimensionId];
    return rule ? (y < rule.minY ? rule.baseY : y + 1) : y + 1;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/commands/sort-command.js

```javascript
import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { cmdSortContainer, cmdSortInv, enumSortMode, SortModes } from '../config.js';
import { sortBlockContainer, sortPlayerInventory } from '../core/sorter.js';
import { pcheck } from './../../../shared/player.js';

const MODE_ENUM = Object.keys(SortModes);

const cmdSortInventory = (origin, mode) => {
   const player = origin.sourceEntity;
   if (!pcheck(player)) return { status: CustomCommandStatus.Failure };

   system.run(() => {
      if (!pcheck(player)) return;

      try {
         const res = sortPlayerInventory(player, mode);
         if (res.msg) {
            const modeKey = mode?.toString().toLowerCase() ?? 'type';
            const description = SortModes[modeKey]?.description ?? SortModes.type.description;
            cache.sendMessage(player, `${res.msg} (${description})`);
         }
      } catch (error) {
         logError('inventorySorter', 'cmdSortInventory error', error);
      }
   });

   return { status: CustomCommandStatus.Success };
};

const cmdSortContainerHandler = (origin, mode) => {
   const player = origin.sourceEntity;
   if (!pcheck(player)) return { status: CustomCommandStatus.Failure };

   system.run(() => {
      if (!pcheck(player)) return;

      try {
         const res = sortBlockContainer(player, mode);
         if (res.msg) {
            const modeKey = mode?.toString().toLowerCase() ?? 'type';
            const description = SortModes[modeKey]?.description ?? SortModes.type.description;
            cache.sendMessage(player, `${res.msg} (${description})`);
         }
      } catch (error) {
         logError('inventorySorter', 'cmdSortContainer error', error);
      }
   });

   return { status: CustomCommandStatus.Success };
};

export function registerSortCommands(init) {
   try {
      init.customCommandRegistry.registerEnum(enumSortMode, MODE_ENUM);

      init.customCommandRegistry.registerCommand(
         {
            name: cmdSortInv,
            description: 'จัดเรียงช่องเก็บของส่วนตัว',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
            optionalParameters: [
               {
                  name: 'mode',
                  type: CustomCommandParamType.Enum,
                  enumName: enumSortMode,
               },
            ],
         },
         cmdSortInventory,
      );

      init.customCommandRegistry.registerCommand(
         {
            name: cmdSortContainer,
            description: 'จัดเรียงที่เก็บของในบล็อก',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
            optionalParameters: [
               {
                  name: 'mode',
                  type: CustomCommandParamType.Enum,
                  enumName: enumSortMode,
               },
            ],
         },
         cmdSortContainerHandler,
      );
   } catch (error) {
      logError('inventorySorter', 'registerSortCommands error', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/config.js

```javascript
export const defaultSortMode = 'type';
export const maxItemAmount = 255;

export const cmdSortInv = 'addon:r';
export const cmdSortContainer = 'addon:c';
export const enumSortMode = 'addon:SortingMode';

export const ColorCodes = {
   gold: '§6',
   white: '§f',
   gray: '§7',
   red: '§c',
   green: '§a',
   blue: '§9',
   yellow: '§e',
};

export const INVENTORY_SLOTS = {
   HOTBAR: 9,
   ROW: 9,
};

export const SortModes = {
   type: { value: 'type', description: 'เรียงตามชนิด' },
   low: { value: 'asc', description: 'เรียงตามจำนวนน้อยไปมาก' },
   max: { value: 'desc', description: 'เรียงตามจำนวนมากไปน้อย' },
   rarity: { value: 'rarity', description: 'เรียงตามความหายาก' },
   stack: { value: 'stack', description: 'เรียงตามขนาดกองสูงสุด' },
   tool: { value: 'tool', description: 'เรียงตามประเภทเครื่องมือ' },
   name: { value: 'name', description: 'เรียงตามชื่อไอเทม' },
   durability: { value: 'durability', description: 'เรียงตามความทนทาน' },
   enchant: { value: 'enchant', description: 'เรียงตามจำนวนการเสริมพลัง' },
   material: { value: 'material', description: 'เรียงตามระดับวัสดุ' },
   group: { value: 'group', description: 'เรียงตามกลุ่มวัสดุ (ไม้/หิน/โลหะ)' },
   chess: { value: 'chess', description: 'รูปแบบตารางหมากรุก' },
   line: { value: 'line', description: 'รูปแบบแถวแนวนอน' },
   column: { value: 'column', description: 'รูปแบบแถวแนวตั้ง' },
};

export const CATEGORY_KEYWORDS = [
   ['sword', 0],
   ['bow', 0],
   ['crossbow', 0],
   ['trident', 0],
   ['axe', 1],
   ['pickaxe', 1],
   ['shovel', 1],
   ['hoe', 1],
   ['shears', 1],
   ['flint_and_steel', 1],
   ['fishing_rod', 1],
   ['compass', 1],
   ['clock', 1],
   ['helmet', 2],
   ['chestplate', 2],
   ['leggings', 2],
   ['boots', 2],
   ['elytra', 2],
   ['apple', 3],
   ['bread', 3],
   ['meat', 3],
   ['cooked', 3],
   ['golden_carrot', 3],
   ['stew', 3],
   ['soup', 3],
   ['cake', 3],
   ['cookie', 3],
   ['beetroot', 3],
   ['melon', 3],
   ['carrot', 3],
   ['potato', 3],
   ['fish', 3],
   ['salmon', 3],
   ['_block', 4],
   ['stone', 4],
   ['wood', 4],
   ['plank', 4],
   ['brick', 4],
   ['concrete', 4],
   ['sand', 4],
   ['gravel', 4],
   ['dirt', 4],
   ['grass', 4],
   ['log', 4],
   ['leaves', 4],
   ['glass', 4],
   ['wool', 4],
   ['ingot', 5],
   ['gem', 5],
   ['dust', 5],
   ['nugget', 5],
   ['shard', 5],
   ['crystal', 5],
   ['scrap', 5],
];

export const msgPlayerInvalid = '§c[x] ผู้เล่นไม่ถูกต้องแล้ว';
export const msgNoInventory = '§c[x] ไม่พบช่องเก็บของ';
export const msgSorted = '§a[/] จัดเรียงเรียบร้อยแล้ว';
export const msgLookAtChest = '§c[!] กรุณามองไปที่หีบที่ต้องการจัดเรียง';
export const msgNotContainer = '§c[!] บล็อกนี้ไม่มีที่เก็บของ';
export const msgContainerEmpty = '§a[/] ที่เก็บของว่างเปล่า';
export const msgSortResult = '§e[inventory] §fจัดเรียงเรียบร้อยแล้ว';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/core/sorter.js

```javascript
import { cache } from '../../../shared/cache.js';
import { ColorCodes, INVENTORY_SLOTS, msgContainerEmpty, msgLookAtChest, msgNoInventory, msgNotContainer, msgPlayerInvalid, msgSortResult, msgSorted } from '../config.js';
import { applyChessPattern, applyColumnPattern, applyLinePattern } from '../patterns/patterns.js';
import { isContainerSorted, sortAndMergeItems, writeContainerDiff } from '../utils/container.js';
import { getItemMaterialGroup } from '../utils/item.js';
import { formatBlockName } from '../utils/formatter.js';
import { compareItemsByMode } from '../utils/item.js';
import { normalizeMode } from '../utils/mode.js';
import { pcheck } from './../../../shared/player.js';

const readContainerSlice = (container, start, length) => {
   const items = cache.getContainerItems(container);
   const arr = new Array(length);
   for (let i = 0; i < length; i++) {
      arr[i] = items[start + i];
   }
   return arr;
};

const _patternComparator = (a, b) => {
    if (!a && !b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    const ga = getItemMaterialGroup(a);
    const gb = getItemMaterialGroup(b);
    if (ga !== gb) return ga - gb;
    if (a.amount !== b.amount) return a.amount - b.amount;
    return a.typeId < b.typeId ? -1 : a.typeId > b.typeId ? 1 : 0;
};

const _sortByMode = (rawItems, sortMode, size, container, startSlot = 0) => {
   if (sortMode === 'chess' || sortMode === 'line' || sortMode === 'column') {
      const sorted = sortAndMergeItems(rawItems, size);
      sorted.sort(_patternComparator);
      if (sortMode === 'chess') return applyChessPattern(sorted, size);
      if (sortMode === 'line') return applyLinePattern(sorted, size);
      return applyColumnPattern(sorted, size);
   }
   if (isContainerSorted(container, sortMode, startSlot)) return null;
   const merged = sortAndMergeItems(rawItems, size);
   merged.sort((a, b) => compareItemsByMode(a, b, sortMode));
   return merged;
};

export function sortPlayerInventory(player, mode) {
   if (!pcheck(player)) {
      return { ok: false, msg: msgPlayerInvalid };
   }

   const inv = cache.getInventory(player);
   if (!inv) {
      return { ok: false, msg: msgNoInventory };
   }

   const invSize = inv.size;
   const hotbarEnd = INVENTORY_SLOTS.HOTBAR;
   const mainLen = invSize - hotbarEnd;
   const sortMode = normalizeMode(mode);
   const mainItems = readContainerSlice(inv, hotbarEnd, mainLen);

   const rawItems = [];
   for (const item of mainItems) {
      if (item) rawItems.push(item);
   }

   if (rawItems.length === 0) {
      return { ok: true, msg: msgSorted };
   }

   const merged = _sortByMode(rawItems, sortMode, mainLen, inv, hotbarEnd);
   if (merged === null) {
      return { ok: true, msg: msgSorted };
   }

   writeContainerDiff(inv, merged, hotbarEnd);

   return {
      ok: true,
      msg: msgSortResult,
   };
}

export function sortBlockContainer(player, mode) {
   if (!pcheck(player)) {
      return { ok: false, msg: msgPlayerInvalid };
   }

   const bv = player.getBlockFromViewDirection?.();
   if (!bv?.block) {
      return {
         ok: false,
         msg: msgLookAtChest,
      };
   }

   const block = bv.block;
   const container = cache.getBlockInventory(block);
   if (!container) {
      return { ok: false, msg: msgNotContainer };
   }

   const sortMode = normalizeMode(mode);
   const items = cache.getContainerItems(container);
   const rawItems = [];

   for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it) rawItems.push(it);
   }

   const itemCount = rawItems.length;
   const emptySlots = container.size - itemCount;

   if (itemCount === 0) {
      return { ok: true, msg: msgContainerEmpty };
   }

   const merged = _sortByMode(rawItems, sortMode, container.size, container, 0);
   if (merged === null) {
      return { ok: true, msg: msgSorted };
   }

   writeContainerDiff(container, merged);
   const blockName = formatBlockName(block.typeId);
   return {
      ok: true,
      msg: `${ColorCodes.yellow}[${blockName}] ${ColorCodes.white}จัดเรียงเรียบร้อยแล้ว ${ColorCodes.gray}${itemCount} ไอเทม / ${emptySlots} ช่องว่าง`,
   };
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/data/rarity.js

```javascript
export const RarityTiers = {
    'minecraft:dirt': 0,
    'minecraft:gravel': 0,
    'minecraft:sand': 0,
    'minecraft:cobblestone': 0,
    'minecraft:stone': 0,
    'minecraft:oak_log': 0,
    'minecraft:oak_planks': 0,
    'minecraft:stick': 0,
    'minecraft:iron_ingot': 1,
    'minecraft:iron_nugget': 1,
    'minecraft:coal': 1,
    'minecraft:copper_ingot': 1,
    'minecraft:redstone': 1,
    'minecraft:lapis_lazuli': 1,
    'minecraft:flint': 1,
    'minecraft:string': 1,
    'minecraft:feather': 1,
    'minecraft:leather': 1,
    'minecraft:bone': 1,
    'minecraft:gunpowder': 1,
    'minecraft:sugar_cane': 1,
    'minecraft:wheat': 1,
    'minecraft:egg': 1,
    'minecraft:arrow': 1,
    'minecraft:gold_ingot': 2,
    'minecraft:gold_nugget': 2,
    'minecraft:diamond': 2,
    'minecraft:emerald': 2,
    'minecraft:ender_pearl': 2,
    'minecraft:blaze_rod': 2,
    'minecraft:ghast_tear': 2,
    'minecraft:nether_star': 2,
    'minecraft:shulker_shell': 2,
    'minecraft:prismarine_shard': 2,
    'minecraft:heart_of_the_sea': 2,
    'minecraft:netherite_ingot': 3,
    'minecraft:netherite_scrap': 3,
    'minecraft:ancient_debris': 3,
    'minecraft:elytra': 3,
    'minecraft:totem': 3,
    'minecraft:trident': 3,
};

export const ItemCategories = {
    weapon: 0,
    tool: 1,
    armor: 2,
    food: 3,
    block: 4,
    material: 5,
    misc: 6,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/data/vanillaItems.js

```javascript
export const VanillaItemData = {
   'minecraft:acacia_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:acacia_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:activator_rail': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:air': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:allay_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:allium': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:allow': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:amethyst_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:amethyst_cluster': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:amethyst_shard': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:ancient_debris': { cat: 6, grp: 99, tier: 99, r: 3 },
   'minecraft:andesite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:andesite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:andesite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:andesite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:andesite_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:angler_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:anvil': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:apple': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:archer_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:armadillo_scute': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:armadillo_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:armor_stand': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:arms_up_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:arrow': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:axolotl_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:axolotl_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:azalea': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:azalea_leaves': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:azalea_leaves_flowered': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:azure_bluet': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:baked_potato': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:bamboo': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_block': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_chest_raft': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_mosaic': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_mosaic_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_mosaic_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_mosaic_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_raft': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:bamboo_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:banner': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:barrel': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:barrier': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:basalt': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:bat_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:beacon': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bed': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bedrock': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:bee_nest': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bee_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:beef': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:beehive': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:beetroot': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:beetroot_seeds': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:beetroot_soup': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:bell': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:big_dripleaf': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:birch_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:birch_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:black_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:black_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:black_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:black_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:black_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:black_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:black_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:black_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:black_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:black_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:black_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:black_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:black_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:black_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:blackstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blackstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blackstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blackstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blackstone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blade_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blast_furnace': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blaze_powder': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blaze_rod': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:blaze_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blue_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blue_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blue_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_ice': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blue_orchid': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:blue_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:blue_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:bogged_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bolt_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bone': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:bone_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:bone_meal': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:book': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bookshelf': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:border_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:bordure_indented_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bow': { cat: 0, grp: 99, tier: 99, r: 5 },
   'minecraft:bowl': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:brain_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brain_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brain_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brain_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bread': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:breeze_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:breeze_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brewer_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brewing_stand': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brick': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brick_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:brown_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:brown_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:brown_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_mushroom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_mushroom_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brown_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:brown_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:brush': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:bubble_column': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bubble_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bubble_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:bubble_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bubble_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:budding_amethyst': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:burn_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:bush': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cactus': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cactus_flower': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:calcite': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:calibrated_sculk_sensor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:camel_husk_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:camel_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:camera': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:campfire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:carrot': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:carrot_on_a_stick': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:carrots': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cartography_table': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:carved_pumpkin': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cat_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cauldron': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cave_spider_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cave_vines': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cave_vines_body_with_berries': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cave_vines_head_with_berries': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chain_command_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:chainmail_boots': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:chainmail_chestplate': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:chainmail_helmet': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:chainmail_leggings': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:charcoal': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:chemical_heat': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cherry_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:cherry_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:chest': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:chest_minecart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chicken': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chicken_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chipped_anvil': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chiseled_bookshelf': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:chiseled_cinnabar': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:chiseled_deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_nether_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chiseled_polished_blackstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_quartz_block': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_red_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_resin_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chiseled_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_sulfur': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chiseled_tuff': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:chiseled_tuff_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:chorus_flower': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:chorus_fruit': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:chorus_plant': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cinnabar_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:clay': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:clay_ball': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:clock': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:closed_eyeblossom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:coal': { cat: 5, grp: 99, tier: 99, r: 1 },
   'minecraft:coal_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:coal_ore': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:coarse_dirt': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:coast_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cobbled_deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobbled_deepslate_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobbled_deepslate_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobbled_deepslate_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobbled_deepslate_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobblestone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobblestone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobblestone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cobblestone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cocoa': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cocoa_beans': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cod_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cod_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:colored_torch_blue': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:colored_torch_green': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:colored_torch_purple': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:colored_torch_red': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:command_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:command_block_minecart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:comparator': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:compass': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:composter': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:compound_creator': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:conduit': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_beef': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_chicken': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_cod': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_mutton': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_porkchop': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_rabbit': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cooked_salmon': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cookie': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:copper_axe': { cat: 1, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_block': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_boots': { cat: 2, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_chestplate': { cat: 2, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_golem_spawn_egg': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_helmet': { cat: 2, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_hoe': { cat: 1, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_horse_armor': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_ingot': { cat: 5, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_leggings': { cat: 2, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_nautilus_armor': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_nugget': { cat: 5, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_ore': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_pickaxe': { cat: 1, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_shovel': { cat: 1, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_spear': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_sword': { cat: 0, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_torch': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:cornflower': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cow_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cracked_deepslate_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:cracked_deepslate_tiles': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:cracked_nether_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cracked_polished_blackstone_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:cracked_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:crafter': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:crafting_table': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:creaking_heart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:creaking_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:creeper_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:creeper_head': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:creeper_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:crimson_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_fungus': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_hyphae': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_nylium': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_roots': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_stem': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:crimson_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:crossbow': { cat: 0, grp: 99, tier: 99, r: 5 },
   'minecraft:crying_obsidian': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:cut_red_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_red_sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_red_sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cut_sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cyan_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cyan_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cyan_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cyan_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:cyan_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:cyan_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:damaged_anvil': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dandelion': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:danger_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dark_oak_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:dark_prismarine': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:dark_prismarine_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:dark_prismarine_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:dark_prismarine_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:darkoak_standing_sign': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:darkoak_wall_sign': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:daylight_detector': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:daylight_detector_inverted': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_brain_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_brain_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_brain_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_brain_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_bubble_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_bubble_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_bubble_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_bubble_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_fire_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_fire_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_fire_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_fire_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_horn_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_horn_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_horn_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_horn_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_tube_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_tube_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_tube_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dead_tube_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:deadbush': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:decorated_pot': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_brick_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_coal_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_copper_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_diamond_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_emerald_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_gold_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_iron_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_lapis_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_redstone_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_tile_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_tile_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_tile_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_tile_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:deepslate_tiles': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:deny': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:detector_rail': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:diamond': { cat: 5, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_axe': { cat: 1, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_block': { cat: 4, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_boots': { cat: 2, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_chestplate': { cat: 2, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_helmet': { cat: 2, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_hoe': { cat: 1, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_horse_armor': { cat: 6, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_leggings': { cat: 2, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_nautilus_armor': { cat: 6, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_ore': { cat: 4, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_pickaxe': { cat: 1, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_shovel': { cat: 1, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_spear': { cat: 6, grp: 2, tier: 3, r: 2 },
   'minecraft:diamond_sword': { cat: 0, grp: 2, tier: 3, r: 2 },
   'minecraft:diorite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:diorite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:diorite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:diorite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:diorite_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:dirt': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:dirt_with_roots': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:disc_fragment_5': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dispenser': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dolphin_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:donkey_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:dragon_breath': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dragon_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dragon_head': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dried_ghast': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dried_kelp': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dried_kelp_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dripstone_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:dropper': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:drowned_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:dune_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:echo_shard': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:egg': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:elder_guardian_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_0': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_1': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_10': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_100': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_101': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_102': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_103': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_104': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_105': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_106': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_107': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_108': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_109': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_11': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_110': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_111': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_112': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_113': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_114': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_115': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_116': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_117': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_118': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_12': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_13': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_14': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_15': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_16': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_17': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_18': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_19': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_2': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_20': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_21': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_22': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_23': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_24': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_25': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_26': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_27': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_28': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_29': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_3': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_30': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_31': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_32': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_33': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_34': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_35': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_36': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_37': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_38': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_39': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_4': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_40': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_41': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_42': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_43': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_44': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_45': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_46': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_47': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_48': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_49': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_5': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_50': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_51': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_52': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_53': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_54': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_55': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_56': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_57': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_58': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_59': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_6': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_60': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_61': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_62': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_63': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_64': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_65': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_66': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_67': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_68': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_69': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_7': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_70': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_71': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_72': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_73': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_74': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_75': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_76': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_77': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_78': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_79': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_8': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_80': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_81': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_82': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_83': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_84': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_85': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_86': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_87': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_88': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_89': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_9': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_90': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_91': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_92': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_93': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_94': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_95': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_96': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_97': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_98': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_99': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:element_constructor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:elytra': { cat: 2, grp: 99, tier: 99, r: 3 },
   'minecraft:emerald': { cat: 5, grp: 99, tier: 99, r: 2 },
   'minecraft:emerald_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:emerald_ore': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:empty_map': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:enchanted_book': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:enchanted_golden_apple': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:enchanting_table': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:end_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:end_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:end_crystal': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:end_portal': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:end_portal_frame': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:end_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:end_stone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:end_stone_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:end_stone_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:end_stone_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:ender_chest': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:ender_dragon_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ender_eye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ender_pearl': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:enderman_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:endermite_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:evoker_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:experience_bottle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:explorer_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:exposed_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:exposed_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:eye_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:farmland': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:feather': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:fence_gate': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fermented_spider_eye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:field_masoned_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:filled_map': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fire_charge': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fire_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fire_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:fire_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fire_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:firefly_bush': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:firework_rocket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:firework_star': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fishing_rod': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:fletching_table': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flint': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:flint_and_steel': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:flow_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flow_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flow_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flower_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flower_pot': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flowering_azalea': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flowing_lava': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:flowing_water': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:fox_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:frame': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:friend_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:frog_spawn': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:frog_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:frosted_ice': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:furnace': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ghast_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ghast_tear': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:gilded_blackstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:glass_bottle': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:glistering_melon_slice': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:globe_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:glow_berries': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:glow_frame': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:glow_ink_sac': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:glow_lichen': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:glow_squid_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:glowstone': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:glowstone_dust': { cat: 5, grp: 99, tier: 99, r: 5 },
   'minecraft:goat_horn': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:goat_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gold_block': { cat: 4, grp: 2, tier: 5, r: 1 },
   'minecraft:gold_ingot': { cat: 5, grp: 2, tier: 5, r: 2 },
   'minecraft:gold_nugget': { cat: 5, grp: 2, tier: 5, r: 2 },
   'minecraft:gold_ore': { cat: 4, grp: 2, tier: 5, r: 1 },
   'minecraft:golden_apple': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_axe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_boots': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_carrot': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_chestplate': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_dandelion': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_helmet': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_hoe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_horse_armor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_leggings': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_nautilus_armor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_pickaxe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_rail': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_shovel': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_spear': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:golden_sword': { cat: 0, grp: 99, tier: 99, r: 5 },
   'minecraft:granite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:granite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:granite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:granite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:granite_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:grass_block': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:grass_path': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gravel': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gray_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gray_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gray_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gray_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:gray_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:gray_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:green_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:green_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:green_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:green_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:green_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:green_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:green_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:green_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:green_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:green_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:green_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:green_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:green_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:green_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:grindstone': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:guardian_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:gunpowder': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:guster_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:guster_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:hanging_roots': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:happy_ghast_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_black_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_black_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_blue_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_blue_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_brown_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_brown_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_cyan_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_cyan_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_gray_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_gray_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_green_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_green_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_light_blue_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_light_blue_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_light_gray_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_light_gray_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_lime_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_lime_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_magenta_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_magenta_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_orange_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_orange_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_pink_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_pink_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_purple_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_purple_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_red_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_red_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_white_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_white_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_yellow_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hard_yellow_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hardened_clay': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:hay_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:heart_of_the_sea': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:heart_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:heartbreak_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:heavy_core': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:heavy_weighted_pressure_plate': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hoglin_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:honey_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:honey_bottle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:honeycomb': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:honeycomb_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:hopper': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:hopper_minecart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:horn_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:horn_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:horn_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:horn_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:horse_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:host_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:howl_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:husk_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ice': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_chiseled_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_cobblestone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_cracked_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_mossy_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_stone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:infested_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:ink_sac': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:iron_axe': { cat: 1, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_bars': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_block': { cat: 4, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_boots': { cat: 2, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_chain': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_chestplate': { cat: 2, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_door': { cat: 4, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_golem_spawn_egg': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_helmet': { cat: 2, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_hoe': { cat: 1, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_horse_armor': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_ingot': { cat: 5, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_leggings': { cat: 2, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_nautilus_armor': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_nugget': { cat: 5, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_ore': { cat: 4, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_pickaxe': { cat: 1, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_shovel': { cat: 1, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_spear': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_sword': { cat: 0, grp: 2, tier: 4, r: 1 },
   'minecraft:iron_trapdoor': { cat: 4, grp: 2, tier: 4, r: 1 },
   'minecraft:jigsaw': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:jukebox': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:jungle_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:jungle_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:kelp': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lab_table': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ladder': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:lantern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lapis_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lapis_lazuli': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:lapis_ore': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:large_amethyst_bud': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:large_fern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lava': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lava_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lead': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:leaf_litter': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:leather': { cat: 6, grp: 2, tier: 9, r: 1 },
   'minecraft:leather_boots': { cat: 2, grp: 2, tier: 9, r: 0 },
   'minecraft:leather_chestplate': { cat: 2, grp: 2, tier: 9, r: 0 },
   'minecraft:leather_helmet': { cat: 2, grp: 2, tier: 9, r: 0 },
   'minecraft:leather_horse_armor': { cat: 6, grp: 2, tier: 9, r: 0 },
   'minecraft:leather_leggings': { cat: 2, grp: 2, tier: 9, r: 0 },
   'minecraft:lectern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lever': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_0': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_1': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_10': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_11': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_12': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_13': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_14': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_15': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_2': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_3': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_4': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_5': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_6': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_7': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_8': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_block_9': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_blue_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_blue_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_blue_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_blue_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_blue_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_gray_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_gray_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_gray_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:light_gray_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:light_weighted_pressure_plate': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lilac': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lily_of_the_valley': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:lime_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:lime_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:lime_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lime_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:lime_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lingering_potion': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_blast_furnace': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_deepslate_redstone_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:lit_furnace': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_pumpkin': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_redstone_lamp': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_redstone_ore': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lit_smoker': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:llama_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:lodestone': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:lodestone_compass': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:loom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mace': { cat: 0, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:magenta_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:magenta_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:magenta_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:magenta_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:magenta_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:magma': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magma_cream': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:magma_cube_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mangrove_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_propagule': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_roots': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mangrove_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:material_reducer': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:medium_amethyst_bud': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:melon_block': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:melon_seeds': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:melon_slice': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:melon_stem': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:milk_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:minecart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:miner_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mob_spawner': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mojang_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mooshroom_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:moss_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:moss_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:mossy_cobblestone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_cobblestone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_cobblestone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_cobblestone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_cobblestone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_stone_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_stone_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_stone_brick_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_stone_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mossy_stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:mourner_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mud': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mud_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:mud_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:mud_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:mud_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:mud_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:muddy_mangrove_roots': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:mule_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mushroom_stem': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mushroom_stew': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_11': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_13': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_5': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_blocks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_bounce': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_cat': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_chirp': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_creator': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_creator_music_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_far': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_lava_chicken': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_mall': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_mellohi': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_otherside': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_pigstep': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_precipice': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_relic': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_stal': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_strad': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_tears': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_wait': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:music_disc_ward': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mutton': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:mycelium': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:name_tag': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:nautilus_shell': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:nautilus_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick_fence': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_gold_ore': { cat: 4, grp: 2, tier: 5, r: 1 },
   'minecraft:nether_sprouts': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_star': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:nether_wart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:nether_wart_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:netherbrick': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:netherite_axe': { cat: 1, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_block': { cat: 4, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_boots': { cat: 2, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_chestplate': { cat: 2, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_helmet': { cat: 2, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_hoe': { cat: 1, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_horse_armor': { cat: 6, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_ingot': { cat: 5, grp: 2, tier: 2, r: 3 },
   'minecraft:netherite_leggings': { cat: 2, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_nautilus_armor': { cat: 6, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_pickaxe': { cat: 1, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_scrap': { cat: 5, grp: 2, tier: 2, r: 3 },
   'minecraft:netherite_shovel': { cat: 1, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_spear': { cat: 6, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_sword': { cat: 0, grp: 2, tier: 2, r: 2 },
   'minecraft:netherite_upgrade_smithing_template': { cat: 6, grp: 2, tier: 2, r: 2 },
   'minecraft:netherrack': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:normal_stone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:normal_stone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:normal_stone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:noteblock': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:oak_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:observer': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:obsidian': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:ocelot_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ochre_froglight': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ominous_bottle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ominous_trial_key': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:open_eyeblossom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:orange_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:orange_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:orange_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:orange_tulip': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:orange_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:oxeye_daisy': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:oxidized_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:oxidized_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:packed_ice': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:packed_mud': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:painting': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:pale_hanging_moss': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pale_moss_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:pale_moss_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:pale_oak_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:pale_oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:panda_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:paper': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:parched_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:parrot_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pearlescent_froglight': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:peony': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:petrified_oak_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:petrified_oak_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:phantom_membrane': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:phantom_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pig_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:piglin_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:piglin_brute_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:piglin_head': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:piglin_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pillager_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:pink_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:pink_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:pink_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_petals': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:pink_tulip': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pink_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:piston': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:piston_arm_collision': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pitcher_crop': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pitcher_plant': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pitcher_pod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:player_head': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:plenty_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:podzol': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pointed_dripstone': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:poisonous_potato': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:polar_bear_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_andesite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_andesite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_andesite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_andesite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_basalt': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_brick_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_button': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_pressure_plate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_blackstone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_cinnabar': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_cinnabar_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_cinnabar_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_cinnabar_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_cinnabar_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_deepslate_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_deepslate_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_deepslate_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_deepslate_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_diorite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_diorite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_diorite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_diorite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_granite': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_granite_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_granite_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_granite_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_sulfur': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_sulfur_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_sulfur_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_sulfur_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_sulfur_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:polished_tuff': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_tuff_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_tuff_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_tuff_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:polished_tuff_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:popped_chorus_fruit': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:poppy': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:porkchop': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:portal': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:potato': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:potatoes': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:potent_sulfur': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:potion': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:powder_snow': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:powder_snow_bucket': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:powered_comparator': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:powered_repeater': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:prismarine': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_bricks_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_crystals': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_shard': { cat: 5, grp: 1, tier: 7, r: 2 },
   'minecraft:prismarine_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prismarine_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:prize_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pufferfish': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:pufferfish_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pufferfish_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pumpkin': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pumpkin_pie': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pumpkin_seeds': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:pumpkin_stem': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:purple_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:purple_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:purple_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purple_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:purple_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purpur_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purpur_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purpur_pillar': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:purpur_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:purpur_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:quartz': { cat: 5, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_block': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_ore': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_pillar': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:quartz_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:rabbit': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rabbit_foot': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rabbit_hide': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rabbit_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rabbit_stew': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:rail': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:raiser_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ravager_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:raw_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:raw_copper_block': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:raw_gold': { cat: 6, grp: 2, tier: 5, r: 1 },
   'minecraft:raw_gold_block': { cat: 4, grp: 2, tier: 5, r: 1 },
   'minecraft:raw_iron': { cat: 6, grp: 2, tier: 4, r: 1 },
   'minecraft:raw_iron_block': { cat: 4, grp: 2, tier: 4, r: 1 },
   'minecraft:recovery_compass': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:red_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:red_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_mushroom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_mushroom_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_nether_brick': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_nether_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_nether_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_nether_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_nether_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_sand': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_sandstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_sandstone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:red_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:red_tulip': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:red_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:redstone': { cat: 5, grp: 99, tier: 99, r: 1 },
   'minecraft:redstone_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:redstone_lamp': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:redstone_ore': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:redstone_torch': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:redstone_wire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:reeds': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:reinforced_deepslate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:repeater': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:repeating_command_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_brick': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:resin_clump': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:respawn_anchor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rib_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rose_bush': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:rotten_flesh': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:saddle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:salmon': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:salmon_bucket': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:salmon_spawn_egg': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:sand': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sandstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sandstone_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:scaffolding': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:scrape_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sculk': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sculk_catalyst': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sculk_sensor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sculk_shrieker': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sculk_vein': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sea_lantern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sea_pickle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:seagrass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sentry_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:shaper_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sheaf_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:shears': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:sheep_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:shelter_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:shield': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:short_dry_grass': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:short_grass': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:shroomlight': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:shulker_shell': { cat: 6, grp: 99, tier: 99, r: 2 },
   'minecraft:shulker_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:silence_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:silver_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:silverfish_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:skeleton_horse_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:skeleton_skull': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:skeleton_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:skull_banner_pattern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:skull_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:slime': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:slime_ball': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:slime_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:small_amethyst_bud': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:small_dripleaf_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:smithing_table': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:smoker': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:smooth_basalt': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_quartz': { cat: 5, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_quartz_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_quartz_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_quartz_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_red_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_red_sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_red_sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_red_sandstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_sandstone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_sandstone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_sandstone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_sandstone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_stone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_stone_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:smooth_stone_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:sniffer_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sniffer_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:snort_pottery_sherd': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:snout_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:snow': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:snow_golem_spawn_egg': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:snow_layer': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:snowball': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:soul_campfire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:soul_fire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:soul_lantern': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:soul_sand': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:soul_soil': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:soul_torch': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:spider_eye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:spider_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:spire_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:splash_potion': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:sponge': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:spore_blossom': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:spruce_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_chest_boat': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_leaves': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_sapling': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:spruce_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:spyglass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:squid_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:standing_banner': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:standing_sign': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:stick': { cat: 6, grp: 99, tier: 99, r: 0 },
   'minecraft:sticky_piston': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sticky_piston_arm_collision': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:stone': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_axe': { cat: 1, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_brick_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_bricks': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_button': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_hoe': { cat: 1, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_pickaxe': { cat: 1, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_pressure_plate': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_shovel': { cat: 1, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_spear': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:stone_sword': { cat: 0, grp: 1, tier: 7, r: 0 },
   'minecraft:stonecutter_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:stray_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:strider_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:string': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:stripped_acacia_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_acacia_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_bamboo_block': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_birch_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_birch_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_cherry_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_cherry_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_crimson_hyphae': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_crimson_stem': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_dark_oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_dark_oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_jungle_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_jungle_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_mangrove_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_mangrove_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_pale_oak_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_pale_oak_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_spruce_log': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_spruce_wood': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_warped_hyphae': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:stripped_warped_stem': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:structure_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:structure_void': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sugar': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sugar_cane': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:sulfur': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_brick_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_brick_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_brick_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_brick_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_bricks': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_cube_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_cube_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_double_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_slab': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_spike': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_stairs': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sulfur_wall': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:sunflower': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:suspicious_gravel': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:suspicious_sand': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:suspicious_stew': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:sweet_berries': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:sweet_berry_bush': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tadpole_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tadpole_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tall_dry_grass': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tall_grass': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:target': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tide_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tinted_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:tnt': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tnt_minecart': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:torch': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:torchflower': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:torchflower_crop': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:torchflower_seeds': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:totem_of_undying': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:trader_llama_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:trapdoor': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:trapped_chest': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:trial_key': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:trial_spawner': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:trident': { cat: 0, grp: 99, tier: 99, r: 3 },
   'minecraft:trip_wire': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tripwire_hook': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tropical_fish': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:tropical_fish_bucket': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:tropical_fish_spawn_egg': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:tube_coral': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tube_coral_block': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:tube_coral_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tube_coral_wall_fan': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:tuff': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_brick_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_brick_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_brick_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_brick_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_bricks': { cat: 6, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_double_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_slab': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_stairs': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:tuff_wall': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:turtle_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:turtle_helmet': { cat: 2, grp: 99, tier: 99, r: 5 },
   'minecraft:turtle_scute': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:turtle_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:twisting_vines': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:underwater_tnt': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:underwater_torch': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:undyed_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:unknown': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:unlit_redstone_torch': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:unpowered_comparator': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:unpowered_repeater': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:vault': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:verdant_froglight': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:vex_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:vex_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:villager_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:vindicator_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:vine': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wall_banner': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wall_sign': { cat: 6, grp: 0, tier: 99, r: 5 },
   'minecraft:wandering_trader_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:ward_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:warden_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:warped_button': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_door': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_double_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_fence': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_fence_gate': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_fungus': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_fungus_on_a_stick': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_hanging_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_hyphae': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_nylium': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_planks': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_pressure_plate': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_roots': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_shelf': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_slab': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_stairs': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_standing_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_stem': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_trapdoor': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_wall_sign': { cat: 6, grp: 0, tier: 8, r: 0 },
   'minecraft:warped_wart_block': { cat: 4, grp: 0, tier: 8, r: 0 },
   'minecraft:water': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:water_bucket': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:waterlily': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:waxed_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_exposed_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:waxed_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:waxed_oxidized_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_oxidized_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:waxed_weathered_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:waxed_weathered_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wayfinder_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:weathered_chiseled_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_bars': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_bulb': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_chain': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_chest': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_door': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_golem_statue': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_grate': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_lantern': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_copper_trapdoor': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_cut_copper': { cat: 6, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_cut_copper_stairs': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_double_cut_copper_slab': { cat: 4, grp: 2, tier: 6, r: 1 },
   'minecraft:weathered_lightning_rod': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:web': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:weeping_vines': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wet_sponge': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wheat': { cat: 6, grp: 99, tier: 99, r: 1 },
   'minecraft:wheat_seeds': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:white_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:white_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:white_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:white_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:white_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:white_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:white_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:white_tulip': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:white_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:wild_armor_trim_smithing_template': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wildflowers': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wind_charge': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:witch_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wither_rose': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wither_skeleton_skull': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wither_skeleton_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wither_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wolf_armor': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wolf_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_axe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_button': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_door': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_hoe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_pickaxe': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_pressure_plate': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_shovel': { cat: 1, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_spear': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:wooden_sword': { cat: 0, grp: 99, tier: 99, r: 5 },
   'minecraft:writable_book': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_bundle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_candle': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_candle_cake': { cat: 3, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_carpet': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_concrete': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:yellow_concrete_powder': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:yellow_dye': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_glazed_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:yellow_harness': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_shulker_box': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_stained_glass': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_stained_glass_pane': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:yellow_terracotta': { cat: 4, grp: 1, tier: 7, r: 0 },
   'minecraft:yellow_wool': { cat: 4, grp: 99, tier: 99, r: 5 },
   'minecraft:zoglin_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_head': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_horse_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_nautilus_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_pigman_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
   'minecraft:zombie_villager_spawn_egg': { cat: 6, grp: 99, tier: 99, r: 5 },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/patterns/patterns.js

```javascript
import { INVENTORY_SLOTS } from '../config.js';

export const applyChessPattern = (items, containerSize) => {
    const result = new Array(containerSize);
    for (let i = 0; i < containerSize; i++) result[i] = undefined;

    let idx = 0;
    const itemsLen = items.length;
    for (let i = 0; i < containerSize && idx < itemsLen; i += 2) {
        result[i] = items[idx++];
    }

    for (let i = 1; i < containerSize && idx < itemsLen; i += 2) {
        result[i] = items[idx++];
    }

    return result;
};

export const applyLinePattern = (items, containerSize) => {
    const ROW = INVENTORY_SLOTS.ROW;
    const result = new Array(containerSize);

    for (let i = 0; i < containerSize; i++) result[i] = undefined;
    const itemsLen = items.length;
    let idx = 0;

    for (let i = 0; i < containerSize && idx < itemsLen; i++) {
        if (Math.floor(i / ROW) % 2 === 0) result[i] = items[idx++];
    }

    for (let i = 0; i < containerSize && idx < itemsLen; i++) {
        if (Math.floor(i / ROW) % 2 !== 0) result[i] = items[idx++];
    }

    return result;
};

export const applyColumnPattern = (items, containerSize) => {
    const ROW = INVENTORY_SLOTS.ROW;
    const result = new Array(containerSize);

    for (let i = 0; i < containerSize; i++) result[i] = undefined;
    const itemsLen = items.length;
    let idx = 0;

    for (let i = 0; i < containerSize && idx < itemsLen; i++) {
        if ((i % ROW) % 2 === 0) result[i] = items[idx++];
    }

    for (let i = 0; i < containerSize && idx < itemsLen; i++) {
        if ((i % ROW) % 2 !== 0) result[i] = items[idx++];
    }

    return result;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/container.js

```javascript
import { cache } from '../../../shared/cache.js';
import { cloneWithAmountLike, compareItemsByMode } from './item.js';

const _getEnchantString = (item) => {
   const enchants = cache.getEnchantable(item)?.getEnchantments?.();
   if (!enchants || enchants.length === 0) return '';

   const parts = new Array(enchants.length);
   for (let i = 0; i < enchants.length; i++) {
      parts[i] = `${enchants[i].type.id}:${enchants[i].level}`;
   }

   parts.sort();
   return parts.join(',');
};

const buildStackKey = (item) => {
   if (!item?.typeId) return null;

   const enchStr = _getEnchantString(item);
   const lore = item.getLore?.();
   const loreStr = lore && lore.length > 0 ? JSON.stringify(lore) : '';
   const dur = cache.getDurability(item);
   const durStr = dur ? `${dur.damage ?? 0}/${dur.maxDurability ?? 0}` : '';

   if (!item.nameTag && !loreStr && !enchStr && !durStr) return item.typeId;

   return `${item.typeId}\x00${item.nameTag || ''}\x00${loreStr}\x00${enchStr}\x00${durStr}`;
};

export const sortAndMergeItems = (items, maxSize) => {
   const buckets = new Map();

   for (const it of items) {
      if (!it?.typeId) continue;

      const key = buildStackKey(it);
      if (!key) continue;

      const entry = buckets.get(key);

      if (entry) {
         entry.total += it.amount;
      } else {
         buckets.set(key, { ref: it, total: it.amount });
      }
   }

   const out = [];
   const maxAmountCache = new Map();
   const bucketValues = Array.from(buckets.values());

   for (const group of bucketValues) {
      const typeId = group.ref.typeId;
      let maxAmt = maxAmountCache.get(typeId);

      if (maxAmt === undefined) {
         maxAmt = group.ref.maxAmount ?? 64;
         maxAmountCache.set(typeId, maxAmt);
      }

      let remain = group.total;
      while (remain > 0 && out.length < maxSize) {
         const take = remain > maxAmt ? maxAmt : remain;
         out.push(cloneWithAmountLike(group.ref, take));
         remain -= take;
      }

      if (out.length >= maxSize) break;
   }

   const outLen = out.length;
   for (let i = outLen; i < maxSize; i++) {
      out.push(undefined);
   }
   return out;
};

export const isContainerSorted = (container, mode = 'type', startSlot = 0) => {
   let prev = null;
   let foundEmpty = false;
   const items = cache.getContainerItems(container);

   for (let i = startSlot; i < items.length; i++) {
      const cur = items[i];
      if (!cur) {
         foundEmpty = true;
         continue;
      }

      if (foundEmpty) return false;
      if (prev) {
         if (compareItemsByMode(prev, cur, mode) > 0) return false;
         if (prev.typeId === cur.typeId && prev.amount < (prev.maxAmount ?? 64) && cur.isStackableWith?.(prev)) return false;
      }
      prev = cur;
   }
   return true;
};

const buildEnchantFingerprint = (item) => _getEnchantString(item);

export const writeContainerDiff = (container, newItems, startSlot = 0) => {
   const items = cache.getContainerItems(container);
   const maxWrite = items.length - startSlot;
   const len = newItems.length < maxWrite ? newItems.length : maxWrite;

   for (let i = 0; i < len; i++) {
      const cur = items[startSlot + i];
      const nxt = newItems[i];

      if (!cur && !nxt) continue;
      if (cur && nxt && cur.typeId === nxt.typeId && cur.amount === nxt.amount && cur.nameTag === nxt.nameTag) {
         const curLore = cur.getLore?.();
         const nxtLore = nxt.getLore?.();
         const loreMatch = curLore && nxtLore ? JSON.stringify(curLore) === JSON.stringify(nxtLore) : !curLore?.length && !nxtLore?.length;
         if (loreMatch && buildEnchantFingerprint(cur) === buildEnchantFingerprint(nxt)) continue;
      }
      container.setItem(startSlot + i, nxt);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/formatter.js

```javascript
import { ItemComponentTypes } from '@minecraft/server';
import { cache } from '../../../shared/cache.js';

const _formatName = (typeId) => {
   const raw = typeId ? typeId.replace('minecraft:', '') : 'unknown';
   const parts = raw.split('_');
   let out = '';

   for (let i = 0; i < parts.length; i++) {
      if (i > 0) out += ' ';
      out += parts[i].charAt(0).toUpperCase() + parts[i].slice(1);
   }

   return out;
};

export const formatBlockName = (typeId) => _formatName(typeId);

export const getItemDisplayName = (item) => {
   if (!item?.typeId) return 'zzz';
   if (item.nameTag) return item.nameTag.toLowerCase();

   return _formatName(item.typeId).toLowerCase();
};

export const getItemDurability = (item) => {
   if (!item) return 0;
   const comp = cache.getDurability(item);

   if (!comp) return 100;
   const max = comp.maxDurability;

   if (!max) return 100;
   return ((max - (comp.damage || 0)) / max) * 100;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/item.js

```javascript
import { ItemComponentTypes } from '@minecraft/server';
import { cache } from '../../../shared/cache.js';
import { VanillaItems } from '../../../shared/vanillaItems.js';
import { CATEGORY_KEYWORDS, maxItemAmount } from '../config.js';
import { ItemCategories, RarityTiers } from '../data/rarity.js';
import { VanillaItemData } from '../data/vanillaItems.js';
import { getItemDisplayName, getItemDurability } from './formatter.js';

/**
 * @param {import('@minecraft/server').ItemStack | { typeId?: string } | null | undefined} item
 * @returns {boolean}
 */
export const isVanillaBlock = (item) => !!item?.typeId && VanillaItems.isValidBlock(item.typeId);

const getItemData = (item) => {
   if (!item?.typeId) return null;
   return VanillaItemData[item.typeId] ?? null;
};

const _WOOD_SET = new Set(['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped', 'wood']);
const _STONE_SET = new Set([
   'stone',
   'cobblestone',
   'andesite',
   'diorite',
   'granite',
   'deepslate',
   'blackstone',
   'basalt',
   'sandstone',
   'prismarine',
   'netherrack',
   'end_stone',
   'quartz',
   'tuff',
   'calcite',
   'dirt',
   'grass',
   'gravel',
   'sand',
   'clay',
   'obsidian',
   'bedrock',
   'ice',
   'snow',
   'terracotta',
   'concrete',
]);
const _METAL_TIER = { netherite: 2, diamond: 3, iron: 4, gold: 5, copper: 6, leather: 9 };
const _WOOD_SHAPE = /(chest|barrel|boat|bowl|sign|ladder|painting|item_frame|crafting_table|bookshelf|jukebox|note_block|frame)$/;
const _segments = (id) => id.split(/[^a-z0-9]+/);

const getItemCategory = (item) => {
   const d = getItemData(item);
   if (d) return d.cat;

   if (!item?.typeId) return ItemCategories.misc;

   const id = item.typeId.toLowerCase();

   for (const [keyword, category] of CATEGORY_KEYWORDS) {
      if (new RegExp(`\\b${keyword}\\b`).test(id)) return category;
   }

   if (/(sword|bow|crossbow|trident|mace)$/.test(id)) return ItemCategories.weapon;
   if (/(axe|pickaxe|shovel|hoe|shears|fishing_rod|brush|flint_and_steel|shield)$/.test(id)) return ItemCategories.tool;
   if (/(helmet|chestplate|leggings|boots|elytra)$/.test(id)) return ItemCategories.armor;
   if (/(ingot|nugget|gem|dust|shard|scrap|crystal|raw_|coal|redstone|lapis|emerald|diamond|iron_|gold_|copper_|netherite_|quartz|amethyst|glowstone)$/.test(id)) return ItemCategories.material;
   if (
      /(block|planks|log|stairs|slab|fence|wall|door|trapdoor|button|_plate|glass|sand|stone|cobble|brick|concrete|wool|carpet|leaves|grass|dirt|ore|obsidian|ice|snow|clay|terracotta|prismarine|end_stone|netherrack|basalt|blackstone|deepslate|andesite|diorite|granite)$/.test(
         id,
      )
   )
      return ItemCategories.block;
   if (/(stew|soup|potato|carrot|cookie|cake|melon|beetroot|fish|salmon|chorus_fruit|berry|apple|meat|bread|golden|potion|honey)$/.test(id)) return ItemCategories.food;
   if (isVanillaBlock(item)) return ItemCategories.block;

   return ItemCategories.misc;
};

export const getItemMaterialGroup = (item) => {
   const d = getItemData(item);
   if (d) return d.grp;

   if (!item?.typeId) return 99;

   const segs = _segments(item.typeId.toLowerCase());
   for (const s of segs) {
      if (_WOOD_SET.has(s)) return 0;
      if (_STONE_SET.has(s)) return 1;
      if (Object.prototype.hasOwnProperty.call(_METAL_TIER, s)) return 2;
   }
   if (_WOOD_SHAPE.test(item.typeId.toLowerCase())) return 0;

   return 99;
};

const getItemMaterialTier = (item) => {
   const d = getItemData(item);
   if (d) return d.tier;

   if (!item?.typeId) return 99;

   const segs = _segments(item.typeId.toLowerCase());
   for (const s of segs) {
      if (Object.prototype.hasOwnProperty.call(_METAL_TIER, s)) return _METAL_TIER[s];
      if (_WOOD_SET.has(s)) return 8;
      if (_STONE_SET.has(s)) return 7;
   }

   return 99;
};

const getItemRarity = (item) => {
   if (!item) return 999;

   const enchants = cache.getEnchantable(item);
   if (enchants?.getEnchantments?.()?.length > 0) return 4;

   const d = getItemData(item);
   if (d) return d.r;

   const curated = RarityTiers[item.typeId];
   if (curated !== undefined) return curated;

   const tier = getItemMaterialTier(item);
   if (tier <= 3) return 2;
   if (tier <= 6) return 1;
   if (tier <= 9) return 0;

   return 5;
};

const getEnchantCount = (item) => {
   if (!item) return 0;

   return cache.getEnchantable(item)?.getEnchantments?.()?.length ?? 0;
};

export const compareItemsByMode = (a, b, mode) => {
   if (!a && !b) return 0;
   if (!a) return 1;
   if (!b) return -1;

   const groupDiff = getItemMaterialGroup(a) - getItemMaterialGroup(b);
   if (groupDiff !== 0) return groupDiff;

   if (mode === 'asc' || mode === 'desc') {
      if (a.amount !== b.amount) {
         return mode === 'desc' ? b.amount - a.amount : a.amount - b.amount;
      }
      return a.typeId < b.typeId ? -1 : a.typeId > b.typeId ? 1 : 0;
   }

   if (mode === 'rarity') {
      const ra = getItemRarity(a);
      const rb = getItemRarity(b);
      if (ra !== rb) return rb - ra;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'stack') {
      const ma = a.maxAmount ?? 64;
      const mb = b.maxAmount ?? 64;
      if (ma !== mb) return mb - ma;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'tool') {
      const ca = getItemCategory(a);
      const cb = getItemCategory(b);
      if (ca !== cb) return ca - cb;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'name') {
      const na = getItemDisplayName(a);
      const nb = getItemDisplayName(b);
      if (na !== nb) return na < nb ? -1 : 1;
      return b.amount - a.amount;
   }

   if (mode === 'enchant') {
      const ea = getEnchantCount(a);
      const eb = getEnchantCount(b);
      if (ea !== eb) return eb - ea;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'material') {
      const ma = getItemMaterialTier(a);
      const mb = getItemMaterialTier(b);
      if (ma !== mb) return ma - mb;
      const ca = getItemCategory(a);
      const cb = getItemCategory(b);
      if (ca !== cb) return ca - cb;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'group') {
      const ga = getItemMaterialGroup(a);
      const gb = getItemMaterialGroup(b);
      if (ga !== gb) return ga - gb;
      const ca = getItemCategory(a);
      const cb = getItemCategory(b);
      if (ca !== cb) return ca - cb;
      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (mode === 'durability') {
      const hasDurA = !!cache.getComponent(a, ItemComponentTypes.Durability);
      const hasDurB = !!cache.getComponent(b, ItemComponentTypes.Durability);
      if (hasDurA !== hasDurB) return hasDurA ? -1 : 1;
      if (hasDurA && hasDurB) {
         const da = getItemDurability(a);
         const db = getItemDurability(b);
         if (Math.abs(da - db) > 0.1) return db - da;
      }

      if (a.typeId === b.typeId) return b.amount - a.amount;
      return a.typeId < b.typeId ? -1 : 1;
   }

   if (a.typeId !== b.typeId) return a.typeId < b.typeId ? -1 : 1;
   return b.amount - a.amount;
};

export const cloneWithAmountLike = (ref, amount) => {
   const safeAmount = amount < 1 ? 1 : amount > maxItemAmount ? maxItemAmount : amount;

   if (typeof ref.clone === 'function') {
      const c = ref.clone();
      c.amount = safeAmount;
      return c;
   }

   return cache.createItemStack(ref.typeId, safeAmount);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/mode.js

```javascript
import { defaultSortMode, SortModes } from '../config.js';

export const normalizeMode = (mode) => {
    let m = mode;
    if (typeof mode === 'number') {
        const keys = Object.keys(SortModes);
        m = keys[mode] ?? defaultSortMode;
    }

    const key = (m ?? defaultSortMode).toString().toLowerCase();
    const entry = SortModes[key] ?? SortModes.type;

    return entry?.value ?? defaultSortMode;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/CompleteJob.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { diamondId, icons, sounds, stripPrefix } from './config.js';
import { buildInventoryMap, getPlayerById, JOB_DURATION_TICKS, jobs, ownerNotifyMap, pendingDelivery, playerJobMap, saveData, showUI, stopTimer, timerMap, totalDiamond } from './Job.js';
import { showMainMenu } from './Menu.js';

const checkJobItems = (inv, job) => {
   const invMap = buildInventoryMap(inv);

   for (const item of job.items) {
      const have = invMap.get(item.id) ?? 0;

       if (have < item.amount) return `${stripPrefix(item.id)} (${have}/${item.amount})`;
   }

   return null;
};

const removeJobItems = (inv, job) => {
   for (const item of job.items) {
      let need = item.amount;
      const invItems = cache.getContainerItems(inv);

      for (let slotIndex = 0; slotIndex < invItems.length && need > 0; slotIndex++) {
         const it = invItems[slotIndex];

         if (!it || it.typeId !== item.id) continue;
         const take = Math.min(it.amount, need);
         if (take >= it.amount) {
            need -= it.amount;
            inv.setItem(slotIndex, undefined);
         } else {
            it.amount -= take;
            need -= take;
            inv.setItem(slotIndex, it);
         }
      }
   }
};

export const giveDiamond = (player, amount) => {
   if (!pcheck(player)) return false;

   const inv = cache.getInventory(player);
   if (!inv) return false;

   const invItems = cache.getContainerItems(inv);
   const invSize = invItems.length;
   let freeSpace = 0;
   for (let i = 0; i < invSize; i++) {
      const it = invItems[i];

      if (!it) {
         freeSpace += 64;
      } else if (it.typeId === diamondId) {
         freeSpace += 64 - it.amount;
      }
   }

   if (freeSpace < amount) {
      cache.sendMessage(player, '§c[x] ช่องเก็บของไม่เพียงพอสำหรับรับของที่ได้ (ต้องการที่ว่าง ' + amount + ' ช่อง)');
      return false;
   }

   let remaining = amount;

   for (let i = 0; i < invSize && remaining > 0; i++) {
      const it = invItems[i];

      if (it && it.typeId === diamondId) {
         const space = 64 - it.amount;

         if (space <= 0) continue;
         const add = Math.min(space, remaining);
         it.amount += add;
         remaining -= add;
         inv.setItem(i, it);
      }
   }

   for (let i = 0; i < invSize && remaining > 0; i++) {
      if (invItems[i]) continue;

      const size = Math.min(64, remaining);
      inv.setItem(i, cache.createItemStack(diamondId, size));
      remaining -= size;
   }
   return true;
};

const addOwnerNotify = (ownerId, jobId_) => {
   if (!ownerNotifyMap.has(ownerId)) ownerNotifyMap.set(ownerId, new Set());
   ownerNotifyMap.get(ownerId).add(jobId_);
};

export function completeJob(player) {
   if (!pcheck(player)) return;

   const activeJobId = playerJobMap.get(player.id);

   if (activeJobId === undefined) {
          cache.playSound(player, sounds.fizz);
      cache.sendMessage(player, '[Job] ไม่มีงานที่กำลังดำเนินการอยู่');
      showMainMenu(player);
      return;
   }

   let job = null;

   for (const currentJob of jobs) {
      if (currentJob.id === activeJobId) {
         job = currentJob;
         break;
      }
   }

   if (!job) {
      stopTimer(player.id);
      playerJobMap.delete(player.id);
      cache.sendMessage(player, '[Job] ไม่มีงานที่กำลังดำเนินการอยู่');
      return;
   }

   const inv = cache.getInventory(player);
   if (!inv) return;
   const total = totalDiamond(job);
   const invMap = buildInventoryMap(inv);

   const t = timerMap.get(player.id);
   let timeStr = 'N/A';

   if (t) {
      const secs = Math.ceil((JOB_DURATION_TICKS - (system.currentTick - t.startTick)) / 20);

      const m = Math.floor(secs / 60);
      const s = secs % 60;

      timeStr = `${m}:${String(s).padStart(2, '0')}`;
   }

   let body = `ผู้ว่าจ้าง: ${job.ownerName}\nของที่ได้: ${total} เพชร\nเวลาที่เหลือ: ${timeStr}\n\nไอเทมที่ต้องการ:\n`;

   for (const item of job.items) {
      const have = invMap.get(item.id) ?? 0;
      const ok = have >= item.amount;

       body += `${ok ? '[ครบ] ' : '[ขาด] '}${stripPrefix(item.id)} ${have}/${item.amount} (ของที่ได้ ${item.diamond} เพชร)\n`;
   }

   showActiveJobForm(player, job, body, total);
}

function showActiveJobForm(player, job, body, total) {
   if (!pcheck(player)) return;

   const form = new ActionFormData();
   form.title('งานที่กำลังดำเนินการ');
   form.body(body);
    form.button('ส่งงาน', icons.confirm);
    form.button('ยกเลิกงาน', icons.cancel);
   form.button('ย้อนกลับ');

   showUI(player, form, (res) => {
       if (res.selection === 2) {
          cache.playSound(player, sounds.orb);
          showMainMenu(player);
          return;
       }

      if (res.selection === 1) {
          cache.playSound(player, sounds.vaultDeactivate);
         showCancelConfirmForm(player, job);
         return;
      }

      if (!pcheck(player)) return;

      const inv = cache.getInventory(player);
      if (!inv) return;
      const missing = checkJobItems(inv, job);

       if (missing) {
          cache.playSound(player, sounds.fizz);
          cache.sendMessage(player, `[Job] รายการที่ยังไม่ครบ: ${missing}`);
         return;
      }

      if (!giveDiamond(player, total)) {
         return;
      }

      removeJobItems(inv, job);

      const deliveryItems = [];
      for (const item of job.items) {
         deliveryItems.push({ id: item.id, amount: item.amount });
      }

      pendingDelivery.set(job.id, {
         ownerName: job.ownerName,
         items: deliveryItems,
      });

      addOwnerNotify(job.owner, job.id);

      stopTimer(player.id);
      playerJobMap.delete(player.id);

      job.status = 'done';
      saveData();

       cache.playSound(player, sounds.fireworkTwinkle);
      cache.sendMessage(player, `[Job] งานเสร็จสมบูรณ์ ได้รับ ${total} เพชร`);

      const owner = getPlayerById(job.owner);
      if (pcheck(owner)) {
         cache.sendMessage(owner, `[Job] ${player.name} จัดส่งงานของคุณเรียบร้อยแล้ว! ไปที่ “รับไอเทมจัดส่ง” เพื่อรับไอเท็มของคุณ`);
      }
   });
}

function showCancelConfirmForm(player, job) {
   if (!pcheck(player)) return;

   const form = new ActionFormData();
   form.title('ต้องการยกเลิกการจัดส่งหรือไม่?');
   form.body('คุณแน่ใจหรือไม่ว่าต้องการยกเลิกการจัดส่งนี้?\n' + 'คำสั่งซื้อจะถูกส่งกลับไปยัง “งานจัดส่งที่พร้อมรับ”\n');

    form.button('ใช่, ยกเลิกเลย', icons.cancel);
    form.button('ไม่, ทำงานต่อ', icons.confirm);

    showUI(player, form, (res) => {
       if (res.selection === 1) {
          cache.playSound(player, sounds.orb);
         completeJob(player);
         return;
      }

      stopTimer(player.id);
      playerJobMap.delete(player.id);

      job.status = 'open';
      job.takenBy = null;
      saveData();

      if (pcheck(player)) {
         cache.sendMessage(player, '[Job] คุณได้ยกเลิกการจัดส่งเรียบร้อยแล้ว งานถูกนำกลับเข้าสู่ “งานจัดส่งที่พร้อมรับ” อีกครั้ง');
      }

      const owner = getPlayerById(job.owner);
      if (pcheck(owner)) {
         cache.sendMessage(owner, `[Job] ${player.name} คุณได้ยกเลิกการจัดส่งแล้ว งานถูกส่งกลับไปยัง “งานจัดส่งที่พร้อมรับ”`);
      }
   });
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/config.js

```javascript
export const moduleTag = 'Job';
export const vanillaPrefix = 'minecraft:';

export const diamondId = 'minecraft:diamond';

export const maxPlayerJobs = 5;
export const maxJobItems = 5;
export const maxItemAmount = 420;
export const maxDiamondReward = 64;

export const jobDurationTicks = 20 * 60 * 20;

export const storageKeys = {
   JOBS: 'jobs_data_jobs',
   JOB_ID: 'jobs_data_jobId',
   RIDER_MAP: 'jobs_data_riderMap',
   TIMERS: 'jobs_data_timers',
   PENDING: 'jobs_data_pending',
   NOTIFY: 'jobs_data_notify',
};

export const sounds = {
   fizz: 'random.fizz',
   orb: 'random.orb',
   vaultDeactivate: 'vault.deactivate',
   fireworkTwinkle: 'firework.twinkle',
   chestClosed: 'random.chestclosed',
   chestOpen: 'random.chestopen',
   falsePermissions: 'block.false_permissions',
   stonecutterResult: 'ui.stonecutter.take_result',
   barrelClose: 'block.barrel.close',
   anvilUse: 'random.anvil_use',
   bookPageTurn: 'item.book.page_turn',
   villagerIdle: 'mob.villager.idle',
   barrelOpen: 'block.barrel.open',
   ejectItem: 'trial_spawner.eject_item',
};

export const icons = {
   confirm: 'textures/ui/confirm',
   cancel: 'textures/ui/cancel',
   none: 'textures/ui/icon_none',
   debug: 'textures/ui/debug_glyph_color',
   mashup: 'textures/ui/MashupIcon',
   muteOff: 'textures/ui/mute_off',
   muteOn: 'textures/ui/mute_on',
   myContent: 'textures/ui/sidebar_icons/my_content',
   friends: 'textures/ui/FriendsDiversity',
   envelope: 'textures/ui/Envelope',
   howToPlay: 'textures/ui/how_to_play_button_default_light',
   gift: 'textures/ui/promo_gift_small_yellow',
   deals: 'textures/ui/icon_deals',
   newConfirm: 'textures/ui/New_confirm_Hover',
};

export const getIconForItem = (typeId) => {
   const id = typeId.startsWith(vanillaPrefix) ? typeId.slice(vanillaPrefix.length) : typeId.split(':')[1] ?? typeId;
   return `textures/items/${id}`;
};

export const stripPrefix = (typeId) => typeId.replace(vanillaPrefix, '');
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/CreateJob.js

```javascript
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { diamondId, getIconForItem, icons, maxDiamondReward, maxItemAmount, maxJobItems, maxPlayerJobs, sounds, stripPrefix } from './config.js';
import { amountMap, buildInventoryMap, countItem, createJobData, jobs, selectedMap, showUI } from './Job.js';
import { showMainMenu } from './Menu.js';

const getIcon = (typeId) => getIconForItem(typeId);

const formatName = (id) => {
   const parts = id.split(':');

   return (parts.length > 1 ? parts[1] : id).replace(/_/g, ' ');
};

const searchBlock = (player) => {
   if (!pcheck(player)) return;

   const inv = cache.getInventory(player);
   if (!inv) return;

   const invMap = buildInventoryMap(inv);

       if (invMap.size === 0) {
          cache.playSound(player, sounds.fizz);
          cache.sendMessage(player, '[Job] ไม่พบไอเท็มในคลัง');
      createJob(player);
      return;
   }

   const selectedList = selectedMap.get(player.id) ?? [];

   const found = Array.from(invMap.keys())
      .sort((a, b) => formatName(a).localeCompare(formatName(b)))
      .slice(0, 50);

   const form = new ActionFormData();
    form.title(`เลือกไอเทม (${selectedList.length}/${maxJobItems})`);
   form.button('ย้อนกลับ');

   const foundLen = found.length;

   for (let i = 0; i < foundLen; i++) {
      const id = found[i];
      let count = 0;
      const selLen = selectedList.length;

      for (let j = 0; j < selLen; j++) {
         if (selectedList[j] === id) count++;
      }

       form.button(`${count > 0 ? `§9[${count}] ` : ''}${stripPrefix(id)}`, getIcon(id));
   }

   showUI(player, form, (res) => {
      if (res.selection === 0) {
          cache.playSound(player, sounds.chestClosed);
         createJob(player);
         return;
      }

      const chosen = found[res.selection - 1];
      if (!chosen) return;

      const list = [];
      const slen = selectedList.length;

      for (let i = 0; i < slen; i++) list.push(selectedList[i]);

       if (list.length >= maxJobItems) {
          cache.playSound(player, sounds.falsePermissions);
          if (pcheck(player)) cache.sendMessage(player, `[Job] เลือกได้สูงสุด ${maxJobItems} ไอเท็ม`);
         searchBlock(player);
         return;
      }

       if ((invMap.get(chosen) ?? 0) === 0) {
          cache.playSound(player, sounds.fizz);
          if (pcheck(player)) cache.sendMessage(player, '[Job] คุณไม่มีไอเท็มนี้');
         searchBlock(player);
         return;
      }

      let isDuplicate = false;
      for (let i = 0; i < slen; i++) {
         if (list[i] === chosen) {
            isDuplicate = true;
            break;
         }
      }

       if (isDuplicate) {
          cache.playSound(player, sounds.fizz);
          if (pcheck(player)) cache.sendMessage(player, '[Job] คุณได้เลือกไอเท็มนี้ไปแล้ว');
         searchBlock(player);
         return;
      }

      list.push(chosen);

      selectedMap.set(player.id, list);
      searchBlock(player);
   });
};

export function createJob(player) {
   if (!pcheck(player)) return;

   const activeJobs = [];
   const jLen = jobs.length;

   for (let i = 0; i < jLen; i++) {
      if (jobs[i].owner === player.id) activeJobs.push(jobs[i]);
   }

    if (activeJobs.length >= maxPlayerJobs) {
       cache.playSound(player, sounds.falsePermissions);
       cache.sendMessage(player, `[Job] จำนวนงานสูงสุดที่สร้างได้คือ ${maxPlayerJobs} งาน`);
      showMainMenu(player);
      return;
   }

   const selected = selectedMap.get(player.id) ?? [];
   const itemCount = selected.length === 0 ? 1 : selected.length;

   const form = new ActionFormData();
   form.title('สร้างคำสั่งจัดส่ง');
   form.body('กดที่ไอเทมเพื่อนำออก  |  กดค้นหาเพื่อเพิ่มไอเทม');
   form.button('ค้นหาไอเทม');

    if (selected.length === 0) {
       form.label(`เลือกแล้ว (0/${maxJobItems})`);
       form.button('ยังไม่ได้เลือกไอเท็ม', icons.none);
    } else {
       form.label(`เลือกแล้ว (${selected.length}/${maxJobItems})  กดเพื่อนำออก`);
       const sLen = selected.length;

       for (let i = 0; i < sLen; i++) {
           form.button(stripPrefix(selected[i]), getIcon(selected[i]));
        }
    }

    const nextIndex = 1 + itemCount;
   const backIndex = nextIndex + 1;
   form.button('ถัดไป > กำหนดจำนวน');
   form.divider();
   form.button('ย้อนกลับ');

   showUI(player, form, (res) => {
      if (!pcheck(player)) return;
      if (res.selection === 0) {
          cache.playSound(player, sounds.chestOpen);
         searchBlock(player);
      } else if (res.selection === nextIndex) {
         if (selected.length === 0) {
             cache.playSound(player, sounds.fizz);
            cache.sendMessage(player, '[Job] กรุณาเลือกอย่างน้อย 1 ไอเท็ม');
            createJob(player);
            return;
         }
         const inv = cache.getInventory(player);
         if (!inv) return;
         const invMap = buildInventoryMap(inv);

         let missing = null;
         const sLen2 = selected.length;
         for (let i = 0; i < sLen2; i++) {
            if ((invMap.get(selected[i]) ?? 0) === 0) {
               missing = selected[i];
               break;
            }
         }

          if (missing) {
             cache.playSound(player, sounds.fizz);
             cache.sendMessage(player, `[Job] ไม่พบไอเท็มในคลังแล้ว: ${stripPrefix(missing)}`);

            const filtered = [];
            for (let i = 0; i < sLen2; i++) {
               if (selected[i] !== missing) filtered.push(selected[i]);
            }
            selectedMap.set(player.id, filtered);
            createJob(player);
            return;
         }

         cache.playSound(player, sounds.stonecutterResult);
         openAmountForm(player);
      } else if (res.selection === backIndex) {
         selectedMap.delete(player.id);
         amountMap.delete(player.id);
          cache.playSound(player, sounds.barrelClose);
         showMainMenu(player);
      } else if (res.selection >= 1 && res.selection < nextIndex) {
         const filtered = [];
         const removeIdx = res.selection - 1;
         const sLen3 = selected.length;

         for (let i = 0; i < sLen3; i++) {
            if (i !== removeIdx) filtered.push(selected[i]);
         }

         selectedMap.set(player.id, filtered);
         createJob(player);
      }
   });
}

const openAmountForm = (player) => {
   if (!pcheck(player)) return;

   const selected = selectedMap.get(player.id) ?? [];
   if (selected.length === 0) {
      createJob(player);
      return;
   }

   const currentAmounts = amountMap.get(player.id) ?? [];
   const modal = new ModalFormData();
   modal.title('กำหนดจำนวน');

   const sLen = selected.length;
   for (let i = 0; i < sLen; i++) {
      const id = selected[i];
       const displayName = stripPrefix(id);
      const current = currentAmounts[i] ?? {};

       modal.textField(`${displayName} จำนวนไอเทมที่ต้องการ (1-${maxItemAmount})`, 'ระบุจำนวน...', { defaultValue: String(current.amount ?? 1) });

       modal.slider(`Diamond จำนวนเพชรที่ต้องการ  (1-${maxDiamondReward})`, 1, maxDiamondReward, {
         valueStep: 1,
         defaultValue: current.diamond ?? 1,
      });
   }

   modal.submitButton('ถัดไป > ยืนยัน');

   showUI(player, modal, (res) => {
      const values = res.formValues ?? [];
      const newAmounts = [];
      let idx = 0;

      const len = selected.length;
      for (let i = 0; i < len; i++) {
         let amount = parseInt(values[idx++]);
         let diamond = values[idx++];

         if (!Number.isFinite(amount) || amount < 1) amount = 1;
          if (amount > maxItemAmount) amount = maxItemAmount;
          if (!Number.isFinite(diamond) || diamond < 1) diamond = 1;
          if (diamond > maxDiamondReward) diamond = maxDiamondReward;

         newAmounts.push({ amount, diamond });
      }

       amountMap.set(player.id, newAmounts);
       cache.playSound(player, sounds.stonecutterResult);
       openConfirmForm(player);
   });
};

const openConfirmForm = (player) => {
   if (!pcheck(player)) return;
   const selected = selectedMap.get(player.id) ?? [];
   const amounts = amountMap.get(player.id) ?? [];

   let total = 0;
   let body = 'ยืนยันคำสั่งจัดส่ง:\n\n';

   const sLen = selected.length;
   for (let i = 0; i < sLen; i++) {
      const id = selected[i];
      const data = amounts[i] ?? {};
      const amount = data.amount ?? 1;
      const diamond = data.diamond ?? 1;
      total += diamond;
       body += `- ${stripPrefix(id)} จำนวน ${amount} ชิ้น (ของที่ได้รับ ${diamond} เพชร)\n`;
   }

   const inv = cache.getInventory(player);
   if (!inv) return;
   const haveDiam = countItem(inv, diamondId);
   body += `\nของที่ได้รับทั้งหมด: ${total} เพชร`;
   body += `\nเพชรของคุณ: ${haveDiam} / ${total}`;

   const form = new ActionFormData();
   form.title('ยืนยันคำสั่งจัดส่ง');
   form.body(body);
    form.button('ยืนยันคำสั่ง', icons.confirm);
    form.button('ย้อนกลับ (แก้ไข)', icons.debug);
    form.button('ยกเลิก', icons.cancel);

   showUI(player, form, (res) => {
      if (!pcheck(player)) return;
      if (res.selection === 1) {
          cache.playSound(player, sounds.orb);
         openAmountForm(player);
         return;
      }
      if (res.selection === 2) {
         selectedMap.delete(player.id);
         amountMap.delete(player.id);
          cache.playSound(player, sounds.vaultDeactivate);
          showMainMenu(player);
          return;
       }

       const inv2 = cache.getInventory(player);
       if (!inv2) return;
       const haveDiam2 = countItem(inv2, diamondId);

       if (haveDiam2 < total) {
          cache.playSound(player, sounds.falsePermissions);
          const warnForm = new ActionFormData();
          warnForm.title('เพชรไม่เพียงพอ');
          warnForm.body(`ต้องการ: ${total} เพชร\n` + `มีอยู่: ${haveDiam2} เพชร\n` + `ขาดอีก: ${total - haveDiam2} เพชร`);

          warnForm.button('ย้อนกลับ (แก้ไขของที่ได้รับ)', icons.debug);

          warnForm.button('ยกเลิกคำสั่ง', icons.cancel);
          showUI(player, warnForm, (r) => {
             if (r.selection === 0) openAmountForm(player);
             else {
                selectedMap.delete(player.id);
                amountMap.delete(player.id);
                cache.playSound(player, sounds.vaultDeactivate);
               showMainMenu(player);
            }
         });
         return;
      }

      let need = total;
      const invItems = cache.getContainerItems(inv2);
      for (let i = 0; i < invItems.length && need > 0; i++) {
         const it = invItems[i];
         if (!it || it.typeId !== diamondId) continue;
         const take = Math.min(it.amount, need);
         if (take >= it.amount) {
            need -= it.amount;
            inv2.setItem(i, undefined);
         } else {
            it.amount -= take;
            need -= take;
            inv2.setItem(i, it);
         }
      }

      const mapItems = [];
      for (let i = 0; i < sLen; i++) {
         const data = amounts[i] ?? {};
         mapItems.push({
            id: selected[i],
            amount: data.amount ?? 1,
            diamond: data.diamond ?? 1,
         });
      }

      createJobData({
         owner: player.id,
         ownerName: player.name,
         items: mapItems,
         status: 'open',
         takenBy: null,
      });
      selectedMap.delete(player.id);
      amountMap.delete(player.id);

       cache.playSound(player, sounds.anvilUse);
      cache.sendMessage(player, `[Job] สร้างคำสั่งจัดส่งสำเร็จแล้ว ระบบได้หัก ${total} เพชร`);
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/EditJob.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { icons, sounds, stripPrefix } from './config.js';
import { giveDiamond } from './CompleteJob.js';
import { deleteJobData, getPlayerById, JOB_DURATION_TICKS, jobs, playerJobMap, showUI, stopTimer, timerMap, totalDiamond } from './Job.js';
import { showMainMenu } from './Menu.js';

const refundOwner = (job) => {
   const owner = getPlayerById(job.owner);
   const total = totalDiamond(job);
   if (pcheck(owner)) {
      giveDiamond(owner, total);
      cache.sendMessage(owner, `[Job] ได้ทำการคืน ${total} เพชรแล้ว เนื่องจากยกเลิกงาน`);
   }
};

export function editJobs(player) {
   if (!pcheck(player)) return;

   const myJobs = [];

   for (const job of jobs) {
      if (job.owner === player.id) myJobs.push(job);
   }

   const form = new ActionFormData();
   form.title('รายการคำสั่งของฉัน');

   if (myJobs.length === 0) {
      form.body('คุณไม่มีรายการคำสั่งที่กำลังดำเนินการ');
      form.button('ย้อนกลับ');
      showUI(player, form, () => {
          cache.playSound(player, sounds.bookPageTurn);
          showMainMenu(player);
       });
       return;
    }

    form.body('เลือกรายการคำสั่งเพื่อจัดการ:');

   const myJobsLen = myJobs.length;
   for (let i = 0; i < myJobsLen; i++) {
      const job = myJobs[i];
      const statusText = job.status === 'open' ? '[กำลังรับสมัคร]' : job.status === 'taken' ? '[มีผู้รับงานแล้ว]' : '[เสร็จสิ้น]';
      form.button(`${statusText} ${job.items.length} ชิ้น  | ของที่ได้รับ ${totalDiamond(job)} เพชร`);
   }

   form.button('ย้อนกลับ');

   showUI(player, form, (res) => {
      const backIdx = myJobs.length;
      if (res.selection === backIdx) {
       cache.playSound(player, sounds.bookPageTurn);
       showMainMenu(player);
       return;
    }

    const jobIdx = res.selection;
      const job = myJobs[jobIdx];

      if (job) {
          cache.playSound(player, sounds.orb);
         openManageJobDetail(player, job);
      }
   });
}

const openManageJobDetail = (player, job) => {
   if (!pcheck(player)) return;

   const statusText = job.status === 'open' ? 'กำลังรับสมัคร' : job.status === 'taken' ? 'มีผู้รับงานแล้ว' : 'เสร็จสิ้น';

   let body = `สถานะ: ${statusText}\n\n`;
   for (const item of job.items) {
       body += `- ${stripPrefix(item.id)} จำนวน ${item.amount} ชิ้น  (ของที่ได้รับ ${item.diamond} เพชร)\n`;
   }

   if (job.status === 'taken') {
      const rider = getPlayerById(job.takenBy);
      const t = timerMap.get(job.takenBy);
      let timeLeft = '';

      if (t) {
         const secs = Math.ceil((JOB_DURATION_TICKS - (system.currentTick - t.startTick)) / 20);
         const m = Math.floor(secs / 60),
            s = secs % 60;
         timeLeft = ` (เหลือเวลา ${m}:${String(s).padStart(2, '0')})`;
      }

      body += `\nคนส่ง: ${rider ? rider.name : 'ไม่ทราบชื่อ (ออฟไลน์)'}${timeLeft}`;
   }

   const canDelete = job.status === 'open' || job.status === 'taken';
   const form = new ActionFormData();
   form.title('จัดการคำสั่ง');
   form.body(body);

   if (canDelete) {
       form.button('ยกเลิกคำสั่ง', icons.cancel);
      form.button('ย้อนกลับ');
   } else {
      form.button('ย้อนกลับ');
   }

   showUI(player, form, (res) => {
      if (canDelete && res.selection === 0) {
         if (job.status === 'taken' && job.takenBy) {
            const rider = getPlayerById(job.takenBy);
            if (pcheck(rider)) cache.sendMessage(rider, '[Job] งานนี้ถูกยกเลิกโดยเจ้าของแล้ว');
            stopTimer(job.takenBy);
            playerJobMap.delete(job.takenBy);
         }

         refundOwner(job);
         deleteJobData(job.id);
         if (pcheck(player)) cache.sendMessage(player, '[Job] คำสั่งถูกยกเลิกเรียบร้อยแล้ว');
          cache.playSound(player, sounds.vaultDeactivate);
         editJobs(player);
      } else {
          cache.playSound(player, sounds.bookPageTurn);
         editJobs(player);
      }
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/Job.js

```javascript
import { system } from '@minecraft/server';
import { logError } from '../../events/logger.js';
import { Registry } from '../../events/registry.js';
import { cache } from '../../shared/cache.js';
import { Database } from '../../shared/database.js';
import { pcheck } from './../../shared/player.js';
import { jobDurationTicks, moduleTag, storageKeys } from './config.js';
import { showMainMenu } from './Menu.js';

export const jobs = [];
let nextJobId = 0;

export const amountMap = new Map();
export const selectedMap = new Map();
export const playerJobMap = new Map();
export const timerMap = new Map();
export const pendingDelivery = new Map();
export const ownerNotifyMap = new Map();

let isDirty = false;
let saveScheduled = false;

export const saveData = () => {
   isDirty = true;
   if (saveScheduled) return;
   saveScheduled = true;
   system.run(() => {
      saveScheduled = false;
      if (!isDirty) return;
      isDirty = false;
      try {
         cache.setDynamicProperty(storageKeys.JOBS, JSON.stringify(jobs));
         cache.setDynamicProperty(storageKeys.JOB_ID, nextJobId);
         cache.setDynamicProperty(storageKeys.RIDER_MAP, JSON.stringify(Array.from(playerJobMap.entries())));
         const timerEntries = Array.from(timerMap.entries()).map(([k, v]) => [k, { startTick: v.startTick }]);
         cache.setDynamicProperty(storageKeys.TIMERS, JSON.stringify(timerEntries));
         cache.setDynamicProperty(storageKeys.PENDING, JSON.stringify(Array.from(pendingDelivery.entries())));
         const notifyEntries = Array.from(ownerNotifyMap.entries()).map(([k, v]) => [k, Array.from(v)]);
         cache.setDynamicProperty(storageKeys.NOTIFY, JSON.stringify(notifyEntries));
      } catch (error) {
         logError(moduleTag, 'Save Error', error);
      }
   });
};

// Each key is parsed on its own, so one broken JSON value cannot drop the rest.
const loadJobData = () => {
   try {
      const jobsData = Database.loadGlobal(storageKeys.JOBS, []);
      if (Array.isArray(jobsData)) {
         jobs.length = 0;
         jobs.push(...jobsData);
      }

      const jobIdData = cache.getDynamicProperty(storageKeys.JOB_ID);
      if (typeof jobIdData === 'number') {
         nextJobId = jobIdData;
      }

      const riderData = Database.loadGlobal(storageKeys.RIDER_MAP, []);
      if (Array.isArray(riderData)) {
         riderData.forEach(([k, v]) => playerJobMap.set(k, v));
      }

      const timerData = Database.loadGlobal(storageKeys.TIMERS, []);
      if (Array.isArray(timerData)) {
         timerData.forEach(([k, v]) => timerMap.set(k, v));
      }

      const pendingData = Database.loadGlobal(storageKeys.PENDING, []);
      if (Array.isArray(pendingData)) {
         pendingData.forEach(([k, v]) => pendingDelivery.set(k, v));
      }

      const notifyData = Database.loadGlobal(storageKeys.NOTIFY, []);
      if (Array.isArray(notifyData)) {
         notifyData.forEach(([k, v]) => ownerNotifyMap.set(k, new Set(v)));
      }
   } catch (error) {
      logError(moduleTag, 'Load Error', error);
   }
};

const MAX_JOBS = 500;

export const createJobData = (job) => {
   job.id = nextJobId++;
   jobs.push(job);
   if (jobs.length > MAX_JOBS) jobs.splice(0, jobs.length - MAX_JOBS);
   saveData();
};

export const deleteJobData = (id) => {
   const len = jobs.length;
   for (let i = 0; i < len; i++) {
      if (jobs[i].id === id) {
         jobs.splice(i, 1);
         break;
      }
   }
   saveData();
};

export const showUI = (player, form, callback) => {
   system.run(() => {
      if (!pcheck(player)) return;
      form
         .show(player)
         .then((res) => {
            if (!res || res.canceled) return;
            callback(res);
         })
         .catch((error) => logError('Job', 'UI Error', error));
   });
};

export const countItem = (inv, typeId) => {
   let count = 0;
   const items = cache.getContainerItems(inv);
   for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it && it.typeId === typeId) count += it.amount;
   }
   return count;
};

export const buildInventoryMap = (inv) => {
   const map = new Map();
   const items = cache.getContainerItems(inv);
   for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it) continue;
      map.set(it.typeId, (map.get(it.typeId) ?? 0) + it.amount);
   }
   return map;
};

export const getPlayerById = (id) => {
   // ใช้ Registry ในการดึงข้อมูลผู้เล่นแบบ O(1) เพื่อลดภาระการประมวลผลแทนการวนลูปแบบ O(N)
   return Registry.get(id)?.player ?? null;
};

export const totalDiamond = (job) => {
   let sum = 0;
   for (const item of job.items) {
      sum += item.diamond;
   }
   return sum;
};

export const stopTimer = (riderId) => {
   const t = timerMap.get(riderId);
   if (!t) return;
   if (t.intervalId !== undefined) system.clearRun(t.intervalId);
   timerMap.delete(riderId);
};

export const hasOwnerNotify = (ownerId) => {
   return (ownerNotifyMap.get(ownerId)?.size ?? 0) > 0;
};

export const JOB_DURATION_TICKS = jobDurationTicks;

export const onJobItemUse = (event) => {
   const source = event.source;
   if (pcheck(source)) showMainMenu(source);
};

export const onJobPlayerLeave = (playerId) => {
   selectedMap.delete(playerId);
   amountMap.delete(playerId);
   playerJobMap.delete(playerId);
   pendingDelivery.delete(playerId);
   ownerNotifyMap.delete(playerId);
};

system.run(() => {
   loadJobData();
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/Menu.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { completeJob } from './CompleteJob.js';
import { icons, sounds, stripPrefix } from './config.js';
import { createJob } from './CreateJob.js';
import { editJobs } from './EditJob.js';
import { deleteJobData, hasOwnerNotify, ownerNotifyMap, pendingDelivery, playerJobMap, saveData, showUI } from './Job.js';
import { viewJobs } from './ViewJob.js';

const giveItems = (player, items) => {
   if (!pcheck(player)) return;

   const inv = cache.getInventory(player);
   if (!inv) return;

   const dim = player.dimension;
   const loc = player.location;

   const invItems = cache.getContainerItems(inv);
   const itemsLen = items.length;
   for (let i = 0; i < itemsLen; i++) {
      const item = items[i];
      let remaining = item.amount;
      const typeId = item.id;

      for (let j = 0; j < invItems.length && remaining > 0; j++) {
         const it = invItems[j];
         if (!it || it.typeId !== typeId) continue;

         const space = it.maxAmount - it.amount;
         if (space <= 0) continue;

         const add = Math.min(space, remaining);
         it.amount += add;
         remaining -= add;
         inv.setItem(j, it);
      }

      for (let j = 0; j < invItems.length && remaining > 0; j++) {
         if (invItems[j]) continue;

         const newItem = cache.createItemStack(typeId, 1);
         const size = Math.min(newItem.maxAmount, remaining);
         newItem.amount = size;
         inv.setItem(j, newItem);
         remaining -= size;
      }

      while (remaining > 0) {
         const newItem = cache.createItemStack(typeId, 1);
         const size = Math.min(newItem.maxAmount, remaining);
         newItem.amount = size;
         dim.spawnItem(newItem, loc);
         remaining -= size;
      }
   }
};

function receiveItems(player) {
   if (!pcheck(player)) return;

   const pendingIds = ownerNotifyMap.get(player.id);

   if (!pendingIds || pendingIds.size === 0) {
      cache.sendMessage(player, '[Job] ไม่มีไอเท็มให้รับ');
      const form = new ActionFormData();
      form.title('รับไอเทม');
      form.body('ไม่มีไอเทมให้รับในขณะนี้');
      form.button('ย้อนกลับ');
      showUI(player, form, () => {
         cache.playSound(player, sounds.barrelClose);
         showMainMenu(player);
      });
      return;
   }

   const form = new ActionFormData();

   const allItems = [];
   for (const jid of pendingIds) {
      const delivery = pendingDelivery.get(jid);

      if (!delivery) continue;
      const itemsLen = delivery.items.length;

      for (let i = 0; i < itemsLen; i++) {
         allItems.push(delivery.items[i]);
      }
   }

   let body = 'ไอเทมจากงานที่เสร็จสิ้นแล้ว:\n\n';
   const allItemsLen = allItems.length;

   for (let i = 0; i < allItemsLen; i++) {
      const item = allItems[i];
      body += `- ${stripPrefix(item.id)} x${item.amount}\n`;
   }
   body += '\nกดรับเพื่อรวบรวมไอเทมทั้งหมด';

   form.title('รับไอเทม');
   form.body(body);
   form.button('รับทั้งหมด', icons.gift);
   form.button('ย้อนกลับ');

   showUI(player, form, (res) => {
      if (res.selection === 1) {
         cache.playSound(player, sounds.barrelClose);
         showMainMenu(player);
         return;
      }

      giveItems(player, allItems);

      for (const jid of pendingIds) {
         pendingDelivery.delete(jid);
         deleteJobData(jid);
      }
      ownerNotifyMap.delete(player.id);
      saveData();

      cache.playSound(player, sounds.anvilUse);
      if (pcheck(player)) cache.sendMessage(player, `[Job] ได้รับไอเทม ${allItems.length} เรียบร้อยแล้ว`);
      showMainMenu(player);
   });
}

export const showMainMenu = (player) => {
   if (!pcheck(player)) return;

   cache.playSound(player, sounds.villagerIdle);

   const hasPending = hasOwnerNotify(player.id);
   const activeJobId = playerJobMap.get(player.id);

   const form = new ActionFormData();
   form.title('Job Delivery | ระบบจัดส่งงาน');
   form.body('                 เลือกรายการที่ต้องการ:');
   form.divider();
   form.button('สร้างคำสั่งจัดส่ง', icons.mashup);
   form.divider();
   hasPending ? form.button('§e[!] §rรับไอเทมจัดส่ง', icons.muteOff) : form.button('รับไอเทมจัดส่ง', icons.muteOn);
   form.button('รายการคำสั่งของฉัน', icons.myContent);
   form.button('งานจัดส่งที่พร้อมรับ', icons.friends);
   form.divider();
   activeJobId ? form.button('งานที่กำลังดำเนินการ', icons.envelope) : form.button('ส่งมอบงาน', icons.howToPlay);
   form.label('                @Sleeplite 2026');
   showUI(player, form, (res) => {
      if (res.selection === 0) {
         cache.playSound(player, sounds.barrelOpen);
         createJob(player);
      } else if (res.selection === 1) {
         cache.playSound(player, sounds.ejectItem);
         receiveItems(player);
      } else if (res.selection === 2) {
         cache.playSound(player, sounds.bookPageTurn);
         editJobs(player);
      } else if (res.selection === 3) {
         cache.playSound(player, sounds.bookPageTurn);
         viewJobs(player);
      } else if (res.selection === 4) {
         cache.playSound(player, sounds.orb);
         completeJob(player);
      }
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ViewJob.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { Registry } from '../../events/registry.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { icons, sounds, stripPrefix } from './config.js';
import { getPlayerById, JOB_DURATION_TICKS, jobs, playerJobMap, saveData, showUI, stopTimer, timerMap, totalDiamond } from './Job.js';
import { showMainMenu } from './Menu.js';

const startTimer = (riderId, jobId_, savedStartTick) => {
   stopTimer(riderId);

   const startTick = savedStartTick ?? system.currentTick;

   timerMap.set(riderId, { startTick });
};

export const processTimers = () => {
   if (timerMap.size === 0) return;

   for (const [riderId, data] of timerMap) {
      if (!playerJobMap.has(riderId)) {
         stopTimer(riderId);
         continue;
      }

      const elapsed = system.currentTick - data.startTick;
      const remaining = JOB_DURATION_TICKS - elapsed;

      if (remaining <= 0) {
         expireJob(riderId);
         continue;
      }

      const rider = Registry.get(riderId)?.player;
      if (!pcheck(rider)) continue;

      const secs = Math.ceil(remaining / 20);
      const mins = Math.floor(secs / 60);
      const sec2 = secs % 60;
      const pad = sec2 < 10 ? '0' : '';

      cache.setActionBar(rider.onScreenDisplay, `[Job] Time left: ${mins}:${pad}${sec2}`);
   }
};

const expireJob = (riderId) => {
   stopTimer(riderId);

   const jobId_ = playerJobMap.get(riderId);
   playerJobMap.delete(riderId);

   if (jobId_ === undefined) return;

   let job = null;

   for (const currentJob of jobs) {
      if (currentJob.id === jobId_) {
         job = currentJob;
         break;
      }
   }

   if (!job) return;

   job.status = 'open';
   job.takenBy = null;
   saveData();

   const rider = getPlayerById(riderId);
   if (pcheck(rider)) {
      cache.sendMessage(rider, '[Job] หมดเวลาแล้ว ระบบได้ยกเลิกการจัดส่งและนำกลับเข้าสู่ “งานจัดส่งที่พร้อมรับ”');
      viewJobs(rider);
   }

   const owner = getPlayerById(job.owner);
   if (pcheck(owner)) cache.sendMessage(owner, '[Job] ผู้ส่งงานหมดเวลา การจัดส่งถูกรีเซ็ตและเปิดรับใหม่');
};

export function viewJobs(player) {
   if (!pcheck(player)) return;

   const openJobs = [];
   for (const job of jobs) {
      if (job.status === 'open') openJobs.push(job);
   }

   const form = new ActionFormData();
   form.title('งานจัดส่งที่พร้อมรับ');

   if (openJobs.length === 0) {
      form.body('ไม่มีงานจัดส่งในขณะนี้');
      form.button('ย้อนกลับ');
      showUI(player, form, () => {
          cache.playSound(player, sounds.bookPageTurn);
         showMainMenu(player);
      });
      return;
   }

   form.body(`มีงานจัดส่งที่พร้อมรับ ${openJobs.length} งาน:`);
   const openLen = openJobs.length;
   for (let i = 0; i < openLen; i++) {
      const job = openJobs[i];
       form.button(`${job.ownerName}\nจำนวน ${job.items.length} ชิ้น  | ของที่ได้รับ ${totalDiamond(job)} เพชร`, icons.deals);
   }

   form.button('ย้อนกลับ');

   showUI(player, form, (res) => {
      if (res.selection === openJobs.length) {
          cache.playSound(player, sounds.bookPageTurn);
         showMainMenu(player);
         return;
      }
      const job = openJobs[res.selection];
      if (job) {
          cache.playSound(player, sounds.orb);
         openJobDetail(player, job);
      }
   });
}

const openJobDetail = (player, job) => {
   if (!pcheck(player)) return;

   const total = totalDiamond(job);
   let body = `ผู้ว่าจ้าง: ${job.ownerName}\nของที่ได้รับ: ${total} เพชร\n\nไอเทมที่ต้องการ:\n`;

   for (const item of job.items) {
       body += `- ${stripPrefix(item.id)} จำนวน ${item.amount} ชิ้น (ของที่ได้รับ ${item.diamond} เพชร)\n`;
   }

   const form = new ActionFormData();
   form.title('รายละเอียดงานจัดส่ง');
   form.body(body);
    form.button('รับงานจัดส่ง', icons.newConfirm);
    form.button('ย้อนกลับ');

    showUI(player, form, (res) => {
       if (res.selection === 1) {
          cache.playSound(player, sounds.bookPageTurn);
          viewJobs(player);
          return;
       }

       if (playerJobMap.has(player.id)) {
          cache.playSound(player, sounds.falsePermissions);
         if (pcheck(player)) cache.sendMessage(player, '[Job] คุณมีงานจัดส่งที่กำลังดำเนินการอยู่แล้ว');
         return;
      }

      if (job.status !== 'open') {
          cache.playSound(player, sounds.fizz);
         if (pcheck(player)) cache.sendMessage(player, '[Job] งานนี้ไม่อยู่ในสถานะที่สามารถรับได้แล้ว');
         return;
      }

      job.status = 'taken';
      job.takenBy = player.id;
      playerJobMap.set(player.id, job.id);

      startTimer(player.id, job.id);
      saveData();

       cache.playSound(player, sounds.barrelOpen);
      if (pcheck(player)) {
         cache.sendMessage(player, '[Job] รับงานเรียบร้อยแล้ว คุณมีเวลา 20 นาที กรุณาเก็บไอเท็มให้ครบและกด “ส่งมอบงาน”');
      }

      const owner = getPlayerById(job.owner);
      if (pcheck(owner)) cache.sendMessage(owner, `[Job] ${player.name} ได้รับงานจัดส่งของคุณแล้ว ระบบเริ่มจับเวลา 20 นาที`);
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/config.js

```javascript
export const MagnetConfig = {
    RANGE: 12,
    MAX_USERS: 8,
    MAX_ITEMS: 32,
    TICK_SPEED: 15,
    PULLABLE_TYPES: ['minecraft:item', 'minecraft:xp_orb'],
};

export const MagnetText = {
    ON: 'Magnet : ON',
    OFF: 'Magnet : OFF',
    FULL: 'Full System',
};

export const MagnetIcons = {
    ON: 'textures/items/magnet_',
    OFF: 'textures/ui/icon_none',
    FULL: 'textures/ui/Ping_Offline_Red',
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/events.js

```javascript
import { removeMagnetUser } from './state.js';
import { showMagnetMenu } from '../ui/menu.js';
import { pcheck } from './../../../shared/player.js';

export const onMagnetUse = ({ source }) => {
    if (pcheck(source)) showMagnetMenu(source);
};

export const onMagnetPlayerLeave = (playerId) => removeMagnetUser(playerId);

export const onMagnetPlayerDie = (event) => {
    if (event.deadEntity?.typeId === 'minecraft:player') {
        removeMagnetUser(event.deadEntity.id);
    }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/loop.js

```javascript
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { pcheck } from './../../../shared/player.js';
import { pullItemsToPlayer } from './puller.js';
import { countMagnetUsers, getMagnetUserIds, removeMagnetUser } from './state.js';

export const magnetTick = () => {
   try {
      if (countMagnetUsers() === 0) return;

      const ids = [...getMagnetUserIds()];
      const toRemove = [];

      for (let i = 0; i < ids.length; i++) {
         const playerId = ids[i];
         const entry = Registry.get(playerId);
         const player = entry?.player;

         if (player && pcheck(player)) {
            pullItemsToPlayer(player);
         } else if (entry) {
            toRemove.push(playerId);
         }
      }

      for (const playerId of toRemove) {
         removeMagnetUser(playerId);
      }
   } catch (error) {
      logError('Magnet', 'Loop Error', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/puller.js

```javascript
import { MagnetConfig } from '../config.js';
import { hasMagnetUser } from './state.js';
import { pcheck } from './../../../shared/player.js';

export const pullItemsToPlayer = (player) => {
    if (!pcheck(player) || !hasMagnetUser(player.id)) return;

    const loc = player.location;
    const target = { x: loc.x, y: loc.y + 0.8, z: loc.z };
    const dimension = player.dimension;
    let pulledCount = 0;

    for (const typeId of MagnetConfig.PULLABLE_TYPES) {
        if (pulledCount >= MagnetConfig.MAX_ITEMS) break;

        const entities = dimension.getEntities({
            location: loc,
            maxDistance: MagnetConfig.RANGE,
            type: typeId,
        });

        for (const entity of entities) {
            if (pulledCount >= MagnetConfig.MAX_ITEMS) break;
            if (!entity.isValid) continue;
            try {
                entity.teleport(target, { dimension });
            } catch {
                continue;
            }
            pulledCount++;
        }
    }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js

```javascript
const activeUsers = new Set();

export const addMagnetUser = (player) => activeUsers.add(player.id);
export const removeMagnetUser = (id) => activeUsers.delete(id);
export const hasMagnetUser = (id) => activeUsers.has(id);
export const countMagnetUsers = () => activeUsers.size;
export const getMagnetUserIds = () => activeUsers;
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/toggle.js

```javascript
import { MagnetConfig, MagnetText } from '../config.js';
import { addMagnetUser, countMagnetUsers, hasMagnetUser, removeMagnetUser } from './state.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from '../../../shared/player.js';

export const canUseMagnet = (player) =>
   pcheck(player) && player.location && player.dimension;

export const toggleMagnet = (player, turnOn) => {
   if (!canUseMagnet(player)) return;
   const id = player.id;

   if (turnOn) {
      if (countMagnetUsers() >= MagnetConfig.MAX_USERS && !hasMagnetUser(id)) {
         cache.setActionBar(player.onScreenDisplay, `§c${MagnetText.FULL}`);
         cache.playSound(player, 'block.false_permissions');
         return;
      }

      addMagnetUser(player);
      cache.setActionBar(player.onScreenDisplay, `${MagnetText.ON}`);
      cache.playSound(player, 'respawn_anchor.set_spawn');
   } else {
      removeMagnetUser(id);
      cache.setActionBar(player.onScreenDisplay, `${MagnetText.OFF}`);
      cache.playSound(player, 'respawn_anchor.deplete');
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/ui/menu.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { MagnetConfig, MagnetIcons, MagnetText } from '../config.js';
import { countMagnetUsers, hasMagnetUser } from '../core/state.js';
import { canUseMagnet, toggleMagnet } from '../core/toggle.js';
import { pcheck } from './../../../shared/player.js';

export const showMagnetMenu = (player) => {
   if (!canUseMagnet(player)) return;

   const isOn = hasMagnetUser(player.id);
   const current = countMagnetUsers();
   const isFull = current >= MagnetConfig.MAX_USERS;
   let btnText = isOn ? `§a${MagnetText.ON}` : `§c${MagnetText.OFF}`;

   if (!isOn && isFull) {
      btnText = `§c${MagnetText.FULL} (${current}/${MagnetConfig.MAX_USERS})`;
   }

   const btnIcon = isOn ? MagnetIcons.ON : isFull ? MagnetIcons.FULL : MagnetIcons.OFF;

   const form = new ActionFormData();
   form.title('Magnet | แม่เหล็ก');
   form.body(`                 §7Players: ${current}/${MagnetConfig.MAX_USERS}`);
   form.header(`${isOn ? '        §aEnabled' : '       §cDisabled'}`);
   form.divider();
   form.button(btnText, btnIcon);
   form.label('                @Sleeplite 2026');
   cache.playSound(player, 'vault.open_shutter');

   form
      .show(player)
      .then((res) => {
         if (!res || res.canceled || res.selection !== 0) return;
         if (!pcheck(player)) return;
         toggleMagnet(player, !hasMagnetUser(player.id));
      })
      .catch((error) => logError('Magnet', 'UI Error', error));
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/constants/constants.js

```javascript
export const PREFIX_RANK = 'rank:';
export const PREFIX_ACTIVE = 'active:';
export const DEFAULT_RANK = '';
export const ADMIN = 'admin';

export const PREDEFINED_RANKS = Object.freeze({
   JUNIOR: '',
   ADMIN: '',
   SMP: '',
   YOUTUBE: '',
   VIP: '',
   STAFF: '',
   SERVER: '',
   WARNING: '',
   EVENT: '',
   HECK: '',
   NPC: '',
   QUEST: '',
   PUBLISH: '',
   LEVEL: '',
   BRONZE: '',
   SILVER: '',
   GOLD: '',
   IRON: '',
   DIAMOND: '',
   EMERALD: '',
   MASTER: '',
   DOCTOR: '',
   POLICE: '',
   MINER: '',
   FARMER: '',
   ANGLER: '',
   BANDIT: '',
   LOGGER: '',
});

export const RANK_PREFIX_LENGTH = PREFIX_RANK.length;

export const ACTIVE_PREFIX_LENGTH = PREFIX_ACTIVE.length;
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/nametag.js

```javascript
import { DEFAULT_RANK } from '../constants/constants.js';
import { isValidPlayer } from '../utils/player.js';
import { getActiveRank, getOwnedRanks } from './tagManager.js';

export const refreshNameTag = (player) => {
   if (!isValidPlayer(player)) return false;

   const tags = player.getTags();
   const active = getActiveRank(player) || getActiveRankFromTags(tags);
   const owned = getOwnedRanks(player);
   const display = active || (owned.length === 0 ? DEFAULT_RANK : '');
   player.nameTag = display ? `${display} ${player.name}` : player.name;

   return true;
};

const getActiveRankFromTags = (tags) => {
   for (const tag of tags) {
      if (tag.startsWith('active:')) {
         return tag.slice(7);
      }
   }
   return null;
};

export const refreshNameTagOnJoin = refreshNameTag;
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/core/tagManager.js

```javascript
import { Registry } from '../../../events/registry.js';
import {
   PREFIX_RANK,
   PREFIX_ACTIVE,
   RANK_PREFIX_LENGTH,
   ACTIVE_PREFIX_LENGTH,
} from '../constants/constants.js';
import { isValidPlayer } from '../utils/player.js';

export const getOwnedRanks = (player) => {
   if (!isValidPlayer(player)) return [];

   const tags = player.getTags();
   const ranks = [];

   for (const tag of tags) {
      if (tag.startsWith(PREFIX_RANK)) {
         ranks.push(tag.slice(RANK_PREFIX_LENGTH));
      }
   }

   return ranks;
};

export const getActiveRank = (player) => {
   if (!isValidPlayer(player)) return null;

   const tags = player.getTags();
   for (const tag of tags) {
      if (tag.startsWith(PREFIX_ACTIVE)) {
         return tag.slice(ACTIVE_PREFIX_LENGTH);
      }
   }

   return null;
};

export const setActiveRank = (player, rankName) => {
   if (!isValidPlayer(player)) return false;

   const tags = player.getTags();
   for (const tag of tags) {
      if (tag.startsWith(PREFIX_ACTIVE)) {
         player.removeTag(tag);
      }
   }

   if (rankName) {
      player.addTag(PREFIX_ACTIVE + rankName);
   }

   return true;
};

export const getAllServerRanks = () => {
   const ranks = new Set();

   const players = Registry.getPlayers();

   for (const currentPlayer of players) {
      const tags = currentPlayer.getTags();

      for (const tag of tags) {
         if (tag.startsWith(PREFIX_RANK)) {
            ranks.add(tag.slice(RANK_PREFIX_LENGTH));
         }
      }
   }

   return Array.from(ranks).sort();
};

export const addRank = (player, rankName) => {
   if (!isValidPlayer(player) || !rankName) return false;
   const fullTag = PREFIX_RANK + rankName;
   const tags = player.getTags();
   let exists = false;

   for (const tag of tags) {
      if (tag === fullTag) {
         exists = true;
         break;
      }
   }

   if (!exists) {
      player.addTag(fullTag);
   }

   setActiveRank(player, rankName);
   return true;
};

export const removeRanks = (player, ranks) => {
   if (!isValidPlayer(player) || !Array.isArray(ranks) || !ranks.length) return false;

   for (const rank of ranks) {
      player.removeTag(PREFIX_RANK + rank);
      player.removeTag(PREFIX_ACTIVE + rank);
   }
   autoSetRemainingRank(player);
   return true;
};

export const renameRank = (player, oldName, newName) => {
   if (!isValidPlayer(player) || !oldName || !newName || oldName === newName) {
      return false;
   }

   const wasActive = getActiveRank(player) === oldName;
   player.removeTag(PREFIX_RANK + oldName);
   player.removeTag(PREFIX_ACTIVE + oldName);
   player.addTag(PREFIX_RANK + newName);

   if (wasActive) {
      setActiveRank(player, newName);
   } else {
      autoSetRemainingRank(player);
   }

   return true;
};

const autoSetRemainingRank = (player) => {
   const owned = getOwnedRanks(player);

   if (owned.length === 1) {
      setActiveRank(player, owned[0]);
   } else if (owned.length === 0) {
      setActiveRank(player, null);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/events.js

```javascript
import { ADMIN } from './constants/constants.js';
import { refreshNameTagOnJoin } from './core/nametag.js';
import { showMainMenu } from './ui/forms.js';
import { isValidPlayer } from './utils/player.js';

export const chatRankPlayerJoin = (event) => {
    if (isValidPlayer(event.player)) refreshNameTagOnJoin(event.player);
};

export const chatRankItemUse = (event) => {
    if (!event.source?.hasTag(ADMIN)) return;
    if (isValidPlayer(event.source)) showMainMenu(event.source);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/ui/forms.js

```javascript
import { ActionFormData, MessageFormData, ModalFormData } from '@minecraft/server-ui';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { PREDEFINED_RANKS } from '../constants/constants.js';
import { refreshNameTag } from '../core/nametag.js';
import { addRank, getActiveRank, getAllServerRanks, getOwnedRanks, removeRanks, renameRank, setActiveRank } from '../core/tagManager.js';
import { isValidPlayer } from '../utils/player.js';
import { pcheck } from './../../../shared/player.js';

const getPredefinedRankList = () => {
   const entries = Object.entries(PREDEFINED_RANKS);
   return entries.map(([key, icon]) => ({
      key,
      label: `${icon} ${key}`,
      full: icon,
   }));
};

const showMenuAdd = (admin, target) => {
   if (!isValidPlayer(admin) || !isValidPlayer(target)) return;

   cache.playSound(admin, 'block.smithing_table.use');

   const predefined = getPredefinedRankList();
   const predefinedLabels = predefined.map((p) => p.label);
   const existingRanks = getAllServerRanks();
   const existingList = existingRanks.length ? existingRanks : ['(ไม่มี)'];

   const form = new ModalFormData();
   form.title('เพิ่ม / เปลี่ยนยศ');
   form.dropdown('เลือกยศสำเร็จรูป:', ['-- เลือก --', ...predefinedLabels]);
   form.textField('หรือตั้งชื่อยศใหม่:', 'เช่น [Admin]');
   form.dropdown('หรือเลือกจากที่มีอยู่:', existingList);

   form.show(admin).then((res) => {
      if (res.canceled) return;

      const predefinedIndex = Number(res.formValues[0] ?? 0);
      const input = String(res.formValues[1] ?? '').trim();
      const existingIndex = Number(res.formValues[2] ?? 0);

      let rank = '';
      if (predefinedIndex > 0) {
         rank = predefined[predefinedIndex - 1].full;
      } else if (input) {
         rank = input;
      } else if (existingList[existingIndex] !== '(ไม่มี)') {
         rank = existingList[existingIndex];
      }

      if (rank) {
         addRank(target, rank);
         refreshNameTag(target);
         cache.playSound(admin, 'random.levelup');
         cache.sendMessage(admin, `§a[RANK] ตั้งยศ '${rank}' เรียบร้อย`);
      }
   });
};

const showMenuEdit = (admin, target) => {
   if (!isValidPlayer(admin) || !isValidPlayer(target)) return;

   const owned = getOwnedRanks(target);
   if (!owned.length) {
      cache.playSound(admin, 'block.false_permissions');
      return cache.sendMessage(admin, '§c[RANK] ไม่มียศ');
   }

   cache.playSound(admin, 'block.grindstone.use');

   const activeRank = getActiveRank(target);
   const defaultIndex = activeRank ? owned.indexOf(activeRank) : 0;

   const form = new ModalFormData();
   form.title('แก้ไขชื่อยศ');
   form.dropdown('เลือกยศ:', owned, { defaultValueIndex: Math.max(0, defaultIndex) });

   form.show(admin).then((res) => {
      if (res.canceled) return;

      const oldName = owned[Number(res.formValues[0])];

      const renameForm = new ModalFormData();
      renameForm.title('เปลี่ยนชื่อยศ');
      renameForm.textField('ชื่อใหม่', oldName, { defaultValue: oldName });

      renameForm.show(admin).then((r) => {
         if (r.canceled) return;

         const newName = String(r.formValues[0] ?? '').trim();
         if (newName && newName !== oldName) {
            renameRank(target, oldName, newName);
         } else {
            setActiveRank(target, oldName);
         }
         refreshNameTag(target);
         cache.playSound(admin, 'random.orb');
      });
   });
};

const showConfirmDelete = (admin, target, ranks) => {
   const form = new MessageFormData();
   form.title('ยืนยันลบยศ');
   form.body(`ยศที่จะลบ:\n${ranks.join('\n')}`);
   form.button1('Confirm (ลบ)');
   form.button2('Cancel (ยกเลิก)');

   form.show(admin).then((res) => {
      if (res.canceled) return;

      if (res.selection === 0) {
         removeRanks(target, ranks);
         refreshNameTag(target);
         cache.playSound(admin, 'random.anvil_break');
      }
   });
};

const showMenuRemove = (admin, target) => {
   if (!isValidPlayer(admin) || !isValidPlayer(target)) return;

   const owned = getOwnedRanks(target);
   if (!owned.length) {
      cache.playSound(admin, 'block.false_permissions');
      return;
   }

   cache.playSound(admin, 'block.loom.use');

   const form = new ModalFormData().title('ลบยศ');
   for (let i = 0; i < owned.length; i++) {
      form.toggle(owned[i], { defaultValue: false });
   }

   form.show(admin).then((res) => {
      if (res.canceled) return;

      const toDelete = [];
      for (let i = 0; i < owned.length; i++) {
         if (res.formValues[i]) toDelete.push(owned[i]);
      }

      if (toDelete.length) {
         showConfirmDelete(admin, target, toDelete);
      }
   });
};

const showActions = (admin, target) => {
   if (!isValidPlayer(admin) || !isValidPlayer(target)) return;

   cache.playSound(admin, 'block.cartography_table.use');

   const current = getActiveRank(target) || '(ไม่มี)';
   const count = getOwnedRanks(target).length;
   const form = new ActionFormData();

   form.title(`จัดการ: ${target.name}`);
   form.body(`ยศที่ใช้อยู่: ${current}\nจำนวนยศที่มี: ${count}`);
   form.button('เพิ่ม / เปลี่ยนยศ', 'textures/ui/sidebar_icons/categories');
   form.button('แก้ไขชื่อยศ', 'textures/ui/sidebar_icons/classic_skins');
   form.button('ลบยศ', 'textures/ui/icons/icon_trending');

   form.show(admin).then((res) => {
      if (res.canceled) return;

      if (res.selection === 0) {
         showMenuAdd(admin, target);
      } else if (res.selection === 1) {
         showMenuEdit(admin, target);
      } else if (res.selection === 2) {
         showMenuRemove(admin, target);
      }
   });
};

export const showMainMenu = (admin) => {
   if (!isValidPlayer(admin)) return;

   cache.playSound(admin, 'block.loom.use');

   const players = [...Registry.getPlayers()];
   const form = new ActionFormData();
   form.title('Manager Ranks  | ระบบจัดการยศ');
   form.body('§7เลือกผู้เล่นที่ต้องการจัดการ:');

   for (let i = 0; i < players.length; i++) {
      form.button(players[i].nameTag);
   }
   form.label('                @Sleeplite 2026');
   form.show(admin).then((res) => {
      if (res.canceled) return;

      const target = players[res.selection];
      if (pcheck(target)) showActions(admin, target);
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/utils/player.js

```javascript
export { pisPlayer as isValidPlayer } from '../../../shared/player.js';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/commands/playtime-command.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from '../../../shared/player.js';
import { PlayerTimeStorage } from '../PlayerTimeStorage.js';
import { formatPlayTime } from '../PlayerTimeUtils.js';

const TOP_LIMIT = 10;
const MEDALS = ['§e#1', '§7#2', '§6#3'];

const cmdPlayTimeLeaderboard = (origin) => {
   const player = origin.sourceEntity;
   if (!pcheck(player)) return { status: CustomCommandStatus.Failure };

   system.run(() => {
      try {
         if (!pcheck(player)) return;

         const rows = cache
            .getAllPlayers()
            .filter(pcheck)
            .map((p) => ({ name: p.name, ms: PlayerTimeStorage.getPlayTime(p) }))
            .sort((a, b) => b.ms - a.ms);

         const lines = rows.slice(0, TOP_LIMIT).map((row, i) => {
            const rank = MEDALS[i] ?? `§f#${i + 1}`;
            return `${rank} §f${row.name} §7- §b${formatPlayTime(row.ms)}`;
         });

         if (lines.length === 0) {
            cache.sendMessage(player, '§e[+] No player data yet');
            return;
         }

         const own = rows.find((row) => row.name === player.name);
         if (own && rows.indexOf(own) >= TOP_LIMIT) {
            lines.push(`§7...\n§fYou: §b${formatPlayTime(own.ms)} (rank #${rows.indexOf(own) + 1})`);
         }

         cache.sendMessage(player, `§e[+] Top ${Math.min(lines.length, TOP_LIMIT)} Play Time\n§7${lines.join('\n')}`);
      } catch (error) {
         logError('playerTime', 'cmdPlayTimeLeaderboard', error);
      }
   });

   return { status: CustomCommandStatus.Success };
};

export function registerPlayTimeCommand(init) {
   try {
      init.customCommandRegistry.registerCommand(
         {
            name: 'addon:playtime',
            description: 'Top players by play time',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
         },
         cmdPlayTimeLeaderboard,
      );
   } catch (error) {
      logError('playerTime', 'registerPlayTimeCommand', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/constants.js

```javascript
export const PROPERTY = {
   PLAY_TIME: 'sl:play_time',
   LAST_JOIN: 'sl:last_join',
   FIRST_JOIN: 'sl:first_join',
   LAST_SEEN: 'sl:last_seen',
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/index.js

```javascript
import { playerTimeManager } from './PlayerTimeManager.js';

export const playerTimeJoin = (event) => playerTimeManager.onJoin(event.player);

export const playerTimeLeave = (event) => playerTimeManager.onLeave(event.player);

export const playerTimeInit = () => playerTimeManager.initOnline();
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/PlayerTimeManager.js

```javascript
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from '../../shared/player.js';
import { PlayerTimeStorage } from './PlayerTimeStorage.js';

class PlayerTimeManager {
   onJoin(player) {
      const now = Date.now();

      if (!PlayerTimeStorage.getFirstJoin(player)) {
         PlayerTimeStorage.setFirstJoin(player, now);
      }

      PlayerTimeStorage.setLastJoin(player, now);
      PlayerTimeStorage.setLastSeen(player, now);
   }

   onLeave(player) {
      const now = Date.now();
      const join = PlayerTimeStorage.getLastJoin(player) || now;
      const played = Math.max(0, now - join);

      if (played > 0) {
         PlayerTimeStorage.setPlayTime(player, PlayerTimeStorage.getPlayTime(player) + played);
      }

      PlayerTimeStorage.setLastSeen(player, now);
   }

   initOnline() {
      try {
         for (const player of cache.getAllPlayers()) {
            if (pcheck(player)) this.onJoin(player);
         }
      } catch (error) {
         logError('playerTime', 'initOnline', error);
      }
   }
}

export const playerTimeManager = new PlayerTimeManager();
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/PlayerTimeStorage.js

```javascript
import { cache } from '../../shared/cache.js';
import { PROPERTY } from './constants.js';

export const PlayerTimeStorage = {
   getPlayTime(player) {
      return cache.getPlayerDynamicProperty(player, PROPERTY.PLAY_TIME) ?? 0;
   },

   setPlayTime(player, ms) {
      cache.setPlayerDynamicProperty(player, PROPERTY.PLAY_TIME, ms);
   },

   getLastJoin(player) {
      return cache.getPlayerDynamicProperty(player, PROPERTY.LAST_JOIN) ?? 0;
   },

   setLastJoin(player, timestamp) {
      cache.setPlayerDynamicProperty(player, PROPERTY.LAST_JOIN, timestamp);
   },

   getFirstJoin(player) {
      return cache.getPlayerDynamicProperty(player, PROPERTY.FIRST_JOIN) ?? 0;
   },

   setFirstJoin(player, timestamp) {
      cache.setPlayerDynamicProperty(player, PROPERTY.FIRST_JOIN, timestamp);
   },

   setLastSeen(player, timestamp) {
      cache.setPlayerDynamicProperty(player, PROPERTY.LAST_SEEN, timestamp);
   },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/PlayerTimeUtils.js

```javascript
export const formatPlayTime = (ms) => {
   const sec = Math.floor(ms / 1000);
   const day = Math.floor(sec / 86400);
   const hour = Math.floor((sec % 86400) / 3600);
   const min = Math.floor((sec % 3600) / 60);
   const second = sec % 60;
   return `${day}d ${hour}h ${min}m ${second}s`;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/config.js

```javascript
// Tags
const ADMIN_TAG = 'admin';

// IDs
const DIAMOND_BLOCK = 'minecraft:diamond_block';
const PARTICLE_BORDER = 'minecraft:endrod';

// Limits
const MAX_ZONES = 10;
const ZONE_SIZE = 30;
const MAX_FRIENDS = 4;
const CACHE_LIMIT = 1000;

// Default Flags
const DEFAULT_FLAGS = Object.freeze({
   break: true,
   place: true,
   interact: true,
   container: true,
   damage: false,
});

// Runtime-computed values
export const halfZoneSize = ZONE_SIZE / 2;

// Edge offsets (runtime)
const buildEdgeOffsets = (size) => {
   const offsets = [];
   const zero = 0;
   const axes = [zero, size];

   for (let outerIndex = 0; outerIndex < axes.length; outerIndex++) {
      const fixedY = axes[outerIndex];
      for (let innerIndex = 0; innerIndex < axes.length; innerIndex++) {
         offsets.push(['x', zero, fixedY, axes[innerIndex]]);
      }
   }

   for (let outerIndex = 0; outerIndex < axes.length; outerIndex++) {
      const fixedX = axes[outerIndex];
      for (let innerIndex = 0; innerIndex < axes.length; innerIndex++) {
         offsets.push(['y', fixedX, zero, axes[innerIndex]]);
      }
   }

   for (let outerIndex = 0; outerIndex < axes.length; outerIndex++) {
      const fixedX = axes[outerIndex];
      for (let innerIndex = 0; innerIndex < axes.length; innerIndex++) {
         offsets.push(['z', fixedX, axes[innerIndex], zero]);
      }
   }

   return offsets;
};

export const edgeOffsets = buildEdgeOffsets(ZONE_SIZE);

export const Config = Object.freeze({
   MaxZones: MAX_ZONES,
   DefaultFlags: DEFAULT_FLAGS,
   ZoneSize: ZONE_SIZE,
   RequiredBlock: DIAMOND_BLOCK,
   BorderDuration: 60,
   ParticleId: PARTICLE_BORDER,
   ParticleStep: 3,
   CacheLimit: CACHE_LIMIT,
   AdminTag: ADMIN_TAG,
   MaxFriends: MAX_FRIENDS,
   ExplosionRadius: 8,
});

export const Colors = Object.freeze({
   Success: '§a',
   Warning: '§6',
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/borders.js

```javascript
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { Config } from '../config.js';
import { buildBorderPoints } from '../utils/helpers.js';
import { zoneDatabase } from './database.js';

const activeBorders = new Map();

// วนเรนเดอร์ขอบเขต (ทุก 40 ticks)
export const renderBorderParticles = () => {
   try {
      if (activeBorders.size === 0) return;

      const onlineNames = new Set();
      for (const entry of Registry.getEntries()) {
         onlineNames.add(entry.player.name);
      }

      const expiredNames = [];

      for (const [name, state] of activeBorders) {
         try {
            if (!onlineNames.has(name) || state.ticks >= Config.BorderDuration) {
               expiredNames.push(name);
               continue;
            }

            for (const point of state.points) {
               state.dimension.spawnParticle(Config.ParticleId, point);
            }
            state.ticks += 1;
         } catch (error) {
            logError('Protection', 'Border error ' + name, error);
            expiredNames.push(name);
         }
      }

      for (const name of expiredNames) {
         activeBorders.delete(name);
      }
   } catch (error) {
      logError('Protection', 'Particle loop', error);
      activeBorders.clear();
   }
};

export const showBorder = async (player) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) return cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);

      const dimension = cache.getDimension(zone.dimension);
      const points = buildBorderPoints(zone.start, Config.ParticleStep);
      activeBorders.set(player.name, {
         points,
         dimension,
         ticks: 0,
      });
   } catch (error) {
      cache.sendMessage(player, `[x] แสดงขอบเขตโพรเทคไม่ได้`);
      logError('Protection', 'showBorder', error);
   }
};

export const clearBorderVisuals = (name) => {
   activeBorders.delete(name);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js

```javascript
import { system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { Config } from '../config.js';

const STORAGE_KEY = 'ZONE_DATA';
const MAX_STORAGE_SIZE = 32768;

// รูปแบบข้อมูลจัดเก็บ
const parseStorageFormat = (raw) => {
   if (Array.isArray(raw)) return raw;
   if (raw && typeof raw === 'object') {
      if (raw.version === 2 && Array.isArray(raw.zones)) return raw.zones;
      if (raw.version === 1 && Array.isArray(raw.zones)) return raw.zones;
   }
   return null;
};

const convertLegacyV1 = (owner, packedData) => {
   const [startX, startY, startZ, endX, endY, endZ] = packedData;

   const memberNames = [];
   for (let index = 6; index < packedData.length; index++) {
      if (typeof packedData[index] === 'string') memberNames.push(packedData[index]);
   }

   const center = {
      x: Math.floor((startX + endX) / 2),
      y: Math.floor((startY + endY) / 2),
      z: Math.floor((startZ + endZ) / 2),
   };

   return {
      id: `minecraft:overworld:${center.x},${center.y},${center.z}`,
      dimension: 'minecraft:overworld',
      location: { ...center },
      start: { x: startX, y: startY, z: startZ },
      end: { x: endX, y: endY, z: endZ },
      owner,
      members: memberNames,
      flags: { ...Config.DefaultFlags },
   };
};

const normalizeZoneEntry = (entry) => ({
   id: entry.id || `${entry.dimension}:${entry.location?.x || 0},${entry.location?.y || 0},${entry.location?.z || 0}`,
   dimension: entry.dimension,
   location: entry.location || { x: 0, y: 0, z: 0 },
   start: entry.start,
   end: entry.end,
   owner: entry.owner,
   members: Array.isArray(entry.members) ? entry.members : [],
   flags: entry.flags ? { ...Config.DefaultFlags, ...entry.flags } : { ...Config.DefaultFlags },
});

// บันทึกอัตโนมัติ Proxy
const wrapArray = (arr, saveFn) =>
   new Proxy(arr, {
      set(target, prop, value) {
         target[prop] = value;
         saveFn();
         return true;
      },
   });

const wrapZone = (zoneData, saveFn) => {
   zoneData.members = wrapArray(zoneData.members || [], saveFn);
   return new Proxy(zoneData, {
      set(target, prop, value) {
         target[prop] = prop === 'members' ? wrapArray(value, saveFn) : value;
         saveFn();
         return true;
      },
      deleteProperty(target, prop) {
         delete target[prop];
         saveFn();
         return true;
      },
   });
};

const buildZonesProxy = (data, saveFn) =>
   new Proxy(data, {
      set(target, prop, value) {
         target[prop] = typeof value === 'object' && value !== null ? wrapZone(value, saveFn) : value;
         saveFn();
         return true;
      },
      deleteProperty(target, prop) {
         delete target[prop];
         saveFn();
         return true;
      },
   });

// ฐานข้อมูล
class ZoneDatabase {
   constructor() {
      this._data = {};
      this.cache = new Map();
      this._saveScheduled = false;
      this.zones = buildZonesProxy(this._data, () => this.scheduleSave());
   }

   scheduleSave() {
      // ล้างแคชทันทีเพื่อป้องกันไม่ให้คำสั่งค้นหาค้างอยู่
      this.cache.clear();
      if (this._saveScheduled) return;
      this._saveScheduled = true;
      system.run(() => {
         this._saveScheduled = false;
         this.save();
      });
   }

   save() {
      try {
         const zones = Object.keys(this._data).map((ownerName) => ({ ...this._data[ownerName] }));
         const payload = { version: 2, zones };
         const json = JSON.stringify(payload);
         if (json.length > MAX_STORAGE_SIZE) throw new Error('Data exceeds 32KB');
         cache.setDynamicProperty(STORAGE_KEY, json);
      } catch (error) {
         logError('Protection', 'Save failed', error);
      }
   }

   load() {
      try {
         this._data = {};
         this.zones = buildZonesProxy(this._data, () => this.scheduleSave());
         this.cache.clear();

         const json = cache.getDynamicProperty(STORAGE_KEY);
         if (!json || typeof json !== 'string') return;

         const zonesData = parseStorageFormat(JSON.parse(json));
         if (!zonesData) return;

         const saveFn = () => this.save();

         for (const entry of zonesData) {
            if (Array.isArray(entry)) {
               const [owner, packedZoneData] = entry;
               if (typeof owner !== 'string' || !Array.isArray(packedZoneData) || packedZoneData.length < 6) continue;
               this._data[owner] = wrapZone(convertLegacyV1(owner, packedZoneData), saveFn);
            } else if (entry?.owner && entry?.start && entry?.end && entry?.dimension) {
               this._data[entry.owner] = wrapZone(normalizeZoneEntry(entry), saveFn);
            }
         }
      } catch (error) {
         logError('Protection', 'Load failed', error);
         this._data = {};
         this.cache.clear();
      }
   }

   makeKey(location, dimensionId) {
      return `${dimensionId}:${Math.floor(location.x)},${Math.floor(location.y)},${Math.floor(location.z)}`;
   }

   findByLocation(location, dimensionId) {
      const cacheKey = this.makeKey(location, dimensionId);
      if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

      for (const zone of Object.values(this._data)) {
         if (zone.dimension !== dimensionId) continue;
         if (location.x >= zone.start.x && location.x <= zone.end.x && location.y >= zone.start.y && location.y <= zone.end.y && location.z >= zone.start.z && location.z <= zone.end.z) {
            if (this.cache.size > Config.CacheLimit) {
               const iter = this.cache.keys();
               const evictCount = Math.min(64, this.cache.size >> 2);
               for (let i = 0; i < evictCount; i++) {
                  const key = iter.next().value;
                  if (key === undefined) break;
                  this.cache.delete(key);
               }
            }
            this.cache.set(cacheKey, zone);
            return zone;
         }
      }

      this.cache.set(cacheKey, null);
      return null;
   }
}

export const zoneDatabase = new ZoneDatabase();
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/events.js

```javascript
import { system } from '@minecraft/server';
import { logWarn } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { Config } from '../config.js';
import { openMenu } from '../ui/menu.js';
import { isContainerBlock, isPlayer } from '../utils/helpers.js';
import { pcheck } from './../../../shared/player.js';
import { clearBorderVisuals } from './borders.js';
import { zoneDatabase } from './database.js';
import { uiLockSet } from './protection.js';

// ตรวจสอบสิทธิ์
const hasPermission = (player, zone, flag) => {
   if (player.hasTag(Config.AdminTag)) return true;
   if (player.name === zone.owner || zone.members?.includes(player.name)) {
      const flagValue = zone.flags?.[flag];
      return flagValue ?? Config.DefaultFlags[flag];
   }
   return false;
};

// จัดการอีเวนต์บล็อก (ทำลาย / วาง / ใช้งาน)
export const onBlockEdit = (event) => {
   const player = event.player;
   const block = event.block;
   if (!pcheck(player) || !block || !block.isValid) return;

   const zone = zoneDatabase.findByLocation(block.location, block.dimension.id);
   if (!zone) return;

   const action = 'face' in event ? 'place' : 'blockFace' in event ? 'interact' : 'break';
   let flag = action === 'break' ? 'break' : action === 'place' ? 'place' : 'interact';

   if (action === 'interact' && isContainerBlock(block.typeId)) {
      flag = 'container';
   }

   if (!hasPermission(player, zone, flag)) {
      event.cancel = true;
   }
};

// จัดการโต้ตอบกับเอนทิตี
export const onEntityInteract = (event) => {
   const player = event.player;
   const target = event.target;
   if (!pcheck(player) || !target || !target.isValid) return;
   if (!isPlayer(target)) return;

   const zone = zoneDatabase.findByLocation(target.location, target.dimension.id);
   if (!zone) return;

   if (!hasPermission(player, zone, 'interact')) {
      event.cancel = true;
   }
};

// จัดการ PvP
export const onEntityHurt = (event) => {
   const target = event.hurtEntity;
   if (!pcheck(target)) return;

   const zone = zoneDatabase.findByLocation(target.location, target.dimension.id);
   if (!zone) return;

   const attacker = event.damageSource?.damagingEntity;

   if (pcheck(attacker) && isPlayer(attacker) && isPlayer(target)) {
      const damageEnabled = zone.flags?.damage ?? Config.DefaultFlags.damage;
      if (!damageEnabled) {
         event.cancel = true;
      }
   }
};

// ป้องกันการระเบิด
export const onExplosion = (event) => {
   const location = event.source?.location;
   if (!location) return;

   const zoneCount = Object.keys(zoneDatabase.zones).length;
   if (zoneCount === 0) return;

   const dimensionId = event.dimension?.id;
   const radius = Config.ExplosionRadius;

   for (const zone of Object.values(zoneDatabase.zones)) {
      if (!zone?.start || !zone?.end || !zone.dimension) continue;
      if (zone.dimension !== dimensionId) continue;

      if (
         location.x >= zone.start.x - radius &&
         location.x <= zone.end.x + radius &&
         location.y >= zone.start.y - radius &&
         location.y <= zone.end.y + radius &&
         location.z >= zone.start.z - radius &&
         location.z <= zone.end.z + radius
      ) {
         event.cancel = true;
         return;
      }
   }
};

// เรียกเมนู
export const onItemUse = (event) => {
   const source = event.source;
   if (pcheck(source)) {
      openMenu(source);
   }
};

// คำสั่งดีบักแอดมิน (!json)
export const onChat = (event) => {
   const player = event.sender;
   const message = event.message;
   if (message !== '!json') return;

   event.cancel = true;
   system.run(() => {
      if (!pcheck(player)) return;
      if (!player.hasTag(Config.AdminTag)) {
         cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);
         return;
      }

      const zones = zoneDatabase.zones;
      const ownerKeys = Object.keys(zones);
      if (ownerKeys.length === 0) {
         cache.sendMessage(player, `[x] ไม่มีโพรเทคในระบบ`);
         return;
      }

      const data = [];
      for (const zone of Object.values(zones)) {
         if (!zone?.start || !zone?.end) continue;
         data.push({
            owner: zone.owner,
            dimension: zone.dimension,
            location: zone.location,
            start: zone.start,
            end: zone.end,
            members: zone.members,
            flags: zone.flags,
         });
      }

      logWarn('Protection', `/ Zones: ${JSON.stringify(data, null, 2)}`);
   });
};

// ล้างข้อมูลเมื่อผู้เล่นออก
export const onPlayerLeave = (event) => {
   const player = event.player;
   if (!pcheck(player)) return;
   clearBorderVisuals(player.name);
   uiLockSet.delete(player.name);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/protection.js

```javascript
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { Registry } from '../../../events/registry.js';
import { cache } from '../../../shared/cache.js';
import { Colors, Config, halfZoneSize } from '../config.js';
import { consumeBlock, isFormValid } from '../utils/helpers.js';
import { buildZone, isZoneOverlap, validateZoneCreate } from '../utils/validation.js';
import { clearBorderVisuals } from './borders.js';
import { zoneDatabase } from './database.js';

export const uiLockSet = new Set();

// ยืนยันการลบ
const confirmDelete = async (player) => {
   const firstform = new ActionFormData();
   firstform.title('ลบโพรเทค');
   firstform.body('คุณแน่ใจหรือไม่ว่าต้องการลบโพรเทคนี้');
   firstform.button('ตกลง', 'textures/ui/check');
   firstform.button('ยกเลิก', 'textures/ui/cancel');

   const firstResponse = await firstform.show(player);
   if (firstResponse.canceled) {
      cache.playSound(player, 'block.false_permissions');
      return false;
   }
   if (firstResponse.selection !== 0) return false;

   const secondform = new ActionFormData();
   secondform.title('ยืนยันอีกครั้ง');
   secondform.body('กรุณายืนยันอีกครั้งเพื่อลบโพรเทค');
   secondform.button('ตกลง', 'textures/ui/check');
   secondform.button('ยกเลิก', 'textures/ui/cancel');

   const secondResponse = await secondform.show(player);
   if (secondResponse.canceled) {
      cache.playSound(player, 'block.false_permissions');
      return false;
   }
   if (secondResponse.selection !== 0) return false;

   return true;
};

// จัดการโซน (CRUD - Create, Read, Update, Delete)
export const createZone = async (player) => {
   try {
      const result = validateZoneCreate(player, zoneDatabase.zones);
      if (!result.ok) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, result.reason);
      }

      const newZone = buildZone(result.center, result.dimension);
      if (isZoneOverlap(newZone, zoneDatabase.zones)) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, `[x] ตำแหน่งนี้ซ้อนทับกับโพรเทคอื่น`);
      }

      const confirmForm = new ActionFormData()
         .title('สร้างโพรเทค')
         .body(`คุณต้องการสร้างโพรเทคขนาด ${Config.ZoneSize}x${Config.ZoneSize} ที่นี่หรือไม่?\nต้องใช้ Diamond Block 1 บล็อก`)
         .button('ตกลง', 'textures/ui/check')
         .button('ยกเลิก', 'textures/ui/cancel');

      const response = await confirmForm.show(player);
      if (!isFormValid(player, response) || response.selection !== 0) return;

      if (!consumeBlock(player)) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, `[x] คุณต้องมี Diamond Block ในช่องเก็บของ`);
      }

      newZone.owner = player.name;
      zoneDatabase.zones[player.name] = newZone;

      cache.playSound(player, 'random.levelup');
      cache.sendMessage(player, `${Colors.Success}[/] สร้างโพรเทค ${Config.ZoneSize}x${Config.ZoneSize} สำเร็จ`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถสร้างโพรเทคได้`);
      logError('Protection', 'createZone', error);
   }
};

export const deleteZone = async (player) => {
   try {
      if (!zoneDatabase.zones[player.name]) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
      }

      const ok = await confirmDelete(player);
      if (!ok) return;

      delete zoneDatabase.zones[player.name];
      clearBorderVisuals(player.name);
      cache.playSound(player, 'mob.pause_growth');
      cache.sendMessage(player, `${Colors.Success}[/] ลบโพรเทคเรียบร้อย`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถลบโพรเทคได้`);
      logError('Protection', 'deleteZone', error);
   }
};

// จัดการสมาชิก
export const manageMembers = async (player) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) {
         cache.playSound(player, 'block.false_permissions');
         return cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);
      }

      const allPlayers = Registry.getPlayers();
      const otherPlayerNames = [];
      for (const onlinePlayer of allPlayers) {
         if (onlinePlayer.name !== player.name) otherPlayerNames.push(onlinePlayer.name);
      }

      const form = new ModalFormData()
         .title('จัดการสมาชิก')
         .dropdown('การดำเนินการ', ['เพิ่มสมาชิก', 'ลบสมาชิก'], { defaultValueIndex: 0 })
         .dropdown('ผู้เล่น', otherPlayerNames.length ? otherPlayerNames : ['ไม่มีผู้เล่น'], {
            defaultValueIndex: 0,
         });

      const response = await form.show(player);
      if (!isFormValid(player, response)) return;

      const actionIndex = response.formValues[0];
      const playerIndex = response.formValues[1];

      if (typeof playerIndex !== 'number' || playerIndex < 0 || playerIndex >= otherPlayerNames.length) {
         return cache.sendMessage(player, `[x] ฟอร์มไม่ถูกต้อง กรุณาลองใหม่`);
      }

      const targetName = otherPlayerNames[playerIndex];
      if (!targetName) return cache.sendMessage(player, `[x] ฟอร์มไม่ถูกต้อง กรุณาลองใหม่`);

      if (actionIndex === 0) {
         if (zone.members.length >= Config.MaxFriends) {
            return cache.sendMessage(player, `[x] สมาชิกเต็มแล้ว (สูงสุด ${Config.MaxFriends} คน)`);
         }
         if (zone.members.includes(targetName)) {
            return cache.sendMessage(player, `[x] ผู้เล่นนี้เป็นสมาชิกอยู่แล้ว`);
         }
         zone.members.push(targetName);
         cache.sendMessage(player, `${Colors.Success}[/] เพิ่ม ${targetName} เข้าเป็นสมาชิกแล้ว`);
      } else {
         const memberIndex = zone.members.indexOf(targetName);
         if (memberIndex === -1) return cache.sendMessage(player, `[x] ผู้เล่นนี้ไม่ได้เป็นสมาชิก`);
         zone.members.splice(memberIndex, 1);
         cache.sendMessage(player, `${Colors.Warning}[/] ลบ ${targetName} ออกจากสมาชิกแล้ว`);
      }
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถจัดการสมาชิกได้`);
      logError('Protection', 'manageMembers', error);
   }
};

// จัดการสิทธิ์
export const manageFlags = async (player) => {
   try {
      const zone = zoneDatabase.zones[player.name];
      if (!zone) return cache.sendMessage(player, `[x] คุณยังไม่ได้ตั้งค่าโพรเทค`);

      const flags = zone.flags ?? Config.DefaultFlags;
      const form = new ModalFormData()
         .title('ตั้งค่าสิทธิ์')
         .toggle('ทำลายบล็อก', { defaultValue: flags.break ?? true })
         .toggle('วางบล็อก', { defaultValue: flags.place ?? true })
         .toggle('ใช้งาน (ประตู/คันโยก)', { defaultValue: flags.interact ?? true })
         .toggle('เปิด (หีบ/เตา)', { defaultValue: flags.container ?? true })
         .toggle('PvP ในโพรเทค', { defaultValue: flags.damage ?? false });

      const response = await form.show(player);
      if (!isFormValid(player, response)) return;

      zone.flags = {
         ...Config.DefaultFlags,
         break: response.formValues[0],
         place: response.formValues[1],
         interact: response.formValues[2],
         container: response.formValues[3],
         damage: response.formValues[4],
      };
      cache.sendMessage(player, `${Colors.Success}[/] ตั้งค่าสิทธิ์โพรเทคเรียบร้อย`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถตั้งค่าสิทธิ์ได้`);
      logError('Protection', 'manageFlags', error);
   }
};

// เครื่องมือแอดมิน
export const adminDeleteZone = async (player) => {
   try {
      if (!player.hasTag(Config.AdminTag)) return cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);

      const owners = Object.keys(zoneDatabase.zones);
      if (owners.length === 0) return cache.sendMessage(player, `[x] ยังไม่มีโพรเทคในระบบ`);

      const form = new ModalFormData();
      form.title('ลบโพรเทค (แอดมิน)');
      form.dropdown('เลือกโพรเทค', owners, { defaultValueIndex: 0 });

      const response = await form.show(player);
      if (!isFormValid(player, response)) return;

      const selectedIndex = response.formValues[0];
      if (typeof selectedIndex !== 'number' || selectedIndex < 0 || selectedIndex >= owners.length) {
         return cache.sendMessage(player, `[x] การเลือกไม่ถูกต้อง กรุณาลองใหม่`);
      }

      const owner = owners[selectedIndex];
      if (!zoneDatabase.zones[owner]) return cache.sendMessage(player, `[x] ไม่พบโพรเทคดังกล่าว`);

      delete zoneDatabase.zones[owner];
      clearBorderVisuals(owner);
      cache.sendMessage(player, `${Colors.Warning}[/] ลบโพรเทคของ ${owner} แล้ว`);

      // ค้นหาผู้เล่นออนไลน์เพื่อแจ้งเตือนผ่าน Registry
      for (const onlinePlayer of Registry.getPlayers()) {
         if (onlinePlayer.name === owner) {
            cache.sendMessage(onlinePlayer, `§cผู้ดูแลระบบลบโพรเทคของคุณแล้ว`);
            break;
         }
      }
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถลบโพรเทคได้ (แอดมิน)`);
      logError('Protection', 'adminDeleteZone', error);
   }
};

// เครื่องมือแอดมิน
export const adminTeleport = async (player) => {
   try {
      if (!player.hasTag(Config.AdminTag)) return cache.sendMessage(player, `[x] เฉพาะผู้ดูแลระบบเท่านั้น`);

      const owners = Object.keys(zoneDatabase.zones);
      if (owners.length === 0) return cache.sendMessage(player, `[x] ยังไม่มีโพรเทคในระบบ`);

      const form = new ModalFormData();
      form.title('เทเลพอร์ต (แอดมิน)');
      form.dropdown('เลือกโพรเทค', owners, { defaultValueIndex: 0 });

      const response = await form.show(player);
      if (!isFormValid(player, response)) return;

      const selectedIndex = response.formValues[0];
      if (typeof selectedIndex !== 'number' || selectedIndex < 0 || selectedIndex >= owners.length) {
         return cache.sendMessage(player, `[x] การเลือกไม่ถูกต้อง กรุณาลองใหม่`);
      }

      const owner = owners[selectedIndex];
      const zone = zoneDatabase.zones[owner];
      if (!zone) return cache.sendMessage(player, `[x] ไม่พบโพรเทคดังกล่าว`);

      if (!zone.dimension) {
         return cache.sendMessage(player, `[x] โพรเทคไม่มีข้อมูลโลก`);
      }

      const halfSize = halfZoneSize;
      const center = {
         x: zone.start.x + halfSize,
         y: zone.start.y + halfSize,
         z: zone.start.z + halfSize,
      };
      const dimension = cache.getDimension(zone.dimension);
      player.teleport(center, { dimension });
      cache.sendMessage(player, `${Colors.Success}[/] เทเลพอร์ตไปยังโพรเทคของ ${owner}`);
   } catch (error) {
      cache.sendMessage(player, `[x] ไม่สามารถเทเลพอร์ตได้`);
      logError('Protection', 'adminTeleport', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/ui/menu.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { Config, halfZoneSize } from '../config.js';
import { showBorder } from '../core/borders.js';
import { zoneDatabase } from '../core/database.js';
import { adminDeleteZone, adminTeleport, createZone, deleteZone, manageFlags, manageMembers, uiLockSet } from '../core/protection.js';
import { pcheck } from './../../../shared/player.js';

// สร้างเนื้อหาเมนู
const buildMenuBody = (player) => {
   const zones = zoneDatabase.zones;
   const zone = zones[player.name];
   const zoneCount = Object.keys(zones).length;

   let memberZone = null;

   for (const z of Object.values(zones)) {
      if (z.members.includes(player.name)) {
         memberZone = z;
         break;
      }
   }

   const bodyLines = [`§7โพรเทค: ${zoneCount}/${Config.MaxZones}`];

   if (zone || memberZone) {
      const currentZone = zone || memberZone;
      const halfSize = halfZoneSize;
      const center = {
         x: currentZone.start.x + halfSize,
         y: currentZone.start.y + halfSize,
         z: currentZone.start.z + halfSize,
      };

      const memberList = currentZone.members.length ? currentZone.members.join(', ') : 'ไม่มี';
      const dimensionLabel = currentZone.dimension === 'minecraft:overworld' ? 'Overworld' : currentZone.dimension === 'minecraft:nether' ? 'Nether' : 'End';
      bodyLines.push(`เจ้าของ: ${currentZone.owner}`, `สมาชิก: ${memberList}`, `โลก: ${dimensionLabel}`, `ศูนย์กลาง: (${center.x}, ${center.y}, ${center.z})`);
   } else {
      bodyLines.push('');
   }

   return bodyLines.join('\n');
};

// สร้างปุ่ม
const addButton = (form, text, icon) => form.button(text, icon);

const buildMenuButtons = (form, player, isAdmin) => {
   const ownsZone = zoneDatabase.zones[player.name];
   const actions = [];
   const zoneCount = Object.keys(zoneDatabase.zones).length;

   if (!ownsZone) {
      if (zoneCount < Config.MaxZones) {
         addButton(form, 'สร้างโพรเทค', 'textures/ui/sidebar_icons/addon');
         actions.push(() => {
            cache.playSound(player, 'trial_spawner.charge_activate');
            createZone(player);
         });
      }

      if (isAdmin) {
         addButton(form, 'ลบโพรเทค (แอดมิน)', 'textures/ui/sidebar_icons/promotag');
         addButton(form, 'เทเลพอร์ต (แอดมิน)', 'textures/ui/sidebar_icons/my_characters');
         actions.push(() => {
            cache.playSound(player, 'item.spear.use');
            adminDeleteZone(player);
         });
         actions.push(() => {
            cache.playSound(player, 'random.anvil_land');
            adminTeleport(player);
         });
      }
   } else {
      addButton(form, 'ตั้งค่าสิทธิ์', 'textures/ui/profile_glyph_combined');
      addButton(form, 'จัดการสมาชิก', 'textures/ui/sidebar_icons/wish_list');
      addButton(form, 'แสดงขอบเขต', 'textures/ui/sidebar_icons/classic_skins');
      addButton(form, 'ลบโพรเทค', 'textures/ui/sidebar_icons/squaredonut');

      actions.push(() => {
         cache.playSound(player, 'block.loom.use');
         manageFlags(player);
      });
      actions.push(() => {
         cache.playSound(player, 'block.cartography_table.use');
         manageMembers(player);
      });
      actions.push(() => {
         cache.playSound(player, 'conduit.activate');
         showBorder(player);
      });
      actions.push(() => {
         cache.playSound(player, 'item.spear.use');
         deleteZone(player);
      });

      if (isAdmin) {
         addButton(form, 'ลบโพรเทค (แอดมิน)', 'textures/ui/sidebar_icons/promotag');
         addButton(form, 'เทเลพอร์ต (แอดมิน)', 'textures/ui/sidebar_icons/my_characters');
         actions.push(() => {
            cache.playSound(player, 'item.spear.use');
            adminDeleteZone(player);
         });
         actions.push(() => {
            cache.playSound(player, 'random.anvil_land');
            adminTeleport(player);
         });
      }
   }
   return actions;
};

// เมนูหลัก
export const openMenu = async (player) => {
   if (uiLockSet.has(player.name)) return cache.sendMessage(player, `[x] กรุณารอสักครู่`);

   uiLockSet.add(player.name);

   try {
      cache.playSound(player, 'trial_spawner.charge_activate');
      const isAdmin = player.hasTag(Config.AdminTag);
      const form = new ActionFormData();
      form.title('Protect | โพรเทค');

      form.body(buildMenuBody(player));
      form.divider();

      const actions = buildMenuButtons(form, player, isAdmin);
      form.label('                @Sleeplite 2026');
      const response = await form.show(player);
      if (response.canceled) {
         return;
      }
      if (!pcheck(player)) return;

      if (response.selection < actions.length) {
         await actions[response.selection]();
      } else {
         cache.playSound(player, 'block.false_permissions');
         cache.sendMessage(player, `[x] การเลือกไม่ถูกต้อง กรุณาลองใหม่`);
      }
   } catch (error) {
      cache.playSound(player, 'block.false_permissions');
      cache.sendMessage(player, `[x] เมนูผิดพลาด`);
      logError('Protection', 'openMenu', error);
   } finally {
      uiLockSet.delete(player.name);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/utils/helpers.js

```javascript
import { cache } from '../../../shared/cache.js';
import { Config, edgeOffsets } from '../config.js';

const BORDER_CACHE_MAX = 100;
const borderPointCache = new Map();

export const buildBorderPoints = (start, step) => {
   const cacheKey = `${start.x},${start.y},${start.z},${step}`;
   const cachedResult = borderPointCache.get(cacheKey);
   if (cachedResult) return cachedResult;

   const points = [];

   for (const offset of edgeOffsets) {
      const axis = offset[0];
      const offsetX = offset[1];
      const offsetY = offset[2];
      const offsetZ = offset[3];

      for (let stepDistance = 0; stepDistance <= Config.ZoneSize; stepDistance += step) {
         const point = {
            x: start.x + offsetX,
            y: start.y + offsetY,
            z: start.z + offsetZ,
         };
         if (axis === 'x') point.x += stepDistance;
         if (axis === 'y') point.y += stepDistance;
         if (axis === 'z') point.z += stepDistance;
         points.push({ x: point.x + 0.5, y: point.y + 0.5, z: point.z + 0.5 });
      }
   }

   if (borderPointCache.size >= BORDER_CACHE_MAX) borderPointCache.clear();
   borderPointCache.set(cacheKey, points);
   return points;
};

// ตัวช่วยบล็อก / ช่องเก็บของ
const CONTAINER_BLOCK_TYPES = new Set([
   'minecraft:chest',
   'minecraft:trapped_chest',
   'minecraft:barrel',
   'minecraft:furnace',
   'minecraft:blast_furnace',
   'minecraft:smoker',
   'minecraft:hopper',
   'minecraft:dropper',
   'minecraft:dispenser',
   'minecraft:brewing_stand',
   'minecraft:shulker_box',
   'minecraft:undyed_shulker_box',
]);

export const isContainerBlock = (typeId) => CONTAINER_BLOCK_TYPES.has(typeId);

export const consumeBlock = (player) => {
   const container = cache.getInventory(player);
   if (!container) return false;

   const items = cache.getContainerItems(container);
   for (let slotIndex = 0; slotIndex < items.length; slotIndex++) {
      const item = items[slotIndex];

      if (item && item.typeId === Config.RequiredBlock) {
         if (item.amount > 1) {
            container.setItem(slotIndex, cache.createItemStack(Config.RequiredBlock, item.amount - 1));
         } else {
            container.setItem(slotIndex, undefined);
         }
         return true;
      }
   }
   return false;
};

// ตัวช่วยเอนทิตี
export const isPlayer = (entity) => entity?.typeId?.startsWith('minecraft:player');

// ตรวจสอบฟอร์ม
export const isFormValid = (player, response) => {
   if (response.canceled) return false;

   const hasFormValues = 'formValues' in response;
   const formValuesAreValid = response.formValues && Array.isArray(response.formValues);
   if (hasFormValues && !formValuesAreValid) {
      cache.sendMessage(player, `[x] ฟอร์มไม่ถูกต้อง กรุณาลองใหม่`);
      return false;
   }
   return true;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/protection/utils/validation.js

```javascript
import { Config, halfZoneSize } from '../config.js';

// ตรวจสอบการสร้างโซน
export const validateZoneCreate = (player, zones) => {
   const zoneCount = Object.keys(zones).length;
   if (zoneCount >= Config.MaxZones) {
      return { ok: false, reason: `[x] มีโพรเทคครบ ${Config.MaxZones} แล้ว` };
   }
   if (zones[player.name]) {
      return { ok: false, reason: `[x] คุณมีโพรเทคอยู่แล้ว` };
   }

   const basePosition = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z),
   };

   const bottom = basePosition.y - halfZoneSize;
   const top = basePosition.y + halfZoneSize;
   if (bottom < -63 || top > 319) {
      return { ok: false, reason: `[x] ตำแหน่งนี้อยู่นอกขอบเขตความสูงที่กำหนด` };
   }

   return { ok: true, center: basePosition, dimension: player.dimension.id };
};

// เรขาคณิตโซน
const isOverlapping = (zoneA, zoneB) => {
   return zoneA.start.x <= zoneB.end.x && zoneA.end.x >= zoneB.start.x && zoneA.start.y <= zoneB.end.y && zoneA.end.y >= zoneB.start.y && zoneA.start.z <= zoneB.end.z && zoneA.end.z >= zoneB.start.z;
};

export const isZoneOverlap = (newZone, zones) => {
   for (const zone of Object.values(zones)) {
      if (zone.dimension !== newZone.dimension) continue;
      if (isOverlapping(newZone, zone)) return true;
   }
   return false;
};

export const buildZone = (center, dimension) => {
   const halfSize = halfZoneSize;
   const start = { x: center.x - halfSize, y: center.y - halfSize, z: center.z - halfSize };
   const end = { x: center.x + halfSize, y: center.y + halfSize, z: center.z + halfSize };
   return {
      id: `${dimension}:${center.x},${center.y},${center.z}`,
      dimension,
      location: { ...center },
      start,
      end,
      owner: '',
      members: [],
      flags: { ...Config.DefaultFlags },
   };
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/config.js

```javascript
export const CONFIG = {
    maxReports: 10,
    dbKey: 'server_reports_data',
    adminTag: 'admin',
};

export const LIMITS = {
    title: 100,
    body: 2000,
    reply: 500,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/core/database.js

```javascript
import { logError, logWarn } from '../../../events/logger.js';
import { CONFIG } from '../config.js';
import { formatThaiDateTime } from '../../../shared/datetime.js';
import { Database } from '../../../shared/database.js';

const validate = (value, label) => {
   if (typeof value !== 'string' || value.trim() === '') {
      logWarn('ReportDB', `${label} validation failed: empty or invalid`);
      return false;
   }
   return true;
};

let cachedData = null;

export class ReportDatabase {
   static load() {
      if (cachedData !== null) return cachedData;
      cachedData = Database.loadGlobal(CONFIG.dbKey, {});
      return cachedData;
   }

   static save(data) {
      cachedData = data;
      try {
         Database.saveGlobal(CONFIG.dbKey, data);
      } catch (error) {
         logError('DB', 'Save Error', error);
      }
   }

   static add(name, title, body) {
      if (!validate(name, 'name') || !validate(title, 'title') || !validate(body, 'body')) return;
      try {
         const data = this.load();
         if (!data[name]) data[name] = [];
         if (data[name].length >= CONFIG.maxReports) {
            logWarn('ReportDB', `Max reports (${CONFIG.maxReports}) reached for ${name}`);
            return;
         }
         data[name].push({ t: title.trim(), b: body.trim(), d: formatThaiDateTime(), r: '' });
         this.save(data);
      } catch (error) {
         logError('DB', 'Add Error', error);
      }
   }

   static update(name, index, title, body) {
      if (!validate(title, 'title') || !validate(body, 'body')) return;
      try {
         const data = this.load();
         if (data[name] && data[name][index]) {
            data[name][index].t = title.trim();
            data[name][index].b = body.trim();
            data[name][index].d = formatThaiDateTime() + ' (edit)';
            this.save(data);
         }
      } catch (error) {
         logError('DB', 'Update Error', error);
      }
   }

   static delete(name, index) {
      try {
         const data = this.load();
         if (data[name]) {
            data[name].splice(index, 1);
            if (data[name].length === 0) delete data[name];
            this.save(data);
         }
      } catch (error) {
         logError('DB', 'Delete Error', error);
      }
   }

   static reply(name, index, text) {
      if (!validate(text, 'reply')) return;
      try {
         const data = this.load();
         if (data[name] && data[name][index]) {
            data[name][index].r = text.trim();
            this.save(data);
         }
      } catch (error) {
         logError('DB', 'Reply Error', error);
      }
   }

   static get(name) {
      try {
         const data = this.load();
         return data[name] || [];
      } catch (error) {
         logError('DB', 'Get Error', error);
         return [];
      }
   }

   static getAll() {
      return this.load();
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/data/patch-notes.js

```javascript
export const patchNotesData = [
   {
      category: 'ระบบหลัก',
      items: [
         'Magnet: แม่เหล็กดูดไอเทมรอบตัวอัตโนมัติ',
         'Protection: ระบบป้องกันพื้นที่ส่วนตัว (claim)',
         'Full Bright: ปรับการมองเห็นให้สว่างเสมอ',
         'Flashlight: ไฟฉายส่องทาง',
         'Inventory Sorter: จัดเรียงไอเทมในตัว/กล่อง (12 โหมด)',
         'Vein Miner: ขุดแร่แบบสาย vein',
         'Tree Capitator: โค่นไม้ทั้งต้น',
         'Zoom: ซูมมองระยะไกล',
         'Free Camera: โหมดกล้องอิสระ (เร็วๆ นี้)',
         'End Portal Frame: ขุดตาเอนเดอร์ได้ (แลกของรางวัล)',
         'Anvil Repair: ซ่อมทั่งที่เสียด้วยเหล็ก',
         'Sponge Absorption: ฟองน้ำดูดน้ำจากระยะไกล',
         'Durability & Name: แสดงชื่อและความทนทานไอเทม',
         'HUB Setting: เมนูตั้งค่าส่วนตัว',
      ],
   },
   {
      category: 'ระบบเศรษฐกิจและรางวัล',
      items: [
         'Daily Reward: ระบบรางวัลล็อกอินรายวัน (30 วัน)',
         'Jobs: ระบบภารกิจส่งของระหว่างผู้เล่น',
         'Report: ระบบแจ้งปัญหาและอุทธรณ์',
         'Help Command: คำสั่งช่วยเหลือ (!help / !d)',
         'Nether Calculator: คำนวณพิกัดโอเวอร์เวิลด์-เนเธอร์',
      ],
   },
   {
      category: 'ระบบร้านค้า',
      items: [
         'Chest Shop: ระบบร้านค้าล้อนซื้อ-ขายไอเทม',
         'Buy/Sell: ฟอร์มซื้อและขายสินค้า',
         'Adjust Price: ปรับราคาขายในร้าน',
         'Transaction: ระบบบันทึกและประวัติการซื้อขาย',
         'Protection: ป้องกันร้านค้าและยอดเงิน',
      ],
   },
   {
      category: 'HUD และท่าทาง',
      items: [
         'Biome Title: แสดงชื่อไบโอมเมื่อเดินผ่าน',
         'Boss Title: เอฟเฟกต์ชื่อบอสแบบ Cinematic',
         'Emotes: ระบบท่าทางแสดงอารมณ์',
         'Welcome UI: หน้าจอต้อนรับเมื่อเข้าสู่โลก',
         'Nametag: ระบบแท็กชื่อและยศผู้เล่น',
         'Patch Note: สมุดบันทึกการอัปเดต',
      ],
   },
   {
      category: 'ระบบการต่อสู้และตาย',
      items: ['Gravestones: หลุมศพเก็บของเมื่อตาย', 'Death Location: แจ้งพิกัดจุดตายในแชท', 'Player Heads: ดรอปหัวผู้เล่นเมื่อถูกฆ่า', 'AFK Cinematic: กล้องอัตโนมัติเมื่ออยู่นิ่ง'],
   },
   {
      category: 'เครื่องมือแอดมิน',
      items: ['Ban Player: ระบบแบนและปลดแบน (ตั้งเวลาได้)', 'Custom Commands: ระบบคำสั่งกำหนดเอง'],
   },
   {
      category: 'ชุดเกราะและอาวุธ',
      items: [
         'Wolf Armor: ชุดเกราะหมาป่าครบชุด',
         'Wolf Tool: เครื่องมือหมาป่า (ดาบ/จอบ/พลั่ว/ขวาน/เสียม)',
         'Demon Armor: ชุดเกราะปีศาจครบชุด',
         'Demon Sword: ดาบปีศาจ',
         'Armored Elytra: เอลีทราสวมเกาะได้ (คราฟรวมกับชุดเกราะ 8 แบบ)',
      ],
   },
   {
      category: 'ระบบอาหารและคราฟ',
      items: [
         'Campfire Skewer: เสียบไอเทมย่างแคมป์ไฟ',
         'Skewer Foods: อาหารเสียบไม้ 18 ชนิด',
         'Custom Recipes: สูตรคราฟพิเศษมากมาย',
         'Stonecutter Recipes: สูตรเครื่องตัดหินเพิ่มเติม',
         'New Blocks: บล็อกใหม่ (Slate, Poster, ฯลฯ)',
      ],
   },
   {
      category: 'ของตกแต่งและภาพวาด',
      items: [
         'Custom Paintings: ภาพวาดตกแต่ง',
         'Custom Brush: แปรงทาสำหรับวางภาพ',
         'Utility Items: ไอเทมเครื่องมือ 12 ชนิด',
         'Event Items: ไอเทมเทศกาลและกิจกรรม',
         'Food & Drinks: อาหารและเครื่องดื่มพิเศษ',
         'Addon Items: ไอเทมเสริม (แมคโดนัลด์, KFC, ซูชิ, ฯลฯ)',
      ],
   },
   {
      category: 'ม็อบและสิ่งมีชีวิต',
      items: [
         'Happy Ghast: แกสต์พาหนะ (12 ที่นั่ง)',
         'Ender Dragon: บอสที่ปรับปรุงใหม่',
         'Gravestone Storage: เอนทิตี้หลุมศพ',
         'Seat Entity: เอนทิตี้สำหรับนั่ง',
         'Goblin Traders: พ่อค้าก๊อบลิน 7 แบบตามไบโอม',
         'Roblox User: ม็อบ meme',
         'Human Alpha: ม็อบมนุษย์',
         'Girlfriend: ม็อบแฟน',
         'Roach: ม็อบแมลงสาบ',
      ],
   },
   {
      category: 'Silent Hill',
      items: ['17 สิ่งมีชีวิตสยองขวัญ: Pyramid Head, Nurse, Lying Figure, Mannequin ฯลฯ', 'อาวุธ: Steel Pipe, Sledgehammer', 'ไอเทม: Divine Water, Yokan, Arare', 'ระบบต่อสู้หลายเฟส'],
   },
   {
      category: 'แร่และเศรษฐกิจ',
      items: ['Ruby Ore: แร่ทับทิม (deepslate + ปกติ)', 'Ruby Block: บล็อกทับทิม', 'Ruby Currency: ใช้ทับทิมเป็นสกุลเงินค้าขาย', 'Player Heads: หัวผู้เล่น 30 สกิน'],
   },
   {
      category: 'สิ่งก่อสร้าง',
      items: [
         'Nics Castles: ปราสาทใหญ่ + ดันเจี้ยน 22 แบบ',
         'Ancient Ruins: ซากปรักหักพัง 10 แบบ',
         'Better Structures: โครงสร้างปรับปรุง 8 แบบ',
         'Reds More: โครงสร้างเพิ่มเติม 25 แบบ (พีระมิด, สฟิงซ์, วัด, หอคอย, บ้าน ฯลฯ)',
         'Structure Mayhem: โครงสร้างและดันเจี้ยนเพิ่มเติมอีกชุดใหญ่',
      ],
   },
   {
      category: 'เอฟเฟกต์ภาพ',
      items: ['Visual Damage Tint: เอฟเฟกต์ภาพเมื่อได้รับดาเมจ'],
   },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/admin-panel.js

```javascript
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { logError, logWarn } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { LIMITS } from '../config.js';
import { ReportDatabase } from '../core/database.js';
import { showForm, sure } from '../utils/ui.js';
import { showMenuReport } from './main-menu.js';

const showDetail = (player, item, targetName, index) => {
   cache.playSound(player, 'item.book.page_turn');
   const form = new ModalFormData();
   form.title('รายละเอียดรายงาน');
   form.textField('ผู้ส่ง', '', { defaultValue: targetName });
   form.textField('เวลา', '', { defaultValue: item.d });
   form.textField('หัวข้อ', '', { defaultValue: item.t });
   form.textField('เนื้อหา', '', { defaultValue: item.b });
   if (item.r) form.textField('§aคำตอบเดิม', '', { defaultValue: item.r });
   showForm(player, form, 'adminact.detail', () => adminact(player, targetName, index));
};

const showReplyForm = (player, item, targetName, index) => {
   cache.playSound(player, 'item.book.page_turn');
   const form = new ModalFormData();
   form.title('ตอบกลับผู้ใช้งาน');
   form.textField('ข้อความตอบกลับ', '', { defaultValue: item.r });

   showForm(player, form, 'adminact.reply', (result) => {
      if (result.canceled) {
         adminact(player, targetName, index);
         return;
      }
      const text = result.formValues[0];
      if (!text || text.trim() === '') {
         cache.sendMessage(player, '§c[Report] กรุณากรอกข้อความตอบกลับ');
         adminact(player, targetName, index);
         return;
      }
      const trimmed = text.trim();
      if (trimmed.length > LIMITS.reply) {
         cache.sendMessage(player, `§c[Report] ข้อความยาวเกิน ${LIMITS.reply} ตัวอักษร`);
         adminact(player, targetName, index);
         return;
      }
      ReportDatabase.reply(targetName, index, trimmed);
      cache.sendMessage(player, '§a[Report] บันทึกการตอบกลับสำเร็จ');
      adminact(player, targetName, index);
   });
};

const dumpToConsole = (player, item, targetName, index) => {
   logWarn('Debug', JSON.stringify(item, null, 2));
   adminact(player, targetName, index);
};

const confirmDelete = (player, targetName, index) => {
   sure(
      player,
      () => {
         ReportDatabase.delete(targetName, index);
         cache.sendMessage(player, '§c[Report] ลบข้อมูลสำเร็จ');
         adminmsg(player, targetName);
      },
      () => adminact(player, targetName, index),
   );
};

const adminact = (player, targetName, index) => {
   try {
      cache.playSound(player, 'item.book.page_turn');
      const list = ReportDatabase.get(targetName);

      if (!list || !list[index]) {
         cache.sendMessage(player, '§c[Report] ข้อมูลถูกเปลี่ยนแปลงหรือลบแล้ว');
         adminmsg(player, targetName);
         return;
      }
      const item = list[index];
      const ui = new ActionFormData();

      ui.title('จัดการข้อความ');
      ui.body(`ผู้ส่ง: ${targetName}\nหัวข้อ: ${item.t}`);

      ui.button('อ่านรายละเอียด');
      ui.button('ตอบกลับ (Reply)');
      ui.button('ดู JSON (Console)');
      ui.button('ลบทิ้ง (Delete)');
      ui.button('ย้อนกลับ', 'textures/ui/arrow_left');

      showForm(player, ui, 'adminact', (res) => {
         if (res.canceled) return;

         switch (res.selection) {
            case 0:
               showDetail(player, item, targetName, index);
               break;
            case 1:
               showReplyForm(player, item, targetName, index);
               break;
            case 2:
               dumpToConsole(player, item, targetName, index);
               break;
            case 3:
               confirmDelete(player, targetName, index);
               break;
            default:
               adminmsg(player, targetName);
         }
      });
   } catch (error) {
      logError('Report', 'System Error (AdminAct)', error);
      adminmsg(player, targetName);
   }
};

const adminmsg = (player, targetName) => {
   try {
      cache.playSound(player, 'item.book.page_turn');
      const list = ReportDatabase.get(targetName);
      if (!list || list.length === 0) {
         adminpanel(player);
         return;
      }

      const ui = new ActionFormData();
      ui.title(`ข้อความจาก ${targetName}`);

      const listLen = list.length;
      for (let i = 0; i < listLen; i++) {
         const item = list[i];
         const status = item.r ? '[ตอบแล้ว]' : '[รอ]';
         ui.button(`${status} ${item.t}`);
      }

      ui.button('ย้อนกลับ', 'textures/ui/arrow_left');
      showForm(player, ui, 'adminmsg', (res) => {
         if (res.canceled) return;
         if (res.selection === list.length) {
            adminpanel(player);
            return;
         }
         adminact(player, targetName, res.selection);
      });
   } catch (error) {
      logError('Report', 'System Error (AdminMsg)', error);
      adminpanel(player);
   }
};

export const adminpanel = (player) => {
   try {
      cache.playSound(player, 'item.book.page_turn');
      const db = ReportDatabase.getAll();
      const names = Object.keys(db);

      const ui = new ActionFormData();
      ui.title('แผงควบคุมผู้ดูแล (Admin Panel)');
      ui.body(`มีผู้แจ้งปัญหาทั้งหมด ${names.length} คน`);

      ui.button('Dump (Console)');

      const namesLen = names.length;
      for (let i = 0; i < namesLen; i++) {
         const playerName = names[i];
         ui.button(`${playerName} (${db[playerName].length})`);
      }

      ui.button('ย้อนกลับ', 'textures/ui/arrow_left');

      showForm(player, ui, 'adminpanel', (res) => {
         if (res.canceled) return;

         if (res.selection === 0) {
            logWarn('Debug', '***** Server Dump *****');
            logWarn('Debug', JSON.stringify(db, null, 2));
            cache.sendMessage(player, '§e[System] Dump ข้อมูลลง Console แล้ว');
            adminpanel(player);
         } else if (res.selection === names.length + 1) {
            showMenuReport(player);
         } else {
            const realIndex = res.selection - 1;
            if (realIndex >= 0) adminmsg(player, names[realIndex]);
         }
      });
   } catch (error) {
      logError('Report', 'System Error (AdminPanel)', error);
      showMenuReport(player);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/main-menu.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { isAdmin } from '../utils/permission.js';
import { showForm } from '../utils/ui.js';
import { pcheck } from './../../../shared/player.js';
import { adminpanel } from './admin-panel.js';
import { note } from './patch-note-menu.js';
import { inbox, reportmenu } from './report-menu.js';

export const showMenuReport = (arg) => {
   const player = arg?.source ?? arg;

   if (!pcheck(player)) return;

   cache.playSound(player, 'item.book.page_turn');

   const form = new ActionFormData();
   form.title('Report | แจ้งปัญหา');
   form.body('แจ้งปัญหาต่างได้ที่นี้เลย!!');
   form.button('บันทึกการอัปเดต (Patch Note)');
   form.button('แจ้งปัญหา (Report)');
   form.button('กล่องตอบกลับ (Inbox)');

   if (isAdmin(player)) {
      form.button('แผงควบคุม (Admin)');
   }
   form.label('                @Sleeplite 2026');
   showForm(player, form, 'menu', (res) => {
      if (res.canceled) return;
      if (res.selection === 0) note(player);
      if (res.selection === 1) reportmenu(player);
      if (res.selection === 2) inbox(player);
      if (res.selection === 3 && isAdmin(player)) adminpanel(player);
   }).catch((error) => logError('Report', 'System Error (Menu)', error));
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/patch-note-menu.js

```javascript
import { ActionFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { patchNotesData } from '../data/patch-notes.js';
import { showForm } from '../utils/ui.js';
import { showMenuReport } from './main-menu.js';

export const note = (player) => {
   const form = new ActionFormData();
   form.title('บันทึกการอัปเดตระบบ');

   cache.playSound(player, 'item.book.page_turn');

   let bodyText = '§6[ รายละเอียดระบบ ]§r\n§7รายการฟีเจอร์ ไอเทม และสิ่งก่อสร้างทั้งหมด\n\n';

   patchNotesData.forEach((section, sectionIndex) => {
      if (sectionIndex > 0) bodyText += '\n\n';
      bodyText += `§3${section.category}§r\n§f- `;
      section.items.forEach((item, itemIndex) => {
         if (itemIndex > 0) bodyText += '\n- ';
         bodyText += item;
      });
   });

   form.body(bodyText);
   form.button('ย้อนกลับ', 'textures/ui/arrow_left');

   showForm(player, form, 'note', (res) => {
      if (res.canceled) return;
      if (res.selection === 0) {
         showMenuReport(player);
      }
   }).catch((error) => logError('Report', 'System Error (Note)', error));
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/report-menu.js

```javascript
import { system } from '@minecraft/server';
import { ActionFormData, MessageFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { CONFIG, LIMITS } from '../config.js';
import { ReportDatabase } from '../core/database.js';
import { showForm, sure } from '../utils/ui.js';
import { pcheck } from './../../../shared/player.js';
import { showMenuReport } from './main-menu.js';

const trimValues = (values) => {
   const result = [];
   for (const value of values) {
      result.push(typeof value === 'string' ? value.trim() : value);
   }
   return result;
};

const validateFields = (player, fields, limits) => {
   for (let i = 0; i < fields.length; i++) {
      if (!fields[i]) {
         cache.sendMessage(player, '§c[Report] กรุณากรอกข้อมูลให้ครบถ้วน');
         return false;
      }
      if (limits && fields[i].length > limits[i]) {
         cache.sendMessage(player, `§c[Report] ข้อความยาวเกิน ${limits[i]} ตัวอักษร`);
         return false;
      }
   }
   return true;
};

const sendform = (player) => {
   const name = player.name;
   const list = ReportDatabase.get(name);

   if (list.length >= CONFIG.maxReports) {
      cache.sendMessage(player, `§c[Report] กล่องข้อความเต็มแล้ว (${CONFIG.maxReports}/${CONFIG.maxReports})`);
      reportmenu(player);
      return;
   }

   cache.playSound(player, 'item.book.page_turn');

   const ui = new ModalFormData();
   ui.title('แจ้งปัญหา / ข้อเสนอแนะ');
   ui.textField('หัวข้อเรื่อง', 'เช่น: ฟาร์มบั๊ก, บล็อกหาย, ของหาย');
   ui.textField('รายละเอียด', 'ระบุพิกัด และวิธีทำให้เกิดปัญหา');

   showForm(player, ui, 'sendform', (res) => {
      try {
         if (res.canceled) {
            reportmenu(player);
            return;
         }
         const [title, body] = trimValues(res.formValues);

         if (!validateFields(player, [title, body], [LIMITS.title, LIMITS.body])) {
            system.runTimeout(() => {
               if (pcheck(player)) sendform(player);
            }, 20);
            return;
         }

         ReportDatabase.add(name, title, body);
         cache.sendMessage(player, '§a[Report] บันทึกข้อมูลเรียบร้อยแล้ว');
         reportmenu(player);
      } catch (innerError) {
         logError('Report', 'Logic Error (SendForm)', innerError);
         cache.sendMessage(player, '§cเกิดข้อผิดพลาดในการบันทึกข้อมูล');
         reportmenu(player);
      }
   }).catch((error) => {
      logError('Report', 'System Error (SendForm)', error);
      reportmenu(player);
   });
};

const editItem = (player, name, list, index) => {
   cache.playSound(player, 'item.book.page_turn');
   const form = new ModalFormData();
   form.title('แก้ไขรายงาน');
   form.textField('หัวข้อเรื่อง', '', { defaultValue: list[index].t });
   form.textField('รายละเอียด', '', { defaultValue: list[index].b });

   showForm(player, form, 'mylist.edit', (result) => {
      try {
         if (result.canceled) {
            mylist(player, 'edit');
            return;
         }
         const [newTitle, newBody] = trimValues(result.formValues);
         if (!validateFields(player, [newTitle, newBody], [LIMITS.title, LIMITS.body])) {
            mylist(player, 'edit');
            return;
         }
         ReportDatabase.update(name, index, newTitle, newBody);
         cache.sendMessage(player, '§e[Report] แก้ไขข้อมูลสำเร็จ');
         mylist(player, 'edit');
      } catch (error) {
         logError('Report', 'Update Error', error);
         mylist(player, 'edit');
      }
   });
};

const deleteItem = (player, name, index) => {
   sure(
      player,
      () => {
         ReportDatabase.delete(name, index);
         cache.sendMessage(player, '§c[Report] ลบข้อมูลสำเร็จ');
         mylist(player, 'del');
      },
      () => mylist(player, 'del'),
   );
};

const mylist = (player, mode) => {
   cache.playSound(player, 'item.book.page_turn');
   const name = player.name;
   const list = ReportDatabase.get(name);

   if (list.length === 0) {
      cache.sendMessage(player, '§c[Report] ไม่พบข้อมูลในระบบ');
      reportmenu(player);
      return;
   }

   const ui = new ActionFormData();
   ui.title(mode === 'edit' ? 'เลือกรายการเพื่อแก้ไข' : 'เลือกรายการเพื่อลบ');
   ui.body('รายการข้อความของท่าน');

   const listLen = list.length;
   for (let i = 0; i < listLen; i++) {
      ui.button(`${i + 1}. ${list[i].t}`);
   }

   ui.button('ย้อนกลับ', 'textures/ui/arrow_left');

   showForm(player, ui, 'mylist', (res) => {
      if (res.canceled) return;
      if (res.selection === list.length) {
         reportmenu(player);
         return;
      }

      const index = res.selection;

      if (mode === 'edit') {
         editItem(player, name, list, index);
      } else {
         deleteItem(player, name, index);
      }
   }).catch((error) => {
      logError('Report', 'System Error (MyList)', error);
      reportmenu(player);
   });
};

export const inbox = (player) => {
   cache.playSound(player, 'item.book.page_turn');
   const name = player.name;
   const list = ReportDatabase.get(name);
   const replied = list.filter((item) => item.r !== '');

   if (replied.length === 0) {
      const ui = new ActionFormData();
      ui.title('กล่องจดหมาย (Inbox)');
      ui.body('§7[Report] ยังไม่มีการตอบกลับจากผู้ดูแลระบบ');
      ui.button('ย้อนกลับ', 'textures/ui/arrow_left');
      showForm(player, ui, 'inbox.empty', () => showMenuReport(player));
      return;
   }

   const ui = new ActionFormData();
   ui.title('กล่องจดหมาย (Inbox)');
   ui.body('รายการที่ได้รับการตอบกลับแล้ว');

   const repliedLen = replied.length;
   for (let i = 0; i < repliedLen; i++) {
      ui.button(`อ่าน: ${replied[i].t}`);
   }

   ui.button('ย้อนกลับ', 'textures/ui/arrow_left');

   showForm(player, ui, 'inbox', (res) => {
      if (res.canceled) return;
      if (res.selection === replied.length) {
         showMenuReport(player);
         return;
      }

      const item = replied[res.selection];
      cache.playSound(player, 'item.book.page_turn');
      const show = new MessageFormData();
      show.title('รายละเอียดการตอบกลับ');
      show.body(`หัวข้อ: ${item.t}\nคำถาม: ${item.b}\n\n§eตอบกลับ: ${item.r}`);
      show.button1('ย้อนกลับ');
      show.button2('ปิดหน้าต่าง');

      showForm(player, show, 'inbox.detail', (result) => {
         if (result.selection === 0) inbox(player);
      });
   }).catch((error) => {
      logError('Report', 'System Error (Inbox)', error);
      showMenuReport(player);
   });
};

export const reportmenu = (player) => {
   cache.playSound(player, 'item.book.page_turn');
   const ui = new ActionFormData();
   ui.title('เมนูรายงาน (Report)');
   ui.body('กรุณาเลือกรายการที่ต้องการ');

   ui.button('ส่งข้อความ');
   ui.button('แก้ไขข้อความ');
   ui.button('ลบข้อความ');
   ui.button('ย้อนกลับ', 'textures/ui/arrow_left');

   showForm(player, ui, 'reportmenu', (res) => {
      if (res.canceled) return;
      if (res.selection === 0) sendform(player);
      if (res.selection === 1) mylist(player, 'edit');
      if (res.selection === 2) mylist(player, 'del');
      if (res.selection === 3) showMenuReport(player);
   }).catch((error) => {
      logError('Report', 'System Error (ReportMenu)', error);
      showMenuReport(player);
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/utils/permission.js

```javascript
import { CONFIG } from '../config.js';

export const isAdmin = (player) => {
    if (!player || !player.hasTag) return false;
    return player.hasTag(CONFIG.adminTag);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/report/utils/ui.js

```javascript
import { MessageFormData } from '@minecraft/server-ui';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from './../../../shared/player.js';

const handleUiError = (player, source, error) => {
   if (pcheck(player)) {
      cache.sendMessage(player, '§c[Report] เกิดข้อผิดพลาดในการเปิดเมนู');
   }

   logError('Report', source, error);
};

export const showForm = (player, form, source, onSubmit) => {
   return form
      .show(player)
      .then((res) => {
         if (!pcheck(player)) return;
         onSubmit(res);
      })
      .catch((error) => handleUiError(player, source, error));
};

export const sure = (player, onConfirm, onCancel) => {
   const ui = new MessageFormData();
   ui.title('ยืนยันการลบข้อมูล');
   ui.body('ท่านแน่ใจหรือไม่ที่จะลบรายการนี้? การกระทำนี้ไม่สามารถยกเลิกได้');
   ui.button1('Confirm (ยืนยัน)');
   ui.button2('Cancel (ยกเลิก)');

   cache.playSound(player, 'item.book.page_turn');

   showForm(player, ui, 'sure', (res) => {
      if (res.canceled) {
         if (onCancel) onCancel();
         return;
      }
      if (res.selection === 0) onConfirm();
      else if (onCancel) onCancel();
   }).catch((error) => logError('Report', 'System Error (Sure)', error));
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/constants.js

```javascript
const list = [
    // 1-7 Day
    { day: 1, id: 'minecraft:apple', count: 8 },
    { day: 2, id: 'minecraft:bread', count: 12 },
    { day: 3, id: 'minecraft:coal', count: 32 },
    { day: 4, id: 'minecraft:oak_log', count: 16 },
    { day: 5, id: 'minecraft:cooked_beef', count: 6 },
    { day: 6, id: 'minecraft:ender_pearl', count: 8 },
    { day: 7, id: 'minecraft:iron_ingot', count: 64 },

    // 8-14 Day
    { day: 8, id: 'minecraft:saddle', count: 1 },
    { day: 9, id: 'minecraft:lapis_lazuli', count: 20 },
    { day: 10, id: 'minecraft:cooked_beef', count: 16 },
    { day: 11, id: 'minecraft:golden_carrot', count: 20 },
    { day: 12, id: 'minecraft:experience_bottle', count: 32 },
    { day: 13, id: 'minecraft:dried_kelp_block', count: 10 },
    { day: 14, id: 'minecraft:gold_ingot', count: 64 },

    // 15-21 Day
    { day: 15, id: 'minecraft:turtle_scute', count: 10 },
    { day: 16, id: 'minecraft:redstone', count: 24 },
    { day: 17, id: 'minecraft:blue_ice', count: 16 },
    { day: 18, id: 'minecraft:brick_block', count: 64 },
    { day: 19, id: 'minecraft:wind_charge', count: 8 },
    { day: 20, id: 'minecraft:golden_carrot', count: 32 },
    { day: 21, id: 'minecraft:diamond', count: 16 },

    // 22-28 Day
    { day: 22, id: 'minecraft:skull', count: 3 },
    { day: 23, id: 'minecraft:book', count: 32 },
    { day: 24, id: 'minecraft:honey_block', count: 16 },
    { day: 25, id: 'minecraft:slime', count: 32 },
    { day: 26, id: 'minecraft:wind_charge', count: 16 },
    { day: 27, id: 'minecraft:golden_apple', count: 64 },
    { day: 28, id: 'minecraft:totem_of_undying', count: 5 },

    // 29-30 Day
    { day: 29, id: 'minecraft:totem_of_undying', count: 7 },
    { day: 30, id: 'minecraft:enchanted_golden_apple', count: 7 },
];

const config = {
    vipMul: 2,
    vipTag: 'vip',
    adminTag: 'admin',
    dbKey: 'daily_reward_30day',
};

export { list, config };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/database.js

```javascript
import { logError, logWarn } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { config } from './constants.js';

const rewardCache = new Map();

const _parse = (raw) => {
   if (!raw) return { last: null, count: 0 };
   try {
      const data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : { last: null, count: 0 };
   } catch {
      return { last: null, count: 0 };
   }
};

function load(player) {
   const cached = rewardCache.get(player.id);
   if (cached !== undefined) return cached;
   let raw;
   try {
      raw = cache.getPlayerDynamicProperty(player, config.dbKey);
   } catch {
      raw = undefined;
   }
   const data = _parse(raw);
   rewardCache.set(player.id, data);
   return data;
}

function save(player, data) {
   rewardCache.set(player.id, data);
   try {
      cache.setPlayerDynamicProperty(player, config.dbKey, JSON.stringify(data));
      return true;
   } catch (error) {
      logError('Rewards', 'Save Error', error);
      return false;
   }
}

function reset(player) {
   rewardCache.delete(player.id);
   logWarn('Rewards', 'Reward reset: ' + config.dbKey);
   try {
      cache.setPlayerDynamicProperty(player, config.dbKey, undefined);
   } catch {
      // ignore
   }
}

export { load, reset, save };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/functions.js

```javascript
import { logError, logWarn } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { config } from './constants.js';

function time() {
   const now = new Date();
   const day = String(now.getDate()).padStart(2, '0');
   const month = String(now.getMonth() + 1).padStart(2, '0');
   const year = now.getFullYear();
   return `${day}/${month}/${year}`;
}

function name(id) {
   let text = id.split(':')[1] || id;
   return text.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function give(player, id, count) {
   try {
      if (!pcheck(player)) return false;

      const inventory = cache.getInventoryComponent(player);
      if (!inventory?.container) return false;

      const container = inventory.container;
      const items = cache.getContainerItems(container);
      const slotIndices = items.map((_, i) => i);
      const amountToAdd = player.hasTag(config.vipTag) ? count * config.vipMul : count;
      const maxStack = cache.createItemStack(id, 1).maxAmount;

      let remaining = amountToAdd;

      for (const index of slotIndices) {
         if (remaining <= 0) break;
         const slotItem = items[index];
         if (slotItem?.typeId === id && slotItem.amount < maxStack) {
            const toAdd = Math.min(remaining, maxStack - slotItem.amount);
            slotItem.amount += toAdd;
            container.setItem(index, slotItem);
            remaining -= toAdd;
         }
      }

      for (const index of slotIndices) {
         if (remaining <= 0) break;
         const slotItem = items[index];
         if (!slotItem) {
            const toAdd = Math.min(remaining, maxStack);
            container.setItem(index, cache.createItemStack(id, toAdd));
            remaining -= toAdd;
         }
      }

      if (remaining > 0) {
         logWarn('Rewards', `[Give] Not enough space. ${remaining} items could not be given.`);
      }

      return remaining < amountToAdd;
   } catch (error) {
      logError('Give', 'Error', error);
      return false;
   }
}

export { give, name, time };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/logic.js

```javascript
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { logError } from '../../events/logger.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { list } from './constants.js';
import { load, save } from './database.js';
import { give, name, time } from './functions.js';

const logFormError = (source, error) => {
   logError('rewards', source, error);
};

function menu(player) {
   const today = time();
   const data = load(player);

   if (data.count >= list.length) {
      cache.sendMessage(player, '§a[/] คุณได้รับของรางวัลครบทุกวันแล้ว!');
      return;
   }

   const form = new ActionFormData();
   form.title('Daily Reward | ล็อกอินรายวัน');
   form.body(`              Date: ${today}\n                Claimed: ${data.count} Days`);
   form.divider();
   list.forEach((item, i) => {
      const isPast = i < data.count;
      const isTarget = i === data.count;
      const isClaimedToday = data.last === today;

      let buttonText = '';
      let icon = '';

      if (isPast) {
         buttonText = `Day ${item.day}: ${name(item.id)}`;
         icon = 'textures/ui/worldsIcon.png';
      } else if (isTarget) {
         if (isClaimedToday) {
            buttonText = `Day ${item.day}: Come back tomorrow`;
            icon = 'textures/ui/world_glyph_desaturated.png';
         } else {
            buttonText = `Day ${item.day}: ${name(item.id)} (Click!)`;
            icon = 'textures/ui/csbChevronArrowLarge.png';
         }
      } else {
         buttonText = `§8Day ${item.day}: Locked`;
         icon = 'textures/ui/world_glyph_desaturated.png';
      }

      form.button(buttonText, icon);
   });

   form.label('                @Sleeplite 2026');
   cache.playSound?.(player, 'vault.open_shutter');

   form
      .show(player)
      .then((res) => {
         if (!pcheck(player) || res.canceled) return;

         if (res.selection !== data.count) {
            cache.playSound?.(player, 'random.break');
            cache.setTitle(player.onScreenDisplay, '§cกรุณารับของตามลำดับ');
            return;
         }

         if (data.last === today) {
            cache.playSound?.(player, 'random.fizz');
            cache.setTitle(player.onScreenDisplay, '§cคุณรับของวันนี้ไปแล้ว');
            return;
         }

         confirm(player, data, today);
      })
      .catch((error) => logFormError('menu', error));
}

export { menu };

function confirm(player, data, today) {
   const item = list[data.count];
   const bodyText = [
      `§7==========================`,
      ` §fPlayer: §e${player.name}`,
      ` §fDate: §e${today}`,
      `§7--------------------------`,
      ``,
      ` §fYou will receive:`,
      ` §6➤ ${name(item.id)} x${item.count}`,
      ``,
      `§7--------------------------`,
      `§8(Click Claim to accept)`,
   ].join('\n');
   const ui = new MessageFormData();
   ui.title('Confirm');
   ui.body(bodyText);
   ui.button1('Cancel');
   ui.button2('Claim');

   cache.playSound?.(player, 'random.pop2');

   ui.show(player)
      .then((res) => {
         if (!pcheck(player)) return;

         if (res.selection === 1) {
            if (give(player, item.id, item.count)) {
               data.last = today;
               data.count = data.count + 1;

               save(player, data);
               cache.playSound?.(player, 'random.levelup');
               cache.sendMessage(player, `§a[/] §aรับของสำเร็จ! ได้รับ ${name(item.id)}`);
               cache.setTitle(player.onScreenDisplay, `§a${name(item.id)} x${item.count}`);
            } else {
               cache.playSound?.(player, 'block.false_permissions');
               cache.sendMessage(player, '§c[x] §cช่องเก็บของเต็ม');
               cache.setTitle(player.onScreenDisplay, '§cช่องเก็บของเต็ม');
            }
         }
      })
      .catch((error) => logFormError('confirm', error));
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/system.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { logError, logWarn } from '../../events/logger.js';
import { Registry } from '../../events/registry.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { config } from './constants.js';
import { load, reset } from './database.js';
import { menu } from './logic.js';

function RewarditemUse(event) {
   const player = event?.source || event;
   if (!pcheck(player)) return;
   menu(player);
}

function RegisterRewards(init) {
   try {
      init.customCommandRegistry.registerCommand(
         {
            name: 'addon:rw',
            description: 'Rewards - รับรางวัลล็อกอิน',
            permissionLevel: CommandPermissionLevel.Any,
            cheatsRequired: false,
         },
         (origin) => {
            const player = origin.sourceEntity;

            if (!pcheck(player)) {
               return {
                  status: CustomCommandStatus.Failure,
                  message: '§cThis command can only be used by players!',
               };
            }
            system.run(() => RewarditemUse(player));
            return {
               status: CustomCommandStatus.Success,
            };
         },
      );
   } catch (error) {
      logError('Reward', 'Failed to register commands', error);
   }
}

function RewardchatSend(event) {
   const player = event.sender;
   const message = event.message;

   if (!pcheck(player) || !player.hasTag(config.adminTag)) return;

   if (message === '!reset-login') {
      event.cancel = true;
      reset(player);
      cache.sendMessage(player, '§e[Admin] Data Reset!');
   } else if (message === '!check-reward') {
      event.cancel = true;
      let statusText = '=== Player Status ===\n';

      for (const target of Registry.getPlayers()) {
         const data = load(target);
         statusText += `§7${target.name}: Count=${data.count}, Last=${data.last || 'Never'}\n`;
      }
      logWarn('Rewards', statusText);
      cache.sendMessage(player, statusText);
   }
}

export { RegisterRewards, RewardchatSend, RewarditemUse };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/command.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { openMenuSpawnProtec } from './ui/menu.js';
import { pcheck, pisPlayer } from './../../shared/player.js';

export function RegisterSpawnProtection(init) {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:spawnprotec',
         description: '§7Spawn Protection — ตั้งค่าระบบป้องกัน spawn',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pisPlayer(player)) {
            return { status: CustomCommandStatus.Failure, message: '§cPlayer only.' };
         }
         system.run(() => {
            if (!pcheck(player)) return;
            openMenuSpawnProtec(player);
         });
         return { status: CustomCommandStatus.Success };
      },
   );
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/config.js

```javascript
export const Config = {
   Radius: 200,
   AdminTag: 'admin',
   PlayerTag: 'player',
   DefaultFlags: {
      break: false,
      place: false,
      container: false,
      explosion: false,
   },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js

```javascript
import { world } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { Config } from '../config.js';

const KEY = 'SPAWN_PROTECT_DATA';

let state = null;
let spawnCenter = null;

function getSpawnCenter() {
   if (!spawnCenter) {
      const s = world.getDefaultSpawnLocation();
      spawnCenter = { x: s.x, z: s.z };
   }
   return spawnCenter;
}

function buildCacheFromData(data) {
   const c = getSpawnCenter();
   return {
      radius: data.radius,
      enabled: data.enabled,
      flags: { ...data.flags },
      exemptList: data.exemptList,
      exemptSet: new Set(data.exemptList.map((n) => n.toLowerCase())),
      centerX: c.x,
      centerZ: c.z,
   };
}

function dataFromCache() {
   return {
      radius: state.radius,
      enabled: state.enabled,
      flags: { ...state.flags },
      exemptList: state.exemptList,
   };
}

function mergeDefaults(saved) {
   return {
      radius: saved?.radius ?? Config.Radius,
      enabled: saved?.enabled ?? true,
      flags: { ...Config.DefaultFlags, ...(saved?.flags || {}) },
      exemptList: saved?.exemptList ?? [],
   };
}

function loadGlobal(key, fallback) {
   const raw = world.getDynamicProperty(key);
   if (!raw) return fallback;
   try {
      return JSON.parse(raw);
   } catch {
      return fallback;
   }
}

function saveGlobal(key, value) {
   world.setDynamicProperty(key, JSON.stringify(value));
}

export function loadSpawnProtec() {
   try {
      const saved = loadGlobal(KEY, null);
      const merged = mergeDefaults(saved);
      state = buildCacheFromData(merged);
   } catch (error) {
      logError('SpawnProtec', 'loadSpawnProtec', error);
   }
}

export function getConfigSpawnProtec() {
   try {
      if (!state) loadSpawnProtec();
      return state;
   } catch (error) {
      logError('SpawnProtec', 'getConfigSpawnProtec', error);
      return null;
   }
}

export function updateConfigSpawnProtec(partial) {
   try {
      const current = getConfigSpawnProtec();
      const merged = mergeDefaults({
         radius: partial.radius ?? current.radius,
         enabled: partial.enabled ?? current.enabled,
         flags: partial.flags ? { ...current.flags, ...partial.flags } : { ...current.flags },
         exemptList: partial.exemptList ?? current.exemptList,
      });
      state = buildCacheFromData(merged);
      saveGlobal(KEY, dataFromCache());
   } catch (error) {
      logError('SpawnProtec', 'updateConfigSpawnProtec', error);
   }
}

export function resetConfigSpawnProtec() {
   try {
      const defaults = mergeDefaults(null);
      state = buildCacheFromData(defaults);
      saveGlobal(KEY, dataFromCache());
   } catch (error) {
      logError('SpawnProtec', 'resetConfigSpawnProtec', error);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/events.js

```javascript
import { logError } from '../../../events/logger.js';
import { inSpawnZoneSpawnProtec, canSpawnProtec } from './protection.js';

export class EventSpawnProtec {
   static edit(flag) {
      return (event) => {
         try {
            const { block, player } = event;
            if (event.cancel) return;
            if (!inSpawnZoneSpawnProtec(block.location, block.dimension.id))
               return;
            if (!canSpawnProtec(flag, player)) event.cancel = true;
         } catch (error) {
            logError('SpawnProtec', 'EventSpawnProtec.edit', error);
         }
      };
   }

   static interact(event) {
      try {
         const { block, player } = event;
         if (event.cancel) return;
         if (!inSpawnZoneSpawnProtec(block.location, block.dimension.id))
            return;
         if (!canSpawnProtec('container', player)) event.cancel = true;
      } catch (error) {
         logError('SpawnProtec', 'EventSpawnProtec.interact', error);
      }
   }

   static explosion(event) {
      try {
         const { dimension, source } = event;
         const center = source?.location;
         if (!center) {
            if (dimension.id === 'minecraft:overworld') event.cancel = true;
            return;
         }
         if (!inSpawnZoneSpawnProtec(center, dimension.id)) return;
         if (!canSpawnProtec('explosion')) event.cancel = true;
      } catch (error) {
         logError('SpawnProtec', 'EventSpawnProtec.explosion', error);
      }
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/protection.js

```javascript
import { logError } from '../../../events/logger.js';
import { Config } from '../config.js';
import { getConfigSpawnProtec } from './database.js';

const DIM_OVERWORLD = 'minecraft:overworld';

export function inSpawnZoneSpawnProtec(location, dimensionId) {
   try {
      if (dimensionId !== DIM_OVERWORLD) return false;
      const c = getConfigSpawnProtec();
      if (!c) return false;
      if (!c.enabled) return false;
      const dx = Math.abs(location.x - c.centerX);
      const dz = Math.abs(location.z - c.centerZ);
      return dx <= c.radius && dz <= c.radius;
   } catch (error) {
      logError('SpawnProtec', 'inSpawnZoneSpawnProtec', error);
      return false;
   }
}

function isExemptSpawnProtec(player) {
   try {
      if (player.hasTag(Config.AdminTag)) return true;
      if (player.hasTag(Config.PlayerTag)) return true;
      const c = getConfigSpawnProtec();
      if (!c) return false;
      return c.exemptSet.has(player.name.toLowerCase());
   } catch (error) {
      logError('SpawnProtec', 'isExemptSpawnProtec', error);
      return false;
   }
}

export function canSpawnProtec(flag, player) {
   try {
      const c = getConfigSpawnProtec();
      if (!c) return true;
      if (!c.enabled) return true;
      if (c.flags[flag]) return true;
      if (player) return isExemptSpawnProtec(player);
      return false;
   } catch (error) {
      logError('SpawnProtec', 'canSpawnProtec', error);
      return true;
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/ui/menu.js

```javascript
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { world } from '@minecraft/server';
import { getConfigSpawnProtec, updateConfigSpawnProtec, resetConfigSpawnProtec } from '../core/database.js';
import { Config } from '../config.js';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';

export function openMenuSpawnProtec(player) {
   if (!player.hasTag(Config.AdminTag)) {
      cache.sendMessage(player, '[SpawnProtect] เฉพาะแอดมินเท่านั้น');
      return;
   }
   const cfg = getConfigSpawnProtec();
   const spawn = cache.getDefaultSpawnLocation();

   const form = new ActionFormData()
      .title(' ป้องกันจุดเกิด | Spawn Protection')
      .body(
         `                   สถานะ: ${cfg.enabled ? 'เปิด' : 'ปิด'}\n` +
            `                 รัศมี: ${cfg.radius} บล็อก\n` +
            `               จุดศูนย์กลาง: ${spawn.x}, ${spawn.z}\n` +
            `                   ยกเว้น: ${cfg.exemptList.length} คน`,
      )
      .divider()
      .button(cfg.enabled ? 'ปิดระบบ' : 'เปิดระบบ', 'textures/ui/sidebar_icons/addon.png')
      .button('ตั้งค่ารัศมี', 'textures/ui/icon_recipe_construction.png')
      .button('จัดการค่าสถานะ', 'textures/ui/icon_setting.png')
      .button('จัดการรายชื่อยกเว้น', 'textures/ui/friendsbutton/navbar-friends-icon.png')
      .button('รีเซ็ตค่าเริ่มต้น', 'textures/ui/wysiwyg_reset.png')
      .divider()
      .button('ปิด');

   form
      .show(player)
      .then((r) => {
         if (r.canceled || r.selection === 5) return;
         switch (r.selection) {
            case 0:
               updateConfigSpawnProtec({ enabled: !cfg.enabled });
               cache.sendMessage(player, `[SpawnProtect] ${!cfg.enabled ? 'เปิด' : 'ปิด'}ระบบแล้ว`);
               openMenuSpawnProtec(player);
               break;
            case 1:
               showRadiusSlider(player);
               break;
            case 2:
               showFlagsForm(player);
               break;
            case 3:
               showExemptMenu(player);
               break;
            case 4:
               showResetConfirm(player);
               break;
         }
      })
      .catch((error) => {
         logError('SpawnProtec', 'openMenuSpawnProtec', error);
      });
}

function showRadiusSlider(player) {
   const cfg = getConfigSpawnProtec();
   const form = new ModalFormData().title('ตั้งค่ารัศมี').slider('รัศมี (บล็อก)', 10, 500, {
      valueStep: 10,
      defaultValue: cfg.radius,
   });

   form
      .show(player)
      .then((r) => {
         if (r.canceled) {
            openMenuSpawnProtec(player);
            return;
         }
         const newRadius = r.formValues[0];
         updateConfigSpawnProtec({ radius: newRadius });
         cache.sendMessage(player, `[SpawnProtect] ตั้งรัศมีเป็น ${newRadius} บล็อก`);
         openMenuSpawnProtec(player);
      })
      .catch((error) => {
         logError('SpawnProtec', 'showRadiusSlider', error);
      });
}

function showFlagsForm(player) {
   const cfg = getConfigSpawnProtec();
   const flagNames = ['break', 'place', 'container', 'explosion'];
   const labels = ['ทำลายบล็อก (break)', 'วางบล็อก (place)', 'เปิดหีบ/เตา (container)', 'ระเบิด (explosion)'];

   const form = new ModalFormData().title('จัดการค่าสถานะ');

   for (let i = 0; i < flagNames.length; i++) {
      form.toggle(`อนุญาต: ${labels[i]}`, {
         defaultValue: cfg.flags[flagNames[i]] ?? false,
      });
   }

   form
      .show(player)
      .then((r) => {
         if (r.canceled) {
            openMenuSpawnProtec(player);
            return;
         }
         const newFlags = {};
         for (let i = 0; i < flagNames.length; i++) {
            newFlags[flagNames[i]] = r.formValues[i];
         }
         updateConfigSpawnProtec({ flags: newFlags });
         cache.sendMessage(player, '[SpawnProtect] อัปเดตค่าสถานะแล้ว');
         openMenuSpawnProtec(player);
      })
      .catch((error) => {
         logError('SpawnProtec', 'showFlagsForm', error);
      });
}

function showExemptMenu(player) {
   const cfg = getConfigSpawnProtec();

   const form = new ActionFormData()
      .title('รายชื่อยกเว้น')
      .body(cfg.exemptList.length > 0 ? `รายชื่อ (${cfg.exemptList.length}):\n` + cfg.exemptList.join('\n') : 'ไม่มีรายชื่อ')
      .button('เพิ่มผู้เล่น')
      .button('ลบผู้เล่น')
      .divider()
      .button('กลับ');

   form
      .show(player)
      .then((r) => {
         if (r.canceled || r.selection === 2) {
            openMenuSpawnProtec(player);
            return;
         }
         switch (r.selection) {
            case 0:
               showAddExempt(player);
               break;
            case 1:
               showRemoveExempt(player);
               break;
         }
      })
      .catch((error) => {
         logError('SpawnProtec', 'showExemptMenu', error);
      });
}

function showAddExempt(player) {
   const cfg = getConfigSpawnProtec();
   const exemptSet = cfg.exemptSet;

   const candidates = world
      .getAllPlayers()
      .filter((p) => p.id !== player.id)
      .filter((p) => !exemptSet.has(p.name.toLowerCase()))
      .map((p) => p.name);

   if (candidates.length === 0) {
      cache.sendMessage(player, '[SpawnProtect] ไม่มีผู้เล่นอื่นให้เพิ่ม');
      showExemptMenu(player);
      return;
   }

   if (cfg.exemptList.length >= 50) {
      cache.sendMessage(player, '[SpawnProtect] รายชื่อยกเว้นเต็มแล้ว (สูงสุด 50 คน)');
      showExemptMenu(player);
      return;
   }

   const form = new ModalFormData().title('เพิ่มผู้ได้รับยกเว้น').dropdown('เลือกผู้เล่น', candidates);

   form
      .show(player)
      .then((r) => {
         if (r.canceled) {
            showExemptMenu(player);
            return;
         }
         const idx = r.formValues[0];
         const name = candidates[idx];

         const newList = [...cfg.exemptList, name];
         updateConfigSpawnProtec({ exemptList: newList });
         cache.sendMessage(player, `[SpawnProtect] เพิ่ม ${name} เข้ารายชื่อยกเว้นแล้ว`);
         showExemptMenu(player);
      })
      .catch((error) => {
         logError('SpawnProtec', 'showAddExempt', error);
      });
}

function showRemoveExempt(player) {
   const cfg = getConfigSpawnProtec();
   if (cfg.exemptList.length === 0) {
      cache.sendMessage(player, '[SpawnProtect] ไม่มีรายชื่อในรายชื่อยกเว้น');
      showExemptMenu(player);
      return;
   }

   const form = new ActionFormData().title('ลบผู้ได้รับยกเว้น').body('เลือกรายชื่อที่ต้องการลบ');

   for (const name of cfg.exemptList) {
      form.button(`${name}`);
   }
   form.divider();
   form.button('กลับ');

   form
      .show(player)
      .then((r) => {
         if (r.canceled || r.selection === cfg.exemptList.length) {
            showExemptMenu(player);
            return;
         }
         const removedName = cfg.exemptList[r.selection];
         const newList = cfg.exemptList.filter((_, i) => i !== r.selection);
         updateConfigSpawnProtec({ exemptList: newList });
         cache.sendMessage(player, `[SpawnProtect] ลบ ${removedName} ออกจากรายชื่อยกเว้นแล้ว`);
         showExemptMenu(player);
      })
      .catch((error) => {
         logError('SpawnProtec', 'showRemoveExempt', error);
      });
}

function showResetConfirm(player) {
   const form = new ActionFormData()
      .title('ยืนยันรีเซ็ต')
      .body('ต้องการรีเซ็ตค่าทั้งหมดเป็นค่าเริ่มต้นหรือไม่?\n(รัศมี, ค่าสถานะ, รายชื่อยกเว้น จะถูกลบทั้งหมด)')
      .button('ยืนยัน — รีเซ็ต')
      .button('ยกเลิก');

   form
      .show(player)
      .then((r) => {
         if (r.canceled || r.selection === 1) {
            openMenuSpawnProtec(player);
            return;
         }
         resetConfigSpawnProtec();
         cache.sendMessage(player, '[SpawnProtect] รีเซ็ตค่าทั้งหมดเป็นค่าเริ่มต้นแล้ว');
         openMenuSpawnProtec(player);
      })
      .catch((error) => {
         logError('SpawnProtec', 'showResetConfirm', error);
      });
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/config.js

```javascript
export const CFG = {
   maxBlocksPerTree: 32,
   blocksPerTickBase: 8,
   maxGlobalJobs: 16,
   maxJobsPerPlayer: 1,
   jobTimeoutTicks: 200,
   playerCooldownMs: 500,
   tickBudgetMs: 5,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/constants.js

```javascript
export const LEAF_OFFSETS = [
  { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
  { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/detector.js

```javascript
import { getBlockSafe } from '../../../shared/block.js';
import { LEAF_OFFSETS } from '../constants.js';
import { CFG } from '../config.js';

const HALF = CFG.maxBlocksPerTree + 2;
const STRIDE = HALF * 2;
const pack = (dx, dy, dz) => ((dx + HALF) * STRIDE + (dy + HALF)) * STRIDE + (dz + HALF);

const DIRS = [
   { x: 0, y: 1, z: 0 },
   { x: 0, y: -1, z: 0 },
];

export const detectTree = (startBlock, logId, leafId) => {
   const dim = startBlock.dimension;
   const startLoc = startBlock.location;
   const originX = startLoc.x;
   const originY = startLoc.y;
   const originZ = startLoc.z;

   const locations = [];
   const visited = new Set();
   const queue = [startLoc];
   const cache = new Map();

   const probe = { x: 0, y: 0, z: 0 };

   let head = 0;
   let foundLeaf = false;

   const getBlockCached = (loc) => {
      const key = pack(loc.x - originX, loc.y - originY, loc.z - originZ);
      if (cache.has(key)) return cache.get(key);
      const block = getBlockSafe(dim, loc);
      cache.set(key, block);
      return block;
   };

   visited.add(pack(0, 0, 0));

   while (head < queue.length && locations.length < CFG.maxBlocksPerTree) {
      const curLoc = queue[head++];
      const cx = curLoc.x,
         cy = curLoc.y,
         cz = curLoc.z;

      const block = getBlockCached(curLoc);
      if (!block || block.typeId !== logId) continue;

      locations.push(curLoc);

      if (!foundLeaf) {
         for (const offset of LEAF_OFFSETS) {
            probe.x = cx + offset.x;
            probe.y = cy + offset.y;
            probe.z = cz + offset.z;
            const checkBlock = getBlockCached(probe);
            if (checkBlock && checkBlock.typeId === leafId) {
               foundLeaf = true;
               break;
            }
         }
      }

      for (const d of DIRS) {
         const nx = cx + d.x,
            ny = cy + d.y,
            nz = cz + d.z;
         const nKey = pack(nx - originX, ny - originY, nz - originZ);
         if (!visited.has(nKey)) {
            visited.add(nKey);
            queue.push({ x: nx, y: ny, z: nz });
         }
      }
   }

   return { locations: locations, foundLeaf: foundLeaf };
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/events.js

```javascript
import { system } from '@minecraft/server';
import { CFG } from '../config.js';
import { JobQueue } from './state.js';
import { LOG_TO_LEAF } from '../data/trees.js';
import { getPlayerAxe } from '../utils/inventory.js';
import { getBlockSafe } from '../../../shared/block.js';
import { detectTree } from './detector.js';
import { pcheck } from './../../../shared/player.js';

const _aboveLoc = { x: 0, y: 0, z: 0 };

export const TreeCapitatorBreakBlock = (event) => {
   const player = event.player;
   const block = event.block;
   const perm = event.brokenBlockPermutation;

   if (!pcheck(player)) return;
   if (!block || !block.isValid || !perm) return;
   if (!player.isSneaking) return;
   if (JobQueue.getJobQueueLength() >= CFG.maxGlobalJobs) return;

   const pCount = JobQueue.getPlayerJobCount(player.id);
   if (pCount >= CFG.maxJobsPerPlayer) return;

   const lastEnd = JobQueue.getPlayerLastJobEnd(player.id);
   if (Date.now() - lastEnd < CFG.playerCooldownMs) return;

   const axe = getPlayerAxe(player);
   if (!axe) return;

   const logId = perm.type.id;
   const leafId = LOG_TO_LEAF.get(logId);
   if (!leafId) return;

   const dim = player.dimension;
   const loc = block.location;
   const treeKey = `tree:${dim.id}:${loc.x},${loc.y},${loc.z}`;

   if (JobQueue.isPending(treeKey)) return;

   _aboveLoc.x = loc.x;
   _aboveLoc.y = loc.y + 1;
   _aboveLoc.z = loc.z;
   const above = getBlockSafe(dim, _aboveLoc);
   if (!above || above.typeId !== logId) return;

   const res = detectTree(above, logId, leafId);
   if (!res.foundLeaf || res.locations.length === 0) return;

   JobQueue.addPending(treeKey);
   JobQueue.incrementPlayerJobCount(player.id);

   JobQueue.pushJob({
      player: player,
      dimension: dim,
      typeId: logId,
      locations: res.locations,
      index: 0,
      startTick: system.currentTick,
      treeKey: treeKey,
      playerId: player.id,
      brokenCount: 0,
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/lifecycle.js

```javascript
import { JobQueue } from "./state.js";

export const cleanupJobState = (job) => {
  JobQueue.removePending(job.treeKey);
  JobQueue.decrementPlayerJobCount(job.playerId);
  JobQueue.setPlayerLastJobEnd(job.playerId, Date.now());
};

```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/processor.js

```javascript
import { BlockPermutation, system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { cache } from '../../../shared/cache.js';
import { Durability } from '../../../shared/durability.js';
import { getEnchantLevel } from '../../../shared/enchant.js';
import { getBlockSafe } from '../../../shared/block.js';
import { CFG } from '../config.js';
import { JobQueue } from './state.js';
import { getPlayerAxe } from '../utils/inventory.js';
import { pcheck } from './../../../shared/player.js';
import { cleanupJobState } from './lifecycle.js';

let _airPermutation;

const TICK_BUDGET_MS = CFG.tickBudgetMs ?? 5;

const _spawnAt = { x: 0, y: 0, z: 0 };

export const processJobs = () => {
   const AIR = _airPermutation || (_airPermutation = BlockPermutation.resolve('minecraft:air'));
   try {
      const totalJobs = JobQueue.getJobQueueLength();
      if (totalJobs === 0) {
         JobQueue.setLastProcessedIndex(0);
         return;
      }

      const loadFactor = Math.max(1, Math.floor(totalJobs / 4));
      const blocksPerTick = Math.max(1, Math.ceil(CFG.blocksPerTickBase / loadFactor));
      const startTime = Date.now();

      let jobsDone = 0;
      let budgetChecked = 0;
      const maxJobs = Math.min(totalJobs, 4);

      while (jobsDone < maxJobs && JobQueue.getJobQueueLength() > 0) {
         if (++budgetChecked % 4 === 0 && Date.now() - startTime > TICK_BUDGET_MS) break;

         let lastProcessedIndex = JobQueue.getLastProcessedIndex();
         if (lastProcessedIndex >= JobQueue.getJobQueueLength()) {
            lastProcessedIndex = 0;
            JobQueue.setLastProcessedIndex(0);
         }

         const job = JobQueue.getJob(lastProcessedIndex);
         const curTick = system.currentTick;

         if (!pcheck(job.player) || curTick - job.startTick > CFG.jobTimeoutTicks) {
            cleanupJobState(job);
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         const axe = getPlayerAxe(job.player);
         if (!axe) {
            cleanupJobState(job);
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         let broken = 0;
         let blockBudgetChecked = 0;
         while (broken < blocksPerTick && job.index < job.locations.length) {
            if (++blockBudgetChecked % 4 === 0 && Date.now() - startTime > TICK_BUDGET_MS) break;

            const loc = job.locations[job.index++];
            if (!loc || typeof loc.x !== 'number') continue;

            try {
               const block = getBlockSafe(job.dimension, loc);
               if (block && block.typeId === job.typeId) {
                  block.setPermutation(AIR);
                  job.brokenCount++;
                  broken++;

                  _spawnAt.x = loc.x + 0.5;
                  _spawnAt.y = loc.y + 0.5;
                  _spawnAt.z = loc.z + 0.5;
                  job.dimension.spawnItem(cache.createItemStack(job.typeId, 1), _spawnAt);
               }
            } catch (error) {
               logError('treeCapitator', 'breakError', error);
            }
         }

         if (broken > 0) {
            const unbreakLevel = getEnchantLevel(axe, 'unbreaking');
            Durability.applyDurabilityDamage(job.player, axe, broken, unbreakLevel);
         }

         if (job.index >= job.locations.length) {
            cleanupJobState(job);
            JobQueue.popJob(lastProcessedIndex);
         } else {
            JobQueue.incrementLastProcessedIndex();
         }

         jobsDone++;
      }
   } catch (e) {
      logError('treeCapitator', 'processJobs crash', e);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/core/state.js

```javascript
import { JobQueue as JobQueueBase } from '../../../shared/jobQueue.js';

const _queue = new JobQueueBase();

export const JobQueue = {
   pushJob: (job) => _queue.pushJob(job),
   popJob: (idx) => _queue.popJob(idx),
   getJob: (idx) => _queue.getJob(idx),
   getJobQueueLength: () => _queue.getJobQueueLength(),
   getLastProcessedIndex: () => _queue.getLastProcessedIndex(),
   setLastProcessedIndex: (idx) => _queue.setLastProcessedIndex(idx),
   incrementLastProcessedIndex: () => _queue.incrementLastProcessedIndex(),

   isPending: JobQueueBase.isPending,
   addPending: JobQueueBase.addPending,
   removePending: JobQueueBase.removePending,
   getPlayerJobCount: JobQueueBase.getPlayerJobCount,
   incrementPlayerJobCount: JobQueueBase.incrementPlayerJobCount,
   decrementPlayerJobCount: JobQueueBase.decrementPlayerJobCount,
   getPlayerLastJobEnd: JobQueueBase.getPlayerLastJobEnd,
   setPlayerLastJobEnd: JobQueueBase.setPlayerLastJobEnd,
   cleanupPlayerState: JobQueueBase.cleanupPlayerState,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/data/trees.js

```javascript
export const LOG_TO_LEAF = new Map([
  ["minecraft:oak_log", "minecraft:oak_leaves"],
  ["minecraft:birch_log", "minecraft:birch_leaves"],
  ["minecraft:spruce_log", "minecraft:spruce_leaves"],
  ["minecraft:jungle_log", "minecraft:jungle_leaves"],
  ["minecraft:acacia_log", "minecraft:acacia_leaves"],
  ["minecraft:dark_oak_log", "minecraft:dark_oak_leaves"],
  ["minecraft:mangrove_log", "minecraft:mangrove_leaves"],
  ["minecraft:cherry_log", "minecraft:cherry_leaves"],
  ["minecraft:pale_oak_log", "minecraft:pale_oak_leaves"],
  ["minecraft:crimson_stem", "minecraft:nether_wart_block"],
  ["minecraft:warped_stem", "minecraft:warped_wart_block"],
]);
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/utils/inventory.js

```javascript
import { getHeldItem } from '../../../shared/player.js';

export const getPlayerAxe = (player) => {
  const item = getHeldItem(player);
  const typeId = item?.typeId;
  if (!typeId || !typeId.includes("axe") || typeId.includes("pickaxe")) return undefined;

  return item;
};

```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/config.js

```javascript
export const CFG = {
   maxBlocksPerVein: 128,
   blocksPerTickBase: 12,
   maxGlobalJobs: 16,
   maxJobsPerPlayer: 1,
   jobTimeoutTicks: 400,
   playerCooldownMs: 300,
   tickBudgetMs: 5,
   maxJobsPerTick: 4,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/constants.js

```javascript
export const DIRECTIONS = [
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: -1 },
  { x: 0, y: 0, z: 1 },
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
];
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/events.js

```javascript
import { system } from '@minecraft/server';
import { getDimLocKey } from '../../../shared/block.js';
import { getEnchantData } from '../../../shared/enchant.js';
import { CFG } from '../config.js';
import { ORE_DROP, PICKAXE_BREAKS } from '../data/ores.js';
import { JobQueue } from './queue.js';
import { pcheck } from './../../../shared/player.js';
import { scanVein } from './scanner.js';

export const VeinMiner = (event) => {
   const player = event.player;
   const block = event.block;
   const stack = event.itemStack;

   if (!pcheck(player)) return;
   if (!block || !block.isValid) return;
   if (!player.isSneaking) return;
   if (JobQueue.getJobQueueLength() >= CFG.maxGlobalJobs) return;

   const pCount = JobQueue.getPlayerJobCount(player.id);
   if (pCount >= CFG.maxJobsPerPlayer) return;

   const lastEnd = JobQueue.getPlayerLastJobEnd(player.id);
   if (Date.now() - lastEnd < CFG.playerCooldownMs) return;

   const targetId = block.typeId;
   const pickaxeId = stack?.typeId;
   const validOres = PICKAXE_BREAKS[pickaxeId];
   if (!validOres || !validOres.has(targetId)) return;

   const loc = block.location;
   const dimId = player.dimension.id;
   const startKey = getDimLocKey(dimId, loc.x, loc.y, loc.z);
   if (JobQueue.isPending(startKey)) return;

   const res = scanVein(block, targetId);
   const locations = res.locations;
   const count = locations.length;
   if (count <= 1) return;

   for (let i = 0; i < count; i++) {
      const l = locations[i];
      JobQueue.addPending(getDimLocKey(dimId, l.x, l.y, l.z));
   }

   const enc = getEnchantData(stack);
   const dropId = enc.silk ? targetId : ORE_DROP[targetId];

   JobQueue.incrementPlayerJobCount(player.id);

   JobQueue.pushJob({
      player: player,
      playerId: player.id,
      dimension: player.dimension,
      targetId: targetId,
      dropTypeId: dropId,
      pickaxeTypeId: pickaxeId,
      locations: locations,
      index: 1,
      startTick: system.currentTick,
      fortuneLevel: enc.fortune,
      unbreakingLevel: enc.unbreaking,
      brokenCount: 0,
      xpAccumulated: 0,
   });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/lifecycle.js

```javascript
import { logError } from '../../../events/logger.js';
import { JobQueue } from './queue.js';
import { cache } from '../../../shared/cache.js';
import { pcheck } from './../../../shared/player.js';
import { addSound } from '../../../shared/utils.js';
import { getDimLocKey } from '../../../shared/block.js';

const finalizeJobDrops = (job) => {
   const dim = job.dimension;
   const loc = Array.isArray(job.locations) && job.locations[0] ? job.locations[0] : undefined;
   if (!loc) return;
   const dropId = job.dropTypeId;
   const amt = job.brokenCount;
   const xpTotal = job.xpAccumulated;

   if (dropId && amt > 0) {
      const spawnAt = { x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 };
      let remaining = amt;

      while (remaining > 0) {
         const stack = Math.min(remaining, 64);
         dim.spawnItem(cache.createItemStack(dropId, stack), spawnAt);
         remaining -= stack;
      }
   }

   if (xpTotal > 0 && pcheck(job.player)) {
      job.player.addExperience(xpTotal);
      addSound(job.player, 'random.orb', { pitch: 1.0, volume: 0.5 });
   }
};

export const finalizeAndCleanupState = (job) => {
   if (!job) return;

   if (job.brokenCount > 0 || job.xpAccumulated > 0) {
      finalizeJobDrops(job);
   }

    if (!Array.isArray(job.locations) || job.locations.length === 0) {
        logError('VeinMiner', 'finalizeAndCleanupState: job missing locations', {
            playerId: job.playerId,
            targetId: job.targetId,
        });
    } else {
        const dimId = job.dimension.id;
        for (const l of job.locations) {
            JobQueue.removePending(getDimLocKey(dimId, l.x, l.y, l.z));
        }
    }

   JobQueue.decrementPlayerJobCount(job.playerId);
   JobQueue.setPlayerLastJobEnd(job.playerId, Date.now());
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/processor.js

```javascript
import { BlockPermutation, system } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { getBlockSafe } from '../../../shared/block.js';
import { getHeldItem } from './../../../shared/player.js';
import { Durability } from '../../../shared/durability.js';
import { CFG } from '../config.js';
import { ORE_XP } from '../data/ores.js';
import { JobQueue } from './queue.js';
import { pcheck } from './../../../shared/player.js';
import { finalizeAndCleanupState } from './lifecycle.js';

const NO_XP = [0];

let _airPermutation;

export const processVeinJobs = () => {
   const AIR = _airPermutation || (_airPermutation = BlockPermutation.resolve('minecraft:air'));
   try {
      const totalJobs = JobQueue.getJobQueueLength();
      if (totalJobs === 0) {
         JobQueue.setLastProcessedIndex(0);
         return;
      }

      const loadFactor = Math.max(1, Math.floor(totalJobs / 4));
      const blocksPerTick = Math.max(1, Math.ceil(CFG.blocksPerTickBase / loadFactor));
      const startTime = Date.now();

      let jobsDone = 0;
      let budgetChecked = 0;
      const maxJobs = Math.min(totalJobs, CFG.maxJobsPerTick);

      while (jobsDone < maxJobs && JobQueue.getJobQueueLength() > 0) {
         if (++budgetChecked % 4 === 0 && Date.now() - startTime > CFG.tickBudgetMs) break;
         let lastProcessedIndex = JobQueue.getLastProcessedIndex();
         if (lastProcessedIndex >= JobQueue.getJobQueueLength()) {
            lastProcessedIndex = 0;
            JobQueue.setLastProcessedIndex(0);
         }

         const job = JobQueue.getJob(lastProcessedIndex);
         if (!job) {
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         if (!Array.isArray(job.locations) || typeof job.index !== 'number') {
            logError('VeinMiner', 'Dropping malformed job', {
               playerId: job.playerId,
               targetId: job.targetId,
               hasLocations: Array.isArray(job.locations),
               indexType: typeof job.index,
            });

            finalizeAndCleanupState(job);
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         const curTick = system.currentTick;

         if (!pcheck(job.player) || curTick - job.startTick > CFG.jobTimeoutTicks) {
            finalizeAndCleanupState(job);
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         const held = getHeldItem(job.player);
         if (!held || held.typeId !== job.pickaxeTypeId) {
            finalizeAndCleanupState(job);
            JobQueue.popJob(lastProcessedIndex);
            continue;
         }

         let broken = 0;
         let tickBlocksBroken = 0;
         let blockBudgetChecked = 0;
         while (broken < blocksPerTick && job.index < job.locations.length) {
            if (++blockBudgetChecked % 4 === 0 && Date.now() - startTime > CFG.tickBudgetMs) break;
            const loc = job.locations[job.index++];
            if (!loc || typeof loc.x !== 'number') continue;
            const block = getBlockSafe(job.dimension, loc);

            if (block && block.typeId === job.targetId) {
               const dropAmt = job.fortuneLevel > 0 ? Math.floor(Math.random() * job.fortuneLevel) + 2 : 1;
                const xpChoices = ORE_XP[job.targetId] || NO_XP;
               const xpAmt = xpChoices[Math.floor(Math.random() * xpChoices.length)];

               try {
                  block.setPermutation(AIR);
                  job.brokenCount += dropAmt;
                  job.xpAccumulated += xpAmt;
                  broken++;
                  tickBlocksBroken++;
               } catch (error) {
                  logError('VeinMiner', 'Error breaking block', error);
               }
            }
         }

         if (tickBlocksBroken > 0) {
            Durability.applyDurabilityDamage(job.player, held, tickBlocksBroken, job.unbreakingLevel);
         }

         if (job.index >= job.locations.length) {
            finalizeAndCleanupState(job);
            JobQueue.popJob(lastProcessedIndex);
         } else {
            JobQueue.incrementLastProcessedIndex();
         }

         jobsDone++;
      }
   } catch (e) {
      logError('VeinMiner', 'processVeinJobs crash', e);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/queue.js

```javascript
import { JobQueue as JobQueueBase } from '../../../shared/jobQueue.js';

const _queue = new JobQueueBase();

export const JobQueue = {
   pushJob: (job) => _queue.pushJob(job),
   popJob: (idx) => _queue.popJob(idx),
   getJob: (idx) => _queue.getJob(idx),
   getJobQueueLength: () => _queue.getJobQueueLength(),
   getLastProcessedIndex: () => _queue.getLastProcessedIndex(),
   setLastProcessedIndex: (idx) => _queue.setLastProcessedIndex(idx),
   incrementLastProcessedIndex: () => _queue.incrementLastProcessedIndex(),

   isPending: JobQueueBase.isPending,
   addPending: JobQueueBase.addPending,
   removePending: JobQueueBase.removePending,
   getPlayerJobCount: JobQueueBase.getPlayerJobCount,
   incrementPlayerJobCount: JobQueueBase.incrementPlayerJobCount,
   decrementPlayerJobCount: JobQueueBase.decrementPlayerJobCount,
   getPlayerLastJobEnd: JobQueueBase.getPlayerLastJobEnd,
   setPlayerLastJobEnd: JobQueueBase.setPlayerLastJobEnd,
   cleanupPlayerState: JobQueueBase.cleanupPlayerState,
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/core/scanner.js

```javascript
import { getBlockSafe } from '../../../shared/block.js';
import { DIRECTIONS } from '../constants.js';
import { CFG } from '../config.js';

const HALF = CFG.maxBlocksPerVein + 2;
const STRIDE = HALF * 2;
const DIR_COUNT = DIRECTIONS.length;

const packOffset = (dx, dy, dz) => ((dx + HALF) * STRIDE + (dy + HALF)) * STRIDE + (dz + HALF);

export const scanVein = (startBlock, targetId) => {
   const dim = startBlock.dimension;
   const startLoc = startBlock.location;
   const originX = startLoc.x;
   const originY = startLoc.y;
   const originZ = startLoc.z;
   const maxBlocks = CFG.maxBlocksPerVein;

   const locations = [];
   const visited = new Set();
   visited.add(packOffset(0, 0, 0));

   const queue = [startLoc];
   let head = 0;

   const probe = { x: 0, y: 0, z: 0 };

   while (head < queue.length && locations.length < maxBlocks) {
      const curLoc = queue[head++];
      locations.push(curLoc);

      for (let i = 0; i < DIR_COUNT; i++) {
         const dir = DIRECTIONS[i];
         const nx = curLoc.x + dir.x;
         const ny = curLoc.y + dir.y;
         const nz = curLoc.z + dir.z;

         const key = packOffset(nx - originX, ny - originY, nz - originZ);
         if (visited.has(key)) continue;
         visited.add(key);

         probe.x = nx;
         probe.y = ny;
         probe.z = nz;
         const block = getBlockSafe(dim, probe);
         if (block && block.typeId === targetId) {
            queue.push({ x: nx, y: ny, z: nz });
         }
      }
   }

   return { locations: locations };
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/data/ores.js

```javascript
const PICKAXE_BREAKS = {
  "minecraft:wooden_pickaxe": new Set(["minecraft:coal_ore", "minecraft:deepslate_coal_ore", "minecraft:quartz_ore", "minecraft:nether_gold_ore"]),
  "minecraft:stone_pickaxe": new Set([
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:quartz_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:nether_gold_ore",
  ]),
  "minecraft:iron_pickaxe": new Set([
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:quartz_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:gold_ore",
    "minecraft:deepslate_gold_ore",
    "minecraft:redstone_ore",
    "minecraft:deepslate_redstone_ore",
    "minecraft:lit_redstone_ore",
    "minecraft:lit_deepslate_redstone_ore",
    "minecraft:diamond_ore",
    "minecraft:deepslate_diamond_ore",
    "minecraft:emerald_ore",
    "minecraft:deepslate_emerald_ore",
    "minecraft:nether_gold_ore",
  ]),
  "minecraft:diamond_pickaxe": new Set([
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:quartz_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:gold_ore",
    "minecraft:deepslate_gold_ore",
    "minecraft:redstone_ore",
    "minecraft:deepslate_redstone_ore",
    "minecraft:lit_redstone_ore",
    "minecraft:lit_deepslate_redstone_ore",
    "minecraft:diamond_ore",
    "minecraft:deepslate_diamond_ore",
    "minecraft:emerald_ore",
    "minecraft:deepslate_emerald_ore",
    "minecraft:nether_gold_ore",
  ]),
  "minecraft:netherite_pickaxe": new Set([
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:quartz_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:gold_ore",
    "minecraft:deepslate_gold_ore",
    "minecraft:redstone_ore",
    "minecraft:deepslate_redstone_ore",
    "minecraft:lit_redstone_ore",
    "minecraft:lit_deepslate_redstone_ore",
    "minecraft:diamond_ore",
    "minecraft:deepslate_diamond_ore",
    "minecraft:emerald_ore",
    "minecraft:deepslate_emerald_ore",
    "minecraft:nether_gold_ore",
  ]),
  "minecraft:golden_pickaxe": new Set(["minecraft:coal_ore", "minecraft:deepslate_coal_ore", "minecraft:quartz_ore", "minecraft:nether_gold_ore"]),
  "minecraft:copper_pickaxe": new Set([
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:lit_redstone_ore",
    "minecraft:lit_deepslate_redstone_ore",
    "minecraft:nether_gold_ore",
    "minecraft:quartz_ore",
  ]),
};

const ORE_DROP = {
  "minecraft:coal_ore": "minecraft:coal",
  "minecraft:deepslate_coal_ore": "minecraft:coal",
  "minecraft:quartz_ore": "minecraft:quartz",
  "minecraft:iron_ore": "minecraft:raw_iron",
  "minecraft:deepslate_iron_ore": "minecraft:raw_iron",
  "minecraft:copper_ore": "minecraft:raw_copper",
  "minecraft:deepslate_copper_ore": "minecraft:raw_copper",
  "minecraft:lapis_ore": "minecraft:lapis_lazuli",
  "minecraft:deepslate_lapis_ore": "minecraft:lapis_lazuli",
  "minecraft:gold_ore": "minecraft:raw_gold",
  "minecraft:deepslate_gold_ore": "minecraft:raw_gold",
  "minecraft:redstone_ore": "minecraft:redstone",
  "minecraft:deepslate_redstone_ore": "minecraft:redstone",
  "minecraft:lit_redstone_ore": "minecraft:redstone",
  "minecraft:lit_deepslate_redstone_ore": "minecraft:redstone",
  "minecraft:diamond_ore": "minecraft:diamond",
  "minecraft:deepslate_diamond_ore": "minecraft:diamond",
  "minecraft:emerald_ore": "minecraft:emerald",
  "minecraft:deepslate_emerald_ore": "minecraft:emerald",
  "minecraft:nether_gold_ore": "minecraft:gold_nugget",
};

const ORE_XP = {
  "minecraft:coal_ore": [0, 1, 2],
  "minecraft:deepslate_coal_ore": [0, 1, 2],
  "minecraft:quartz_ore": [2, 3, 4, 5],
  "minecraft:iron_ore": [0],
  "minecraft:deepslate_iron_ore": [0],
  "minecraft:copper_ore": [0],
  "minecraft:deepslate_copper_ore": [0],
  "minecraft:lapis_ore": [2, 3, 4, 5],
  "minecraft:deepslate_lapis_ore": [2, 3, 4, 5],
  "minecraft:gold_ore": [0],
  "minecraft:deepslate_gold_ore": [0],
  "minecraft:redstone_ore": [1, 2, 3, 4, 5],
  "minecraft:deepslate_redstone_ore": [1, 2, 3, 4, 5],
  "minecraft:lit_redstone_ore": [1, 2, 3, 4, 5],
  "minecraft:lit_deepslate_redstone_ore": [1, 2, 3, 4, 5],
  "minecraft:diamond_ore": [3, 4, 5, 6, 7],
  "minecraft:deepslate_diamond_ore": [3, 4, 5, 6, 7],
  "minecraft:emerald_ore": [3, 4, 5, 6, 7],
  "minecraft:deepslate_emerald_ore": [3, 4, 5, 6, 7],
  "minecraft:nether_gold_ore": [0, 1],
};

export { ORE_DROP, ORE_XP, PICKAXE_BREAKS };
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/config.js

```javascript
export const CFG = {
   deathObjective: 'Deaths',
   head: '§e[+] Welcome to Sleeplite SMP Community',
   queueDelayTicks: 150,
   dayStorageKey: 'welcome:firstJoin',
   title: {
      fadeInDuration: 0,
      fadeOutDuration: 50,
      stayDuration: 50,
   },
   welcomeSound: {
      name: 'random.toast',
      pitch: 1,
      volume: 1.0,
   },
};

export const buildSubtitle = (deaths) => `${String.fromCharCode(61360)} ${deaths}`;
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/dayCounter.js

```javascript
import { cache } from '../../../shared/cache.js';
import { CFG } from '../config.js';
import { thaiDateKey, parseThaiDateKey } from '../../../shared/datetime.js';

export const getPlayerDayNumber = (player) => {
   const key = cache.getPlayerDynamicProperty(player, CFG.dayStorageKey);

   if (!key) {
      const today = thaiDateKey();
      cache.setPlayerDynamicProperty(player, CFG.dayStorageKey, today);
      return 1;
   }

   const today = parseThaiDateKey(thaiDateKey());
   const first = parseThaiDateKey(key);
   return Math.floor((today - first) / 86400000) + 1;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/display.js

```javascript
import { cache } from '../../../shared/cache.js';
import { CFG, buildSubtitle } from '../config.js';
import { formatThaiDate } from '../../../shared/datetime.js';
import { addSound } from '../../../shared/utils.js';
import { PlayerTimeStorage } from '../../playerTime/PlayerTimeStorage.js';
import { formatPlayTime } from '../../playerTime/PlayerTimeUtils.js';

export const showWelcome = (player, deaths, dayNumber) => {
   cache.sendMessage(player, `${CFG.head}\n§7 Name: ${player.name}\n Deaths: ${deaths}\n Day: ${dayNumber}\n Play Time: ${formatPlayTime(PlayerTimeStorage.getPlayTime(player))}\n Date: ${formatThaiDate('dd/mm/yyyy HH:nn:ss', new Date())}`);
   cache.setTitle(player.onScreenDisplay, player.name, {
      fadeInDuration: CFG.title.fadeInDuration,
      fadeOutDuration: CFG.title.fadeOutDuration,
      stayDuration: CFG.title.stayDuration,
      subtitle: buildSubtitle(deaths),
   });
    addSound(player, CFG.welcomeSound.name, { pitch: CFG.welcomeSound.pitch, volume: CFG.welcomeSound.volume });
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/events.js

```javascript
import { pcheck } from '../../../shared/player.js';
import { enqueuePlayerWelcome } from './processor.js';

export const playerSpawnWelcome = (event) => {
   if (!event.initialSpawn) return;
   const player = event.player;
   if (!pcheck(player)) return;
   enqueuePlayerWelcome(player);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/processor.js

```javascript
import { system } from '@minecraft/server';
import { pcheck } from '../../../shared/player.js';
import { CFG } from '../config.js';
import { getDeathObjective, getPlayerDeaths } from './scoreboard.js';
import { enqueueWelcome, popDueWelcomes } from './state.js';
import { showWelcome } from './display.js';
import { getPlayerDayNumber } from './dayCounter.js';

export const enqueuePlayerWelcome = (player) => {
   enqueueWelcome(player, system.currentTick + CFG.queueDelayTicks);
};

export const processWelcomeQueue = () => {
   const due = popDueWelcomes(system.currentTick);
   if (due.length === 0) return;

   const objective = getDeathObjective();

   for (const player of due) {
      if (!pcheck(player)) continue;
      showWelcome(player, getPlayerDeaths(player, objective), getPlayerDayNumber(player));
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/scoreboard.js

```javascript
import { world } from '@minecraft/server';
import { logError } from '../../../events/logger.js';
import { CFG } from '../config.js';

export const getDeathObjective = () => {
   try {
      return world.scoreboard.getObjective(CFG.deathObjective);
   } catch {
      return undefined;
   }
};

export const getPlayerDeaths = (player, objective) => {
   if (!objective) return 0;

   const identity = player.scoreboardIdentity;
   if (!identity) return 0;

   try {
      if (!objective.hasParticipant(identity)) {
         objective.setScore(identity, 0);
         return 0;
      }

      return objective.getScore(identity) || 0;
   } catch (error) {
      logError('Welcome', 'getPlayerDeaths', error);
      return 0;
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/core/state.js

```javascript
const pendingWelcomes = [];

export const enqueueWelcome = (player, runAtTick) => {
   pendingWelcomes.push({ player, runAtTick });
};

export const popDueWelcomes = (now) => {
   const due = [];
   for (let i = pendingWelcomes.length - 1; i >= 0; i--) {
      if (pendingWelcomes[i].runAtTick <= now) {
         due.push(pendingWelcomes[i].player);
         pendingWelcomes.splice(i, 1);
      }
   }
   return due;
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/index.js

```javascript
export { playerSpawnWelcome } from './core/events.js';
export { processWelcomeQueue } from './core/processor.js';
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/Command.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from "@minecraft/server";
import { toggleZoom } from "./core.js";
import { pisPlayer, pcheck } from "./../../shared/player.js";

export function ZoomCommand(init) {
  init.customCommandRegistry.registerCommand(
    {
      name: "addon:zoom",
      description: "Toggle zoom mode",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },

    ({ sourceEntity }) => {
      if (!pisPlayer(sourceEntity)) {
        return {
          status: CustomCommandStatus.Failure,
          message: "Player only.",
        };
      }

      system.run(() => {
        if (!pcheck(sourceEntity)) return;
        toggleZoom(sourceEntity);
      });

      return {
        status: CustomCommandStatus.Success,
      };
    },
  );
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/Config.js

```javascript
import { EasingType, HudElement } from '@minecraft/server';

export const CONFIG_KEY = 'zoom';

export const DEFAULT_CONFIG = Object.freeze({
   playSound: true,
   hideHud: true,
});

export const ZOOM_CONFIG = Object.freeze({
   sound: {
      id: 'item.spyglass.use',
      options: {
         volume: 0.8,
      },
   },

   camera: {
      fov: 30,
      easeTime: 0.25,
      easeType: EasingType.OutCubic,
   },

   effect: {
      id: 'slowness',
      amplifier: 5,
      duration: 20 * 60 * 60,
      showParticles: false,
   },

   hud: [HudElement.Crosshair, HudElement.ToolTips, HudElement.ItemText, HudElement.StatusEffects],
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core.js

```javascript
import { applyZoom, clearZoom, playZoomSound } from "./Effect.js";
import { getPlayerConfig } from "./Storage.js";
import { pcheck } from './../../shared/player.js';

const activeZoomPlayers = new Set();

export function toggleZoom(player) {
  if (activeZoomPlayers.has(player.id)) {
    disableZoom(player);
    return;
  }
  enableZoom(player);
}

function enableZoom(player) {
  if (!pcheck(player)) return;

  activeZoomPlayers.add(player.id);

  const config = getPlayerConfig(player);

  applyZoom(player, config);

  if (config.playSound) {
    playZoomSound(player);
  }
}

function disableZoom(player) {
  if (!pcheck(player)) return;
  if (!activeZoomPlayers.has(player.id)) return;

  activeZoomPlayers.delete(player.id);

  const config = getPlayerConfig(player);

  clearZoom(player, config);

  if (config.playSound) {
    playZoomSound(player);
  }
}

export function zoomPlayerLeave(playerId) {
  activeZoomPlayers.delete(playerId);
}

export function zoomEntityDie(event) {
  const entity = event.deadEntity;
  if (entity.typeId !== 'minecraft:player') return;
  disableZoom(entity);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/Effect.js

```javascript
import { HudVisibility } from '@minecraft/server';
import { ZOOM_CONFIG } from './Config.js';
import { cache } from '../../shared/cache.js';
import { addSound } from '../../shared/utils.js';

export function playZoomSound(player) {
    addSound(player, ZOOM_CONFIG.sound.id, ZOOM_CONFIG.sound.options);
}

export function applyZoom(player, config) {
    player.camera.setFov({
        fov: ZOOM_CONFIG.camera.fov,
        easeOptions: ZOOM_CONFIG.camera,
    });

    cache.addEffect(player, ZOOM_CONFIG.effect.id, ZOOM_CONFIG.effect.duration, {
        amplifier: ZOOM_CONFIG.effect.amplifier,
        showParticles: ZOOM_CONFIG.effect.showParticles,
    });

    if (config.hideHud) {
        player.onScreenDisplay.setHudVisibility(HudVisibility.Hide, ZOOM_CONFIG.hud);
    }
}

export function clearZoom(player, config) {
    player.camera.clear();

    player.removeEffect(ZOOM_CONFIG.effect.id);

    if (config.hideHud) {
        player.onScreenDisplay.setHudVisibility(HudVisibility.Reset, ZOOM_CONFIG.hud);
    }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/Storage.js

```javascript
import { CONFIG_KEY, DEFAULT_CONFIG } from './Config.js';
import { Database } from '../../shared/database.js';

const configCache = new Map();

export function getPlayerConfig(player) {
   const cached = configCache.get(player.id);
   if (cached) return cached;

   let config = { ...DEFAULT_CONFIG };

   const parsedConfig = Database.loadPlayer(player, CONFIG_KEY, null);
   if (parsedConfig && typeof parsedConfig === 'object') {
      if (typeof parsedConfig.playSound === 'boolean') {
         config.playSound = parsedConfig.playSound;
      }

      if (typeof parsedConfig.hideHud === 'boolean') {
         config.hideHud = parsedConfig.hideHud;
      }
   }

   configCache.set(player.id, config);
   return config;
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/AnvilRepair.js

```javascript
import { system } from '@minecraft/server';
import { cache } from '../shared/cache.js';
import { addSound } from '../shared/utils.js';

const applyAnvilRepair = (block, permutation, damage, player, item) => {
   system.run(() => {
      let newDamage;

      if (damage === 'very_damaged') newDamage = 'slightly_damaged';
      else if (damage === 'slightly_damaged') newDamage = 'undamaged';
      else return;

      block.setPermutation(permutation.withState('damage', newDamage));

      addSound(player, 'random.anvil_use', {
         volume: 1.0,
         pitch: 1.0,
      });

      const inv = cache.getInventory(player);
      if (!inv) return;

      const slot = player.selectedSlotIndex;
      const amount = item.amount;

      if (amount > 1) {
         inv.setItem(slot, cache.createItemStack(item.typeId, amount - 1));
      } else {
         inv.setItem(slot, undefined);
      }
   });
};

export function handleRepairAnvil(event) {
   const { block, player, itemStack: item } = event;

   if (!item || item.typeId !== 'minecraft:iron_ingot' || player.isSneaking) return;

   const typeId = block.typeId;

   if (typeId !== 'minecraft:chipped_anvil' && typeId !== 'minecraft:damaged_anvil') return;

   const permutation = block.permutation;
   const damage = permutation.getState('damage');

   if (damage === 'undamaged') return;

   event.cancel = true;

   applyAnvilRepair(block, permutation, damage, player, item);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/AutoReplant.js

```javascript
import { BlockPermutation } from '@minecraft/server';
import { logError } from '../events/logger.js';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';

const CROP_MAP = {
   'minecraft:wheat': 'minecraft:wheat_seeds',
   'minecraft:carrots': 'minecraft:carrot',
   'minecraft:potatoes': 'minecraft:potato',
   'minecraft:beetroot': 'minecraft:beetroot_seeds',
};

const permCache = Object.create(null);

const getPerm = (id) => {
   if (id in permCache) return permCache[id];
   let perm = null;
   try {
      perm = BlockPermutation.resolve(id).withState('growth', 0);
   } catch (error) {
      logError('AutoReplant', 'getPerm', error);
   }
   permCache[id] = perm;
   return perm;
};

const consumeSeed = (container, seedId) => {
   const items = cache.getContainerItems(container);
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || item.typeId !== seedId) continue;

      if (item.amount > 1) {
         item.amount--;
         container.setItem(i, item);
      } else {
         container.setItem(i, undefined);
      }
      return true;
   }
   return false;
};

export const handleAutoReplant = (event) => {
   const player = event.player;
   if (!pcheck(player)) return;

   const perm = event.brokenBlockPermutation;
   if (!perm) return;

   const id = perm.type?.id;
   if (!id) return;

   const seedId = CROP_MAP[id];
   if (!seedId) return;
   if (perm.getState('growth') !== 7) return;

   const container = cache.getInventory(player);
   if (!container) return;

   if (consumeSeed(container, seedId)) {
      const newPerm = getPerm(id);
      if (newPerm) event.block.setPermutation(newPerm);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_armorData.js

```javascript
export const armorData = {
  "minecraft:leather_helmet": { armor: 1, toughness: 0, slot: "Head", maxReduction: 28 },
  "minecraft:leather_chestplate": { armor: 3, toughness: 0, slot: "Chest", maxReduction: 28 },
  "minecraft:leather_leggings": { armor: 2, toughness: 0, slot: "Legs", maxReduction: 28 },
  "minecraft:leather_boots": { armor: 1, toughness: 0, slot: "Feet", maxReduction: 28 },
  "minecraft:golden_helmet": { armor: 2, toughness: 0, slot: "Head", maxReduction: 44 },
  "minecraft:golden_chestplate": { armor: 5, toughness: 0, slot: "Chest", maxReduction: 44 },
  "minecraft:golden_leggings": { armor: 3, toughness: 0, slot: "Legs", maxReduction: 44 },
  "minecraft:golden_boots": { armor: 1, toughness: 0, slot: "Feet", maxReduction: 44 },
  "minecraft:chainmail_helmet": { armor: 2, toughness: 0, slot: "Head", maxReduction: 48 },
  "minecraft:chainmail_chestplate": { armor: 5, toughness: 0, slot: "Chest", maxReduction: 48 },
  "minecraft:chainmail_leggings": { armor: 4, toughness: 0, slot: "Legs", maxReduction: 48 },
  "minecraft:chainmail_boots": { armor: 1, toughness: 0, slot: "Feet", maxReduction: 48 },
  "minecraft:iron_helmet": { armor: 2, toughness: 0, slot: "Head", maxReduction: 60 },
  "minecraft:iron_chestplate": { armor: 6, toughness: 0, slot: "Chest", maxReduction: 60 },
  "minecraft:iron_leggings": { armor: 5, toughness: 0, slot: "Legs", maxReduction: 60 },
  "minecraft:iron_boots": { armor: 2, toughness: 0, slot: "Feet", maxReduction: 60 },
  "minecraft:diamond_helmet": { armor: 3, toughness: 2, slot: "Head", maxReduction: 80 },
  "minecraft:diamond_chestplate": { armor: 8, toughness: 2, slot: "Chest", maxReduction: 80 },
  "minecraft:diamond_leggings": { armor: 6, toughness: 2, slot: "Legs", maxReduction: 80 },
  "minecraft:diamond_boots": { armor: 3, toughness: 2, slot: "Feet", maxReduction: 80 },
  "minecraft:netherite_helmet": { armor: 3, toughness: 3, slot: "Head", maxReduction: 80 },
  "minecraft:netherite_chestplate": { armor: 8, toughness: 3, slot: "Chest", maxReduction: 80 },
  "minecraft:netherite_leggings": { armor: 6, toughness: 3, slot: "Legs", maxReduction: 80 },
  "minecraft:netherite_boots": { armor: 3, toughness: 3, slot: "Feet", maxReduction: 80 },
  "minecraft:turtle_shell": { armor: 2, toughness: 0, slot: "Head", maxReduction: 28 },
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_Durability.js

```javascript
import { EquipmentSlot } from '@minecraft/server';
import { armorData } from './help_armorData.js';
import { getDamageReduction } from './help_function.js';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';

const ARMOR_SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand];

const getEnchants = (item) => {
    const comp = cache.getEnchantable(item);
    return comp ? comp.getEnchantments() : null;
};

const buildLore = (item, playerTag, stats, enchants, damage) => {
    const durComp = cache.getDurability(item);
    const hasDur = !!durComp;
    const curDur = hasDur ? durComp.maxDurability - durComp.damage : 0;
    const maxDur = hasDur ? durComp.maxDurability : 0;

    let line = `§8[${playerTag}§8]\n`;

    if (stats) {
        line += `§r§7Armor: §a+${stats.armor}\n`;

        if (hasDur) line += `§r§7Armor Durability: ${curDur}/${maxDur}\n`;
        if (stats.toughness > 0) line += `§r§7Armor Toughness: §a+${stats.toughness}\n`;

        const { total, protectionBonus, breachReduction } = getDamageReduction(stats.armor, stats.toughness, enchants, damage);

        let reductionText = `§r§7Damage Reduction: §a+${total.toFixed(1)}%`;

        if (protectionBonus > 0 || breachReduction > 0) {
            let combo = '';

            if (protectionBonus > 0) combo += `+${protectionBonus.toFixed(1)}%`;
            if (breachReduction > 0) {
                if (combo) combo += ', ';
                combo += `-${breachReduction.toFixed(1)}%`;
            }

            if (combo) reductionText += ` §8(${combo})`;
        }

        line += reductionText;
    } else if (hasDur) {
        line += `§r§7Durability: ${curDur}/${maxDur}`;
    } else {
        return null;
    }
    return line;
};

const updateInventoryLore = (container, playerTag, damage) => {
    const items = cache.getContainerItems(container);

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item) continue;

        const enchants = getEnchants(item);
        const stats = armorData[item.typeId];

        const lore = buildLore(item, playerTag, stats, enchants, damage);
        if (!lore) continue;

        item.setLore(lore.split('\n'));
        container.setItem(i, item);
    }
};

const updateEquipmentLore = (equippable, playerTag, damage) => {
    for (const slot of ARMOR_SLOTS) {
        const eSlot = equippable.getEquipmentSlot(slot);
        if (!eSlot) continue;

        const item = eSlot.getItem();
        if (!item) continue;

        const enchants = getEnchants(item);
        const stats = armorData[item.typeId];

        const lore = buildLore(item, playerTag, stats, enchants, damage);
        if (!lore) continue;

        const currentLore = item.getLore();
        if (currentLore && currentLore.length > 0) {
            let hasTag = false;
            let hasMatch = false;

            for (const line of currentLore) {
                if (line.includes('§8@')) hasTag = true;
                if (line === lore) hasMatch = true;
            }

            if (hasTag && !currentLore.some((l) => l.includes(playerTag))) continue;
            if (hasMatch) continue;
        }

        item.setLore(lore.split('\n'));
        eSlot.setItem(item);
    }
};

export const dy = (player, damage = 10) => {
    if (!pcheck(player)) return;

    const inventory = cache.getInventoryComponent(player);
    const container = inventory?.container;
    if (!container) return;

    const equippable = cache.getEquippable(player);
    if (!equippable) return;

    const playerTag = `§8@${player.name}§r`;

    updateInventoryLore(container, playerTag, damage);
    updateEquipmentLore(equippable, playerTag, damage);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_function.js

```javascript
const getProtectionBonus = (enchants) => {
   if (!enchants) return { protectionBonus: 0, details: [] };

   let level = 0;
   for (const enchant of enchants) {
      if (enchant.type.id === 'protection') {
         level = enchant.level;
         break;
      }
   }

   if (level <= 0 || level > 4) {
      return { protectionBonus: 0, details: [] };
   }

   const bonus = Math.min(20, level * 4);
   return { protectionBonus: bonus, details: [`Protection: ${bonus}%`] };
};

const getBreachReduction = (enchants) => {
   if (!enchants) return 0;

   for (const enchant of enchants) {
      if (enchant.type.id === 'breach') return enchant.level * 15;
   }

   return 0;
};

export const getDamageReduction = (armor, toughness, enchants, damage) => {
   const baseReduction =
      Math.min(20, Math.max(armor / 5, armor - (4 * damage) / (Math.min(toughness, 20) + 8))) / 25;
   const { protectionBonus, details } = getProtectionBonus(enchants);
   const breachReduction = getBreachReduction(enchants);
   const total = Math.max(0, Math.min(80, baseReduction * 100 + protectionBonus - breachReduction));

   return {
      total,
      base: baseReduction * 100,
      protectionBonus,
      breachReduction,
      details,
   };
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help.js

```javascript
import { CommandPermissionLevel, CustomCommandStatus, system } from '@minecraft/server';
import { cache } from '../../shared/cache.js';
import { pcheck } from './../../shared/player.js';
import { dy } from './help_Durability.js';
import { ADMIN_HELP_TEXT, HELP_TEXT, RULE_TEXT, VOTE_TEXT, WEBSITES_TEXT } from './hhelpConfig.js';

const showHelp = (player) => {
   cache.sendMessage(player, HELP_TEXT);
   if (player.hasTag('admin')) cache.sendMessage(player, ADMIN_HELP_TEXT);
};

const showRule = (player) => {
   cache.sendMessage(player, RULE_TEXT);
};

const showWebsites = (player) => {
   cache.sendMessage(player, WEBSITES_TEXT);
};

const showVote = (player) => {
   cache.sendMessage(player, VOTE_TEXT);
};

export const helpmain = (event) => {
   const msg = event.message;
   if (!msg) return;

   const firstChar = msg.charCodeAt(0);
   if (firstChar !== 33) return;

   const command = msg.trim().toLowerCase();

   if (command === '!help') {
      event.cancel = true;
      const player = event.sender;
      if (pcheck(player)) showHelp(player);
      return;
   }
};

export const RegisterDurability = (init) => {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:d',
         description: '§7แสดงความทนทานไอเทมในตัว',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player))
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         system.run(() => dy(player));
         return { status: CustomCommandStatus.Success };
      },
   );
};

export const RegisterHelp = (init) => {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:help',
         description: 'Help - คําสั่งต่างๆ',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) {
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         }

         showHelp(player);
         return { status: CustomCommandStatus.Success };
      },
   );
};

export const RegisterRule = (init) => {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:rule',
         description: 'Rule',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) {
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         }

         showRule(player);
         return { status: CustomCommandStatus.Success };
      },
   );
};

export const RegisterVote = (init) => {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:vote',
         description: 'Vote',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) {
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         }

         showVote(player);
         return { status: CustomCommandStatus.Success };
      },
   );
};

export const RegisterWebsites = (init) => {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:websites',
         description: 'Websites',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
      },
      (origin) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) {
            return {
               status: CustomCommandStatus.Failure,
               message: '§cใช้ได้เฉพาะผู้เล่น',
            };
         }

         showWebsites(player);
         return { status: CustomCommandStatus.Success };
      },
   );
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/hhelpConfig.js

```javascript
export const HELP_TEXT = `§8--------- §eHelper §8---------
§7[§a/§7] /addon:help - คําสั่งต่างๆ
§7[§a/§7] /server Quick Server - เข้าร่วมเซิร์ฟเวอร์อื่นๆ
§7[§a/§7] /msg <ข้อความ> - ส่งข้อความส่วนตัว
§7[§a/§7] /rw Rwards - รับรางวัลล็อกอิน
§7[§a/§7] /r <ชื่อการเรียง> - เรียงไอเทมในตัว
§7[§a/§7] /c <ชื่อการเรียง> - เรียงไอเทมในกล่อง
§7[§a/§7] /xz <พิกัด x> <พิกัด z> - คำนวณพิกัดเนเทอร์
§7[§a/§7] /d Durability - แสดงความทนทานไอเทมในตัว และ แสดงแท็กชื่อ
`;

export const ADMIN_HELP_TEXT = `§8--------- §cHelper Admin §8---------
§7[§c/§7] !json - แสดงข้อมูล JSON Protection
§7[§c/§7] !reset-login - รีเซ็ตข้อมูล Reward
§7[§c/§7] !check-reward - แสดงข้อมูลล็อกอิน JSON Reward
§7[§c/§7] /ban <ผู้เล่น> [ระยะเวลา] [เหตุผล] - แบนผู้เล่น
§7[§c/§7] /unban <ชื่อ> - ปลดแบนผู้เล่น
§7[§c/§7] /kick <ผู้เล่น> [เหตุผล] - เตะผู้เล่น
§7[§c/§7] /banlist - ดูรายชื่อคนถูกแบน
`;

export const RULE_TEXT = `§8--------- §eRule §8---------
§7ห้ามใช้โปรแกรมโกงเกม (Mod/Hack X-ray, AutoClicker, Fly Hack)
§7ห้ามกลั่นแกล้ง (Griefing) ทำลายสิ่งปลูกสร้างผู้อื่น
§7ห้ามขโมยไอเท็มหรือทำลายทรัพย์สินผู้อื่น
§7ให้เกียรติซึ่งกันและกัน (ห้ามหยาบคาย/เหยียด/ดราม่า)
§7การตัดสินของแอดมินถือเป็นที่สุด
§8------------------------`;

export const WEBSITES_TEXT = `§8--------- §eWebsites §8---------
§7Discord: §9discord.gg/gtqfbmvTJK
§7Website: §9solightzz.gitbook.io/sleeplite
§7TikTok: §9www.tiktok.com/@sleeplite.official
§7YouTube: §9www.youtube.com/@RemixDez
§7Facebook: §9www.facebook.com/Reimdes
§7McThai: §9mc.in.th
§8------------------------`;

export const VOTE_TEXT = `§8--------- §eVote §8---------
§7โหวตเซิร์ฟเวอร์และรับรางวัลได้ที่:
§7Discord: §9discord.gg/gtqfbmvTJK
§7Website: §9solightzz.gitbook.io/sleeplite
§8------------------------`;
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/nether.js

```javascript
import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system } from '@minecraft/server';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';

const DIM_OVERWORLD = 'minecraft:overworld';
const DIM_NETHER = 'minecraft:nether';

const PREFIX = '§7[§l\u00BB§r§7] ';
const MSG_UNSUPPORTED = '§eไม่สามารถคำนวณได้ในมิตินี้';

const sendCalculated = (player, x, z) => {
   if (!pcheck(player)) return;

   const dimId = player.dimension.id;
   const rx = Math.round(x);
   const rz = Math.round(z);

   let msg;
   if (dimId === DIM_OVERWORLD) {
      const nx = Math.floor(x * 0.125);
      const nz = Math.floor(z * 0.125);
      msg = `${PREFIX}§aOverworld: <x${rx}> <z${rz}> §cNether: <x${nx}> <z${nz}>`;
   } else if (dimId === DIM_NETHER) {
      const ox = Math.floor(x * 8);
      const oz = Math.floor(z * 8);
      msg = `${PREFIX}§cNether: X=${rx}, Z=${rz} §aOverworld: X=${ox}, Z=${oz}`;
   } else {
      msg = MSG_UNSUPPORTED;
   }

   cache.sendMessage(player, msg);
};

export function RegisterNetherCalc(init) {
   init.customCommandRegistry.registerCommand(
      {
         name: 'addon:xz',
         description: '§7คำนวณพิกัด Overworld ↔ Nether',
         permissionLevel: CommandPermissionLevel.Any,
         cheatsRequired: false,
         optionalParameters: [
            { name: 'x', type: CustomCommandParamType.Float },
            { name: 'z', type: CustomCommandParamType.Float },
         ],
      },
      (origin, x, z) => {
         const player = origin.sourceEntity;
         if (!pcheck(player)) return { status: CustomCommandStatus.Failure, message: '§cใช้ได้เฉพาะผู้เล่น' };

         system.run(() => {
            if (!pcheck(player)) return;
            if (x === undefined || z === undefined) {
               const loc = player.location;
               sendCalculated(player, loc.x, loc.z);
            } else {
               sendCalculated(player, x, z);
            }
         });
         return { status: CustomCommandStatus.Success };
      },
   );
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/OpenDoor.js

```javascript
import { logError } from '../events/logger.js';

const DOOR_SUFFIX = '_door';
const TRAP_KEYWORD = 'trap';

const NEIGHBOR_GETTERS = [(block) => block.east(), (block) => block.west(), (block) => block.north(), (block) => block.south()];

function isDoorBlock(block) {
   const typeId = block.typeId;
   return typeId.endsWith(DOOR_SUFFIX) && !typeId.includes(TRAP_KEYWORD);
}

function syncAdjacentDoor(sourceBlock, openBit, cardinalDirection) {
   for (const getNeighbor of NEIGHBOR_GETTERS) {
      const neighbor = getNeighbor(sourceBlock);
      if (!isDoorBlock(neighbor)) continue;

      const permutation = neighbor.permutation;
      const neighborDirection = permutation.getState('minecraft:cardinal_direction');
      if (neighborDirection !== cardinalDirection) continue;

      neighbor.setPermutation(permutation.withState('open_bit', openBit));
   }
}

export const openDoor = (event) => {
   try {
      if (!event?.block) return;

      const block = event.block;
      if (!isDoorBlock(block)) return;

      const permutation = block.permutation;
      const cardinalDirection = permutation.getState('minecraft:cardinal_direction');
      const openBit = permutation.getState('open_bit');

      syncAdjacentDoor(block, openBit, cardinalDirection);
   } catch (error) {
      logError('OpenDoor', 'openDoor failed for ' + (event?.block?.typeId || 'unknown'), error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/setting.js

```javascript
import { DisplaySlotId, HudElement, HudVisibility, ObjectiveSortOrder, world } from '@minecraft/server';
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { logError } from '../events/logger.js';
import { cache } from '../shared/cache.js';
import { pcheck } from '../shared/player.js';

const OBJECTIVE_DEATHS = 'Deaths';
const OBJECTIVE_DEATHS_PLUS = 'DeathsPlus';
const HUD_ITEM_TEXT = 'item_text';
const HUD_STATUS_EFFECTS = 'status_effects';
const HUD_TOOLTIPS = 'tooltips';
const HUD_TOUCH_CONTROLS = 'touch_controls';
const HUD_TAG_PREFIX = 'hud.';
const HUD_ELEMENT_BY_KEY = new Map([
   [HUD_ITEM_TEXT, HudElement.ItemText],
   [HUD_STATUS_EFFECTS, HudElement.StatusEffects],
   [HUD_TOOLTIPS, HudElement.ToolTips],
   [HUD_TOUCH_CONTROLS, HudElement.TouchControls],
]);

const mainMenu = async (player) => {
   cache.playSound(player, 'block.loom.use');

   const form = new ActionFormData();
   form.title('Settings');
   form.button('Server Settings', 'textures/ui/sidebar_icons/categories');
   form.button('HUD Settings', 'textures/ui/sidebar_icons/my_characters');
   form.label('                @Sleeplite 2026');
   const response = await form.show(player);
   if (response.canceled) {
      return;
   }

   if (response.selection === 0) {
      await serverSettings(player);
      return;
   }

   if (response.selection === 1) {
      await hudSettings(player);
   }
};

const hasDisplayObjective = (slotId, objectiveId) => {
   const slot = world.scoreboard.getObjectiveAtDisplaySlot(slotId);
   if (!slot || !slot.objective) return false;

   return slot.objective.id === objectiveId;
};

const getOrCreateObjective = (id, player) => {
   let objective = world.scoreboard.getObjective(id);
   if (objective) return objective;

   try {
      objective = world.scoreboard.addObjective(id);
      return objective;
   } catch (error) {
      cache.sendMessage(player, `§c[x] ไม่สามารถสร้าง Scoreboard '${id}' ได้`);
      logError('setting', 'objective_create_error ' + id, error);
      return undefined;
   }
};

const updateServerSettings = (values, deathsObjective, deathsPlusObjective) => {
   const [showCoordinates, showDaysPlayed, showSidebarDeaths, showBelowNameDeaths] = values;

   world.gameRules.showCoordinates = showCoordinates;
   world.gameRules.showDaysPlayed = showDaysPlayed;

   if (showSidebarDeaths) {
      world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, {
         objective: deathsObjective,
         sortOrder: ObjectiveSortOrder.Descending,
      });
   } else {
      world.scoreboard.clearObjectiveAtDisplaySlot(DisplaySlotId.Sidebar);
   }

   if (showBelowNameDeaths) {
      world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.BelowName, {
         objective: deathsPlusObjective,
         sortOrder: ObjectiveSortOrder.Descending,
      });
   } else {
      world.scoreboard.clearObjectiveAtDisplaySlot(DisplaySlotId.BelowName);
   }
};

const serverSettings = async (player) => {
   const deathsObjective = getOrCreateObjective(OBJECTIVE_DEATHS, player);
   if (!deathsObjective) return;
   const deathsPlusObjective = getOrCreateObjective(OBJECTIVE_DEATHS_PLUS, player);
   if (!deathsPlusObjective) return;

   try {
      cache.playSound(player, 'block.smithing_table.use');

      const form = new ModalFormData();
      form.title('Server Setting');
      form.toggle('Show XYZ', { defaultValue: world.gameRules.showCoordinates });
      form.toggle('Show Day', { defaultValue: world.gameRules.showDaysPlayed });

      form.toggle('Sidebar Death Count', {
         defaultValue: hasDisplayObjective(DisplaySlotId.Sidebar, OBJECTIVE_DEATHS),
      });

      form.toggle('Belowname Death Count', {
         defaultValue: hasDisplayObjective(DisplaySlotId.BelowName, OBJECTIVE_DEATHS_PLUS),
      });

      const response = await form.show(player);

      if (response.canceled || !response.formValues) {
         return;
      }
      updateServerSettings(response.formValues, deathsObjective, deathsPlusObjective);
      cache.playSound(player, 'random.orb');
   } catch (error) {
      logError('setting', 'server_settings_error', error);
   }
};

const getHudTag = (element) => `${HUD_TAG_PREFIX}${element}`;
const hasHudTag = (player, element) => player.hasTag(getHudTag(element));

const setHudElement = (player, element, hideElement) => {
   try {
      const hudElement = HUD_ELEMENT_BY_KEY.get(element);
      if (hudElement === undefined) return;

      player.onScreenDisplay.setHudVisibility(hideElement ? HudVisibility.Hide : HudVisibility.Reset, [hudElement]);

      if (hideElement) {
         player.addTag(getHudTag(element));
         return;
      }

      player.removeTag(getHudTag(element));
   } catch (error) {
      logError('setting', 'hud_command_error ' + element, error);
      cache.sendMessage(player, `§c[x] ไม่สามารถปรับ HUD ${element} ได้`);
   }
};

const hudSettings = async (player) => {
   try {
      cache.playSound(player, 'block.cartography_table.use');

      const form = new ModalFormData();
      form.title('HUD Setting');
      form.toggle('Item Text', { defaultValue: hasHudTag(player, HUD_ITEM_TEXT) });

      form.toggle('Status Effects', { defaultValue: hasHudTag(player, HUD_STATUS_EFFECTS) });
      form.toggle('ToolTips', { defaultValue: hasHudTag(player, HUD_TOOLTIPS) });
      form.toggle('Touch Controls', { defaultValue: hasHudTag(player, HUD_TOUCH_CONTROLS) });
      const response = await form.show(player);

      if (response.canceled || !response.formValues) {
         return;
      }

      const [hideItemText, hideStatusEffects, hideTooltips, hideTouchControls] = response.formValues;
      setHudElement(player, HUD_ITEM_TEXT, hideItemText);
      setHudElement(player, HUD_STATUS_EFFECTS, hideStatusEffects);
      setHudElement(player, HUD_TOOLTIPS, hideTooltips);
      setHudElement(player, HUD_TOUCH_CONTROLS, hideTouchControls);
      cache.playSound(player, 'random.orb');
   } catch (error) {
      logError('setting', 'hud_settings_error', error);
   }
};

export const setting_main = ({ source }) => {
   if (!pcheck(source)) return;
   mainMenu(source);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/SpongeAbsorption.js

```javascript
import { BlockPermutation } from '@minecraft/server';
import { logError } from '../events/logger.js';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';

const SPONGE = 'minecraft:sponge';
const WATER = 'minecraft:water';
const MAX_DISTANCE = 6;

const findSpongeSlot = (items) => {
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.typeId === SPONGE) return i;
   }

   return -1;
};

const getSpongeSlot = (player, container) => {
   const items = cache.getContainerItems(container);
   const selectedSlot = player.selectedSlotIndex;

   if (selectedSlot >= 0 && selectedSlot < items.length) {
      const selectedItem = items[selectedSlot];

      if (selectedItem && selectedItem.typeId === SPONGE) return selectedSlot;
   }

   return findSpongeSlot(items);
};

const getTargetWaterBlock = (player) => {
   const hit = player.getBlockFromViewDirection({
      maxDistance: MAX_DISTANCE,
      includeLiquidBlocks: true,
      includePassableBlocks: true,
   });

   if (!hit || !hit.block || !hit.block.isValid) return undefined;
   if (hit.block.typeId !== WATER) return undefined;
   return hit.block;
};

const consumeSponge = (container, slot) => {
   const item = cache.getContainerItems(container)[slot];
   if (!item || item.typeId !== SPONGE) return false;
   if (item.amount > 1) {
      item.amount--;
      container.setItem(slot, item);
      return true;
   }

   container.setItem(slot, undefined);
   return true;
};

let _spongePermutation;
const getSpongePerm = () => _spongePermutation || (_spongePermutation = BlockPermutation.resolve(SPONGE));

const absorbWaterWithSponge = (container, slot, block) => {
   if (!consumeSponge(container, slot)) return;
   block.setPermutation(getSpongePerm());
};

export const handleSpongeAbsorption = (event) => {
   try {
      const item = event.itemStack;
      if (!item || item.typeId !== SPONGE) return;

      const player = event.source;
      if (!pcheck(player)) return;

      const container = cache.getInventory(player);
      if (!container) return;

      const slot = getSpongeSlot(player, container);
      if (slot === -1) return;

      const waterBlock = getTargetWaterBlock(player);
      if (!waterBlock) return;

      if (!pcheck(player) || !waterBlock.isValid) return;
      absorbWaterWithSponge(container, slot, waterBlock);
   } catch (error) {
      logError('SpongeAbsorption', 'handleSpongeAbsorption', error);
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/plugin/title.js

```javascript
import { Registry } from '../events/registry.js';
import { cache } from '../shared/cache.js';
import { pcheck } from './../shared/player.js';
import { addSound } from '../shared/utils.js';

const BOSS_IDS = new Set(['minecraft:ender_dragon', 'minecraft:wither']);
const BOSS_TAG = 'boss';
const RADIUS = 128;
const RADIUS_SQ = RADIUS * RADIUS;

const activeAnimations = [];

const formatName = (id) => {
   const parts = id.replace('minecraft:', '').split('_');
   let text = '';

   for (const part of parts) {
      if (!part) continue;
      if (text) text += ' ';
      text += part[0].toUpperCase() + part.slice(1);
   }

   return text;
};

const collectPlayersByDimension = (players) => {
   const playersByDimension = new Map();

   for (const player of players) {
      if (!pcheck(player)) continue;
      const dimId = player.dimension.id;
      let bucket = playersByDimension.get(dimId);

      if (!bucket) {
         bucket = [];
         playersByDimension.set(dimId, bucket);
      }

      bucket.push(player);
   }

   return playersByDimension;
};

const getNearbyPlayers = (origin, candidates, out) => {
   if (!candidates || candidates.length === 0) return;

   const ex = origin.x;
   const ey = origin.y;
   const ez = origin.z;

   for (const player of candidates) {
      const dx = player.location.x - ex;
      const dy = player.location.y - ey;
      const dz = player.location.z - ez;

      if (dx * dx + dy * dy + dz * dz <= RADIUS_SQ) out.push(player);
   }
};

const createAnimation = (entity, bossName, subtitle, isDeath) => ({
   entity,
   bossName,
   subtitle,
   spawnLocation: { x: entity.location.x, y: entity.location.y, z: entity.location.z },
   finalSound: isDeath ? 'mob.warden.death' : 'ambient.weather.thunder',
   finalText: `${isDeath ? '§c' : '§e'}- ${bossName} -`,
   charIndex: 0,
   maxCharIndex: bossName.length,
});

const playAnimationStep = (animation, playersByDimension, recipients) => {
   const { entity, bossName, subtitle, spawnLocation, finalSound, finalText, charIndex, maxCharIndex } = animation;
   if (!entity || !entity.isValid || charIndex > maxCharIndex) return false;

   const options = {
      fadeInDuration: 0,
      fadeOutDuration: 50,
      stayDuration: 80,
      subtitle,
   };

   const dimId = entity.dimension.id;

   recipients.length = 0;

   getNearbyPlayers(spawnLocation, playersByDimension.get(dimId), recipients);

   if (recipients.length === 0) return true;

   const isFinal = charIndex === maxCharIndex;
   const titleText = isFinal ? finalText : bossName.slice(0, charIndex + 1);

   for (const player of recipients) {
      cache.setTitle(player.onScreenDisplay, titleText, options);
      if (isFinal) {
         addSound(player, finalSound, { volume: 0.5, pitch: 1 });
      }
   }

   animation.charIndex++;
   return animation.charIndex <= maxCharIndex;
};

export const processActiveAnimations = () => {
   if (activeAnimations.length === 0) return;

   // ดึงรายชื่อผู้เล่นออนไลน์จาก Registry เพื่อหลีกเลี่ยง overhead ของการวนหาแบบ O(N) ใน tick loop ถี่ๆ
   const onlinePlayers = Registry.getPlayers();
   const playersByDimension = collectPlayersByDimension(onlinePlayers);
   const recipients = [];

   for (let index = 0; index < activeAnimations.length; index++) {
      const animation = activeAnimations[index];
      const keepRunning = playAnimationStep(animation, playersByDimension, recipients);

      if (keepRunning) continue;
      const lastIndex = activeAnimations.length - 1;
      activeAnimations[index] = activeAnimations[lastIndex];

      activeAnimations.pop();

      index--;
   }
};

const enqueueBossTitle = (entity, subtitle, isDeath) => {
   activeAnimations.push(createAnimation(entity, formatName(entity.typeId), subtitle, isDeath));
};

export const itile_main = (event) => {
   const entity = event.entity;
   if (!entity || !entity.isValid || !BOSS_IDS.has(entity.typeId) || entity.hasTag(BOSS_TAG)) return;
   entity.addTag(BOSS_TAG);
   enqueueBossTitle(entity, 'Spawn', false);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/ChatSend.js

```javascript
import { helpmain } from '../plugin/help/help.js';
import { RewardchatSend } from '../module/rewards/system.js';
import { onChat } from '../module/protection/core/events.js';
import { router } from '../events/index.js';

router.on('beforeChatSend', helpmain);
router.on('beforeChatSend', RewardchatSend);
router.on('beforeChatSend', onChat);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/EntityDie.js

```javascript
import { DeathCounter } from '../module/dropheads/event.js';
import { gravestone_main } from '../module/graveStones/core/spawner.js';
import { onMagnetPlayerDie } from '../module/magNet/core/events.js';
import { zoomEntityDie } from '../module/zoom/core.js';
import { router } from '../events/index.js';

router.on('afterEntityDie', gravestone_main, { typeId: 'minecraft:player' });
router.on('afterEntityDie', DeathCounter, { typeId: 'minecraft:player' });
router.on('afterEntityDie', onMagnetPlayerDie, { typeId: 'minecraft:player' });
router.on('afterEntityDie', zoomEntityDie, { typeId: 'minecraft:player' });
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/EntityHurt.js

```javascript
import { onEntityHurt } from '../module/protection/core/events.js';
import { router } from '../events/index.js';

router.on('beforeEntityHurt', (event) => {
   if (event.hurtEntity?.typeId !== 'minecraft:player') return;
   onEntityHurt(event);
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/EntitySpawn.js

```javascript
import { itile_main } from '../plugin/title.js';
import { router } from '../events/index.js';

router.on('afterEntitySpawn', itile_main, { typeId: 'minecraft:ender_dragon' });
router.on('afterEntitySpawn', itile_main, { typeId: 'minecraft:wither' });
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/Explosion.js

```javascript
import { onExplosion } from '../module/protection/core/events.js';
import { EventSpawnProtec } from '../module/spawnProtection/core/events.js';
import { router } from '../events/index.js';

router.on('beforeExplosion', EventSpawnProtec.explosion);
router.on('beforeExplosion', onExplosion);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/ItemUse.js

```javascript
import { router } from '../events/index.js';
import { logError } from '../events/logger.js';
import { openBanMenu } from '../module/banPlayers/ui/menu.js';
import { showCamMenu } from '../module/cam/ui.js';
import { showMenuEmote } from '../module/emotes/functions.js';
import { FullBrightUseItem } from '../module/fullBright/events.js';
import { onJobItemUse } from '../module/jobs/Job.js';
import { onMagnetUse } from '../module/magNet/core/events.js';
import { chatRankItemUse } from '../module/nametag/events.js';
import { onItemUse } from '../module/protection/core/events.js';
import { showMenuReport } from '../module/report/ui/main-menu.js';
import { RewarditemUse } from '../module/rewards/system.js';
import { setting_main } from '../plugin/setting.js';
import { handleSpongeAbsorption } from '../plugin/SpongeAbsorption.js';

const itemHandlers = [
   { prefix: 'addon:magnet_', run: onMagnetUse },
   { prefix: 'addon:fullbright_', run: FullBrightUseItem },
   { prefix: 'addon:job', run: onJobItemUse },
   { prefix: 'addon:setting', run: setting_main },
   { prefix: 'addon:protection', run: onItemUse },
   { prefix: 'addon:trade', run: RewarditemUse },
   { prefix: 'addon:emote', run: showMenuEmote },
   { prefix: 'addon:report', run: showMenuReport },
   { prefix: 'addon:admin', run: chatRankItemUse },
   { prefix: 'minecraft:sponge', run: handleSpongeAbsorption },
   { prefix: 'addon:cam', run: showCamMenu },
   { prefix: 'minecraft:barrier', run: openBanMenu },
];

router.on('afterItemUse', (event) => {
   const stack = event.itemStack;
   if (!stack) return;

   for (let i = 0; i < itemHandlers.length; i++) {
      const { prefix, run } = itemHandlers[i];
      if (stack.typeId.startsWith(prefix)) {
         try {
            run(event);
         } catch (error) {
            logError('ItemUse', `${prefix} handler error`, error);
         }
         return;
      }
   }
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerBreakBlock.js

```javascript
import { onBlockEdit } from '../module/protection/core/events.js';
import { EventSpawnProtec } from '../module/spawnProtection/core/events.js';
import { TreeCapitatorBreakBlock } from '../module/treeCapitator/core/events.js';
import { VeinMiner } from '../module/veinMiner/core/events.js';
import { handleAutoReplant } from '../plugin/AutoReplant.js';
import { router } from '../events/index.js';

router.on('beforePlayerBreakBlock', EventSpawnProtec.edit('break'));
router.on('beforePlayerBreakBlock', onBlockEdit);
router.on('beforePlayerBreakBlock', VeinMiner);

router.on('afterPlayerBreakBlock', handleAutoReplant);
router.on('afterPlayerBreakBlock', TreeCapitatorBreakBlock);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerDimensionChange.js

```javascript
import { handlePlayerDimensionChange } from '../module/biometype/system.js';
import { router } from '../events/index.js';

router.on('afterPlayerDimensionChange', handlePlayerDimensionChange);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerInteractWithBlock.js

```javascript
import { touch } from '../module/endPortalFrame/play.js';
import { onBlockEdit } from '../module/protection/core/events.js';
import { EventSpawnProtec } from '../module/spawnProtection/core/events.js';
import { handleRepairAnvil } from '../plugin/AnvilRepair.js';
import { openDoor } from '../plugin/OpenDoor.js';
import { router } from '../events/index.js';

router.on('beforePlayerInteractBlock', touch);
router.on('beforePlayerInteractBlock', EventSpawnProtec.interact);
router.on('beforePlayerInteractBlock', onBlockEdit);
router.on('beforePlayerInteractBlock', handleRepairAnvil);
router.on('afterPlayerInteractBlock', openDoor);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerInteractWithEntity.js

```javascript
import { onGravestoneInteract } from '../module/graveStones/core/interact.js';
import { onEntityInteract } from '../module/protection/core/events.js';
import { router } from '../events/index.js';

router.on('beforePlayerInteractEntity', onGravestoneInteract);
router.on('beforePlayerInteractEntity', onEntityInteract);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerJoin.js

```javascript
import { chatRankPlayerJoin } from "../module/nametag/events.js";
import { onPlayerJoinCheckBan } from "../module/banPlayers/core/events.js";
import { playerTimeJoin } from "../module/playerTime/index.js";
import { router } from "../events/index.js";

router.on('afterPlayerJoin', chatRankPlayerJoin);
router.on('afterPlayerJoin', onPlayerJoinCheckBan);
router.on('afterPlayerJoin', playerTimeJoin);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerLeave.js

```javascript
import { router } from '../events/index.js';
import { playerLeaveAfk } from '../module/AFKCinematic/core/poller.js';
import { flashLeave } from '../module/flashlight/core/events.js';
import { onLeaveFullBright } from '../module/fullBright/events.js';
import { onJobPlayerLeave } from '../module/jobs/Job.js';
import { onMagnetPlayerLeave } from '../module/magNet/core/events.js';
import { playerTimeLeave } from '../module/playerTime/index.js';
import { onPlayerLeave } from '../module/protection/core/events.js';
import { zoomPlayerLeave } from '../module/zoom/core.js';
import { JobQueue } from '../shared/jobQueue.js';

router.on('beforePlayerLeave', onLeaveFullBright);
router.on('beforePlayerLeave', onPlayerLeave);
router.on('beforePlayerLeave', playerTimeLeave);
router.on('afterPlayerLeave', onMagnetPlayerLeave);
router.on('afterPlayerLeave', playerLeaveAfk);
router.on('afterPlayerLeave', flashLeave);
router.on('afterPlayerLeave', onJobPlayerLeave);
router.on('afterPlayerLeave', zoomPlayerLeave);
router.on('afterPlayerLeave', JobQueue.cleanupPlayerState);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerPlaceBlock.js

```javascript
import { onBlockEdit } from '../module/protection/core/events.js';
import { EventSpawnProtec } from '../module/spawnProtection/core/events.js';
import { router } from '../events/index.js';

router.on('beforePlayerPlaceBlock', EventSpawnProtec.edit('place'));
router.on('beforePlayerPlaceBlock', onBlockEdit);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerSpawn.js

```javascript
import { flashSpawn } from "../module/flashlight/core/events.js";
import { onPlayerSpawnFullBright } from "../module/fullBright/events.js";
import { playerSpawnWelcome } from "../module/welcome/index.js";
import { router } from "../events/index.js";

router.on('afterPlayerSpawn', playerSpawnWelcome);
router.on('afterPlayerSpawn', flashSpawn);
router.on('afterPlayerSpawn', onPlayerSpawnFullBright);
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/Startup.js

```javascript
import { system } from '@minecraft/server';
import { logWarn } from '../events/logger.js';
import { runEventHandlers } from '../events/utils.js';
import { registerCommandAFK } from '../module/AFKCinematic/commands/afk-command.js';
import { registerBanCommands } from '../module/banPlayers/commands/ban-command.js';
import { BanDatabase } from '../module/banPlayers/core/database.js';
import { registerCommands } from '../module/customCommands/Register.js';
import { registerSortCommands } from '../module/inventorySorter/commands/sort-command.js';
import { registerPlayTimeCommand } from '../module/playerTime/commands/playtime-command.js';
import { zoneDatabase } from '../module/protection/core/database.js';
import { RegisterRewards } from '../module/rewards/system.js';
import { RegisterSpawnProtection } from '../module/spawnProtection/command.js';
import { loadSpawnProtec } from '../module/spawnProtection/core/database.js';
import { ZoomCommand } from '../module/zoom/Command.js';
import { RegisterDurability, RegisterHelp, RegisterRule, RegisterVote, RegisterWebsites } from '../plugin/help/help.js';
import { RegisterNetherCalc } from '../plugin/nether.js';

// โหลดข้อมูลโซนและแบนตอนเริ่มเกม
system.run(() => {
   zoneDatabase.load();
   BanDatabase.load();
   loadSpawnProtec();
});
// รายการฟังก์ชันที่ต้องลงทะเบียนคำสั่งตอนเกมเริ่ม
const startupHandlers = [
   registerCommands, // addon:server
   registerCommandAFK, // addon:afk
   registerSortCommands, // addon:c, addon:r
   RegisterRewards, // addon:rw
   RegisterHelp, // addon:help
   RegisterRule, // addon:rule
   RegisterVote, // addon:vote
   RegisterWebsites, // addon:websites
   RegisterDurability, // addon:d
   RegisterNetherCalc, // addon:xz
   ZoomCommand, // addon:zoom
   RegisterSpawnProtection, // addon:spawnprotec
   registerBanCommands, // addon:ban, addon:unban, addon:kick, addon:banlist
   registerPlayTimeCommand, // addon:playtime
];

system.beforeEvents.startup.subscribe((event) => {
   try {
      runEventHandlers('Startup', startupHandlers, event);
   } catch (error) {
      logWarn('Startup', 'register error', error);
   }
});
```

### behavior_packs/Javascript For Bedrock BP/scripts/router/System.RunInterval.js

```javascript
import { handleIdlePoller } from '../module/AFKCinematic/core/poller.js';
import { FlashlightRunInterval } from '../module/flashlight/core/runner.js';
import { processJobs } from '../module/treeCapitator/core/processor.js';
import { processVeinJobs } from '../module/veinMiner/core/processor.js';
import { cinematicScheduler } from '../module/AFKCinematic/core/scheduler.js';
import { processTimers } from '../module/jobs/ViewJob.js';
import { processWelcomeQueue } from '../module/welcome/index.js';
import { processActiveAnimations } from '../plugin/title.js';
import { renderBorderParticles } from '../module/protection/core/borders.js';
import { magnetTick } from '../module/magNet/core/loop.js';
import { MagnetConfig } from '../module/magNet/config.js';
import { Interval } from '../events/interval.js';

Interval.register(FlashlightRunInterval, 2);
Interval.register(handleIdlePoller, 20);
Interval.register(processJobs, 1);
Interval.register(processVeinJobs, 1);
Interval.register(() => cinematicScheduler.tick(), 1);
Interval.register(processTimers, 20);
Interval.register(processWelcomeQueue, 5);
Interval.register(processActiveAnimations, 5);
Interval.register(renderBorderParticles, 40);
Interval.register(magnetTick, MagnetConfig.TICK_SPEED);
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/block.js

```javascript
export const getDimLocKey = (dimId, x, y, z) => `${dimId} ${x},${y},${z}`;

export const getBlockSafe = (dim, loc) => {
   try {
      return dim.getBlock(loc);
   } catch {
      return undefined;
   }
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js

```javascript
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
      _dynCache.set(key, value);
      return world.setDynamicProperty(key, value);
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
      _playerDynCache.set(k, value);
      return player.setDynamicProperty(key, value);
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
      if (!entity) return;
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

   runCommand(dimension, command) {
      if (!dimension) return;
      return dimension.runCommand(command);
   }
}

_instance = new ApiCache();

export const cache = _instance;
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/database.js

```javascript
import { cache } from './cache.js';

const _parse = (raw, fallback) => {
   if (!raw) return fallback;
   try {
      return JSON.parse(raw);
   } catch {
      return fallback;
   }
};

export class Database {
   static loadGlobal(key, fallback = {}) {
      return _parse(cache.getDynamicProperty(key), fallback);
   }

   static saveGlobal(key, value) {
      return cache.setDynamicProperty(key, JSON.stringify(value));
   }

   static loadPlayer(player, key, fallback = {}) {
      return _parse(cache.getPlayerDynamicProperty(player, key), fallback);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/datetime.js

```javascript
const pad2 = (n) => String(n).padStart(2, '0');

export const nowUnix = () => Math.floor(Date.now() / 1000);

export const formatThaiDateTime = (timestampSeconds) => {
   const ts = (timestampSeconds ?? nowUnix()) + 7 * 3600;
   const d = new Date(ts * 1000);
   return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};

const THAI_OFFSET_MS = 7 * 3600 * 1000;

export const formatThaiDate = (format, date = new Date()) => {
   const d = new Date((date?.getTime?.() ?? Date.now()) + THAI_OFFSET_MS);
   const map = {
      yyyy: d.getUTCFullYear(),
      mm: pad2(d.getUTCMonth() + 1),
      dd: pad2(d.getUTCDate()),
      HH: pad2(d.getUTCHours()),
      nn: pad2(d.getUTCMinutes()),
      ss: pad2(d.getUTCSeconds()),
   };
   return format.replace(/yyyy|mm|dd|HH|nn|ss/g, (token) => map[token]);
};

export const thaiDateKey = (date = new Date()) => {
   const d = new Date((date?.getTime?.() ?? Date.now()) + THAI_OFFSET_MS);
   return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

export const parseThaiDateKey = (key) => {
   const [dd, mm, yyyy] = String(key).split('/').map(Number);
   return Date.UTC(yyyy, mm - 1, dd);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/durability.js

```javascript
import { EquipmentSlot } from '@minecraft/server';
import { cache } from './cache.js';

export class Durability {
   static applyDurabilityDamage(player, item, amount, unbreakLevel = 0) {
      if (amount <= 0 || !item) return;

      const dur = cache.getDurability(item);
      if (!dur) return;

      let actual = 0;
      for (let iteration = 0; iteration < amount; iteration++) {
         if (Math.random() * 100 <= 100 / (unbreakLevel + 1)) {
            actual++;
         }
      }

      if (actual <= 0) return;

      dur.damage = Math.min(dur.damage + actual, dur.maxDurability);

      const equip = cache.getEquippable(player);
      if (!equip) return;

      if (dur.damage >= dur.maxDurability) {
         equip.setEquipment(EquipmentSlot.Mainhand, undefined);
         player.dimension.playSound('random.break', player.location);
      } else {
         equip.setEquipment(EquipmentSlot.Mainhand, item);
      }
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/enchant.js

```javascript
import { ItemComponentTypes } from '@minecraft/server';
import { cache } from './cache.js';

export const getEnchantData = (item) => {
   const enc = cache.getComponent(item, ItemComponentTypes.Enchantable);
   if (!enc) return { fortune: 0, silk: false, unbreaking: 0 };

   return {
      fortune: enc.getEnchantment('fortune')?.level || 0,
      silk: Boolean(enc.getEnchantment('silk_touch')),
      unbreaking: enc.getEnchantment('unbreaking')?.level || 0,
   };
};

export const getEnchantLevel = (item, name) => cache.getComponent(item, ItemComponentTypes.Enchantable)?.getEnchantment(name)?.level || 0;
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js

```javascript
const pending = new Set();
const playerJobCount = new Map();
const playerLastJobEnd = new Map();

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

   static isPending(key) {
      return pending.has(key);
   }

   static addPending(key) {
      pending.add(key);
   }

   static removePending(key) {
      pending.delete(key);
   }

   static getPlayerJobCount(playerId) {
      return playerJobCount.get(playerId) || 0;
   }

   static incrementPlayerJobCount(playerId) {
      const current = playerJobCount.get(playerId) || 0;
      playerJobCount.set(playerId, current + 1);
   }

   static decrementPlayerJobCount(playerId) {
      const current = playerJobCount.get(playerId) || 0;
      if (current <= 1) {
         playerJobCount.delete(playerId);
      } else {
         playerJobCount.set(playerId, current - 1);
      }
   }

   static getPlayerLastJobEnd(playerId) {
      return playerLastJobEnd.get(playerId) || 0;
   }

   static setPlayerLastJobEnd(playerId, time) {
      playerLastJobEnd.set(playerId, time);
   }

   static cleanupPlayerState(playerId) {
      playerLastJobEnd.delete(playerId);
      playerJobCount.delete(playerId);
   }
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/player.js

```javascript
import { EquipmentSlot } from '@minecraft/server';
import { cache } from './cache.js';

export const pcheck = (player) => !!(player && player.isValid);

export const pisPlayer = (player) => !!(player && player.typeId === 'minecraft:player' && player.isValid);

export const getHeldItem = (player) => {
   if (!pcheck(player)) return undefined;
   const equip = cache.getEquippable(player);
   if (!equip) return undefined;
   return equip.getEquipment(EquipmentSlot.Mainhand);
};
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/utils.js

```javascript
export function addSound(player, soundId, soundOptions) {
   const loc = player.location;
   const dir = player.getViewDirection();
   const front = { x: loc.x + dir.x, y: loc.y + dir.y, z: loc.z + dir.z };
   player.dimension.playSound(soundId, front, soundOptions);
}
```

### behavior_packs/Javascript For Bedrock BP/scripts/shared/vanillaItems.js

```javascript
import { BlockTypes, system } from '@minecraft/server';

const DEFAULT_NAMESPACE = 'minecraft:';

let _blockIds = null;

/**
 * เติม namespace ให้ id ถ้ายังไม่มี (ค่าเริ่มต้น "minecraft:")
 * @param {unknown} id
 * @returns {string | undefined} id ที่ normalize แล้ว หรือ undefined ถ้าไม่ใช่ string
 */
function withNamespace(id) {
   if (typeof id !== 'string' || id.length === 0) return undefined;
   return id.includes(':') ? id : DEFAULT_NAMESPACE + id;
}

/**
 * สร้าง Set ของ id จากรายการทั้งหมด
 * @param {() => Array<{ id: string }>} getAll
 * @returns {Set<string>}
 */
function buildIdSet(getAll) {
   const all = getAll();
   const set = new Set();

   for (let i = 0; i < all.length; i++) {
      set.add(all[i].id);
   }

   return set;
}

// สร้างแคช block id แบบ lazy (ครั้งเดียว)
function blockIdSet() {
   if (_blockIds === null) _blockIds = buildIdSet(() => BlockTypes.getAll());

   return _blockIds;
}

class VanillaItems {
   // ห้ามสร้าง instance : ใช้เป็น static utility เท่านั้น
   constructor() {
      throw new TypeError('VanillaItems เป็น static class ห้าม new');
   }

   /**
    * เช็คว่า id เป็น block วานิลลาที่มีจริงไหม
    * @param {string} id
    * @returns {boolean}
    */
   static isValidBlock(id) {
      const key = withNamespace(id);
      return key ? blockIdSet().has(key) : false;
   }
}

system.run(() => {
   blockIdSet();
});

export { VanillaItems };
```

## test/units (10 files)

### test/units/block.test.js

```javascript
// Unit test for the block helpers of the main pack.
// Run with: node test/unit.js block

import test from 'node:test';
import assert from 'node:assert/strict';

import { getBlockSafe, getDimLocKey } from '../../behavior_packs/Javascript For Bedrock BP/scripts/shared/block.js';

test('getDimLocKey joins dimension and position with spaces and commas', () => {
   assert.equal(getDimLocKey('overworld', 1, 2, 3), 'overworld 1,2,3');
   assert.equal(getDimLocKey('minecraft:nether', -5, 64, 0), 'minecraft:nether -5,64,0');
});

test('getBlockSafe returns the block of the dimension', () => {
   const block = { typeId: 'minecraft:stone' };
   const dimension = { getBlock: () => block };
   assert.equal(getBlockSafe(dimension, { x: 0, y: 0, z: 0 }), block);
});

test('getBlockSafe returns undefined when the position is outside the world', () => {
   const dimension = {
      getBlock() {
         throw new Error('Location is out of bounds');
      },
   };
   assert.equal(getBlockSafe(dimension, { x: 0, y: -999, z: 0 }), undefined);
});
```

### test/units/cache.test.js

```javascript
// Unit test for the shared API cache of the main pack.
// Run with: node test/unit.js cache
//
// The cache keeps values for the length of one tick, so the test moves the
// clock with __test.advanceTicks() to show when a value is read again.

import test from 'node:test';
import assert from 'node:assert/strict';

import { cache } from '../../behavior_packs/Javascript For Bedrock BP/scripts/shared/cache.js';
import { EntityComponentTypes, world, __test } from './mock/minecraft-server.js';

test('getDimension keeps one object per dimension', () => {
   const first = cache.getDimension('overworld');
   const second = cache.getDimension('overworld');
   assert.equal(first, second);
   assert.notEqual(first, cache.getDimension('nether'));
});

test('getComponent asks the entity once, then keeps the result', () => {
   let calls = 0;
   const component = { kind: 'inventory' };
   const entity = {
      getComponent(typeId) {
         calls++;
         assert.equal(typeId, EntityComponentTypes.Inventory);
         return component;
      },
   };

   assert.equal(cache.getComponent(entity, EntityComponentTypes.Inventory), component);
   assert.equal(cache.getComponent(entity, EntityComponentTypes.Inventory), component);
   assert.equal(calls, 1);
});

test('getComponent returns undefined for a missing entity', () => {
   assert.equal(cache.getComponent(undefined, EntityComponentTypes.Inventory), undefined);
});

test('a dynamic property is read once per tick', () => {
   world.setDynamicProperty('unit-cache-read', 1);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 1);

   // Written behind the cache: the old value stays for this tick.
   world.setDynamicProperty('unit-cache-read', 2);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 1);

   __test.advanceTicks(1);
   assert.equal(cache.getDynamicProperty('unit-cache-read'), 2);
});

test('setDynamicProperty writes and caches in the same tick', () => {
   cache.setDynamicProperty('unit-cache-write', 'hello');
   assert.equal(world.getDynamicProperty('unit-cache-write'), 'hello');
   assert.equal(cache.getDynamicProperty('unit-cache-write'), 'hello');
});

test('getPlayers is stable inside one tick and refreshed after it', () => {
   __test.worldPlayers.push({ id: 'unit-cache-p1' });

   const first = cache.getPlayers();
   assert.equal(first.length, 1);

   __test.worldPlayers.push({ id: 'unit-cache-p2' });
   assert.equal(cache.getPlayers().length, 1);

   __test.advanceTicks(1);
   assert.equal(cache.getPlayers().length, 2);

   __test.worldPlayers.length = 0;
   __test.advanceTicks(1);
});

test('getDefaultSpawnLocation is cached for the tick', () => {
   const spawn = cache.getDefaultSpawnLocation();
   assert.equal(spawn.y, 64);
   assert.equal(cache.getDefaultSpawnLocation(), spawn);
});
```

### test/units/database.test.js

```javascript
// Unit test for the shared JSON store of the main pack.
// Run with: node test/unit.js database

import test from 'node:test';
import assert from 'node:assert/strict';

import { Database } from '../../behavior_packs/Javascript For Bedrock BP/scripts/shared/database.js';
import { __test } from './mock/minecraft-server.js';

test('loadGlobal returns the saved value', () => {
   __test.reset();
   Database.saveGlobal('unit-db-good', { last: 5, count: 2 });
   assert.deepEqual(Database.loadGlobal('unit-db-good', {}), { last: 5, count: 2 });
});

test('loadGlobal returns the fallback for broken JSON', () => {
   __test.reset();
   const fallback = { last: null, count: 0 };
   __test.dynamicProperties.set('unit-db-broken', '{"last": 5,');
   assert.deepEqual(Database.loadGlobal('unit-db-broken', fallback), fallback);
});
```

### test/units/datetime.test.js

```javascript
// Unit test for the shared date helpers of the main pack.
// Run with: node test/unit.js datetime

import test from 'node:test';
import assert from 'node:assert/strict';

import {
   formatThaiDate,
   formatThaiDateTime,
   parseThaiDateKey,
   thaiDateKey,
} from '../../behavior_packs/Javascript For Bedrock BP/scripts/shared/datetime.js';

// 2026-12-11 20:00 UTC is 2026-12-12 03:00 in Thailand (UTC+7).
const LATE_UTC = new Date('2026-12-11T20:00:00Z');

test('formatThaiDate uses the Thailand day', () => {
   assert.equal(formatThaiDate('yyyy-mm-dd', LATE_UTC), '2026-12-12');
   assert.equal(formatThaiDate('dd/mm/yyyy HH:nn', LATE_UTC), '12/12/2026 03:00');
});

test('thaiDateKey gives a dd/mm/yyyy key', () => {
   assert.equal(thaiDateKey(LATE_UTC), '12/12/2026');
});

test('parseThaiDateKey reads the key back as UTC midnight', () => {
   assert.equal(parseThaiDateKey('12/12/2026'), Date.UTC(2026, 11, 12));
});

test('formatThaiDateTime prints dd/mm/yyyy HH:nn', () => {
   assert.equal(formatThaiDateTime(Date.UTC(2026, 11, 12) / 1000), '12/12/2026 07:00');
});
```

### test/units/economy-helpers.test.js

```javascript
// Unit test for the shop helpers of Economy-Addon.
// Run with: node test/unit.js economy

import test from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG } from '../../behavior_packs/Economy-Addon/scripts/config.js';
import {
   countItemsInContainer,
   findItemInChest,
   findItemInContainer,
   formatItemName,
   getChestKey,
   removeItemsFromContainer,
} from '../../behavior_packs/Economy-Addon/scripts/utils/helpers.js';
import { ItemComponentTypes } from './mock/minecraft-server.js';

function makeContainer(items) {
   return {
      size: items.length,
      slots: items.slice(),
      getItem(index) {
         return this.slots[index];
      },
      setItem(index, item) {
         this.slots[index] = item;
      },
      addItem() {
         return undefined;
      },
   };
}

test('formatItemName drops the namespace and title-cases every word', () => {
   assert.equal(formatItemName('minecraft:golden_apple'), 'Golden Apple');
   assert.equal(formatItemName('minecraft:diamond'), 'Diamond');
   assert.equal(formatItemName('custom_thing'), 'Custom Thing');
});

test('getChestKey joins dimension and position, like the shop record', () => {
   const block = { dimension: { id: 'overworld' }, location: { x: 10, y: 64, z: -3 } };
   assert.equal(getChestKey(block), 'overworld|10|64|-3');
});

test('findItemInContainer returns the item that fills a slot', () => {
   const full = CONFIG.ITEMS_PER_SLOT;
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: full },
      { typeId: 'minecraft:bread', amount: full + 5 },
   ]);
   assert.equal(findItemInContainer(container), 'minecraft:bread');
});

test('findItemInContainer returns null below the slot amount', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: CONFIG.ITEMS_PER_SLOT - 1 },
      undefined,
   ]);
   assert.equal(findItemInContainer(container), null);
});

test('findItemInContainer adds up the same item in several slots', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: 40 },
      { typeId: 'minecraft:apple', amount: 24 },
   ]);
   assert.equal(findItemInContainer(container), 'minecraft:apple');
});

test('findItemInContainer skips diamonds, the payment item', () => {
   const container = makeContainer([
      { typeId: CONFIG.DIAMOND_ID, amount: CONFIG.ITEMS_PER_SLOT },
   ]);
   assert.equal(findItemInContainer(container), null);
});

function enchanted(typeId, amount, id, level) {
   return {
      typeId,
      amount,
      getComponent(componentType) {
         if (componentType !== ItemComponentTypes.Enchantable) return undefined;
         return { getEnchantments: () => [{ type: { id }, level }] };
      },
   };
}

function makeChestBlock(items) {
   const container = makeContainer(items);
   return {
      getComponent(typeId) {
         return typeId === 'inventory' ? { container } : undefined;
      },
   };
}

test('plain and enchanted items of one type are counted as two groups', () => {
   const half = CONFIG.ITEMS_PER_SLOT / 2;
   const container = makeContainer([
      { typeId: 'minecraft:iron_sword', amount: half },
      enchanted('minecraft:iron_sword', half, 'minecraft:sharpness', 3),
   ]);

   assert.equal(countItemsInContainer(container).size, 2);

   // Neither group fills a slot, so the chest must not count as ready to sell.
   const block = makeChestBlock([
      { typeId: 'minecraft:iron_sword', amount: half },
      enchanted('minecraft:iron_sword', half, 'minecraft:sharpness', 3),
   ]);
   assert.equal(findItemInChest(block), null);
});

test('removeItemsFromContainer takes items from the first slots first', () => {
   const container = makeContainer([
      { typeId: 'minecraft:apple', amount: 10 },
      { typeId: 'minecraft:apple', amount: 10 },
   ]);

   removeItemsFromContainer(container, 'minecraft:apple', 15);

   assert.equal(container.slots[0], undefined);
   assert.equal(container.slots[1].amount, 5);
});

test('removeItemsFromContainer leaves other items alone', () => {
   const container = makeContainer([
      { typeId: 'minecraft:bread', amount: 10 },
      { typeId: 'minecraft:apple', amount: 10 },
   ]);

   removeItemsFromContainer(container, 'minecraft:apple', 4);

   assert.equal(container.slots[0].amount, 10);
   assert.equal(container.slots[1].amount, 6);
});
```

### test/units/events-utils.test.js

```javascript
// Unit test for the event handler helpers of the main pack.
// Run with: node test/unit.js events-utils
//
// logError writes to console.error, so the test keeps it quiet and puts it back.

import test from 'node:test';
import assert from 'node:assert/strict';

import { runEventHandlers, runEventHandlersWithCancel } from '../../behavior_packs/Javascript For Bedrock BP/scripts/events/utils.js';

function quiet(run) {
   const original = console.error;
   const lines = [];
   console.error = (...args) => lines.push(args.join(' '));
   try {
      run();
   } finally {
      console.error = original;
   }
   return lines;
}

test('a throwing handler does not stop the other handlers', () => {
   const calls = [];
   const lines = quiet(() => {
      runEventHandlers('test', [
         () => calls.push('first'),
         () => {
            throw new Error('boom');
         },
         () => calls.push('last'),
      ]);
   });

   assert.deepEqual(calls, ['first', 'last']);
   assert.equal(lines.length, 1);
});

test('a cancelled event stops the handlers at once', () => {
   const calls = [];
   const event = { cancel: false };
   quiet(() => {
      runEventHandlersWithCancel('test', [
         (e) => {
            calls.push('first');
            e.cancel = true;
         },
         (e) => {
            calls.push('second');
            e.cancel = false;
         },
      ], event);
   });

   assert.deepEqual(calls, ['first']);
});
```

### test/units/hooks.mjs

```javascript
// Map the bare `@minecraft/*` specifiers to the stub files in test/units/mock/,
// so a script under behavior_packs/ can be imported by a unit test on plain Node.
//
// Loaded by test/unit.js through `node --import`. Nothing here touches the addon.

import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HERE = import.meta.dirname;

const MOCKS = new Map([
   ['@minecraft/server', path.join(HERE, 'mock', 'minecraft-server.js')],
   ['@minecraft/server-ui', path.join(HERE, 'mock', 'minecraft-server-ui.js')],
]);

registerHooks({
   resolve(specifier, context, nextResolve) {
      const mock = MOCKS.get(specifier);
      if (mock) return { url: pathToFileURL(mock).href, shortCircuit: true };
      return nextResolve(specifier, context);
   },
});
```

### test/units/jobQueue.test.js

```javascript
// Unit test for the job queue of the main pack.
// Run with: node test/unit.js jobQueue

import test from 'node:test';
import assert from 'node:assert/strict';

import { JobQueue } from '../../behavior_packs/Javascript For Bedrock BP/scripts/shared/jobQueue.js';

test('pushJob adds jobs in order', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'a');
   assert.equal(queue.getJob(1), 'b');
});

test('popJob fills the hole with the last job', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.pushJob('b');
   queue.pushJob('c');

   queue.popJob(0);

   assert.equal(queue.getJobQueueLength(), 2);
   assert.equal(queue.getJob(0), 'c');
   assert.equal(queue.getJob(1), 'b');
});

test('popJob on the last slot only shrinks the queue', () => {
   const queue = new JobQueue();
   queue.pushJob('a');
   queue.popJob(0);
   assert.equal(queue.getJobQueueLength(), 0);
});

test('lastProcessedIndex can be read and moved', () => {
   const queue = new JobQueue();
   assert.equal(queue.getLastProcessedIndex(), 0);
   queue.setLastProcessedIndex(4);
   queue.incrementLastProcessedIndex();
   assert.equal(queue.getLastProcessedIndex(), 5);
});

test('pending keys are shared by every JobQueue', () => {
   assert.equal(JobQueue.isPending('job:1'), false);
   JobQueue.addPending('job:1');
   assert.equal(JobQueue.isPending('job:1'), true);
   JobQueue.removePending('job:1');
   assert.equal(JobQueue.isPending('job:1'), false);
});

test('player job count goes up and clears at one', () => {
   const id = 'player-count-test';
   assert.equal(JobQueue.getPlayerJobCount(id), 0);

   JobQueue.incrementPlayerJobCount(id);
   JobQueue.incrementPlayerJobCount(id);
   assert.equal(JobQueue.getPlayerJobCount(id), 2);

   JobQueue.decrementPlayerJobCount(id);
   assert.equal(JobQueue.getPlayerJobCount(id), 1);

   JobQueue.decrementPlayerJobCount(id);
   assert.equal(JobQueue.getPlayerJobCount(id), 0);
});

test('cleanupPlayerState drops count and last end time', () => {
   const id = 'player-cleanup-test';
   JobQueue.incrementPlayerJobCount(id);
   JobQueue.setPlayerLastJobEnd(id, 1234);

   assert.equal(JobQueue.getPlayerLastJobEnd(id), 1234);

   JobQueue.cleanupPlayerState(id);

   assert.equal(JobQueue.getPlayerJobCount(id), 0);
   assert.equal(JobQueue.getPlayerLastJobEnd(id), 0);
});
```

### test/units/mock/minecraft-server.js

```javascript
// Fake `@minecraft/server` for unit tests. The loader (test/unit/hooks.mjs)
// maps the bare specifier to this file, so every script sees one shared stub.
//
// The scheduler is manual: tests call `__test.advanceTicks(n)` to run
// system.run* callbacks, and `__test.emit*` to fire world events.

const timers = new Map();
const startupSubscribers = [];

let currentTick = 0;
let nextTimerId = 1;
let dimensionError = null;

function schedule(callback, delayTicks, repeating) {
   if (typeof callback !== 'function') {
      throw new TypeError('system callback must be a function');
   }
   const delay = Math.max(1, delayTicks | 0);
   const id = nextTimerId++;
   timers.set(id, { callback, dueAt: currentTick + delay, interval: repeating ? delay : 0 });
   return id;
}

function runDueTimers() {
   const due = [];
   timers.forEach((timer, id) => {
      if (timer.dueAt <= currentTick) due.push(id);
   });

   for (let i = 0; i < due.length; i++) {
      const timer = timers.get(due[i]);
      if (!timer) continue;
      if (timer.interval > 0) {
         timer.dueAt += timer.interval;
      } else {
         timers.delete(due[i]);
      }
      timer.callback();
   }
}

const eventSignals = { afterEvents: new Map(), beforeEvents: new Map(), systemAfter: new Map() };

function eventBus(kind) {
   return new Proxy(
      {},
      {
         get(_target, prop) {
            if (typeof prop !== 'string') return undefined;
            const map = eventSignals[kind];
            if (!map.has(prop)) {
               const handlers = [];
               map.set(prop, {
                  handlers,
                  subscribe(callback) {
                     handlers.push(callback);
                     return callback;
                  },
                  unsubscribe(callback) {
                     const index = handlers.indexOf(callback);
                     if (index >= 0) handlers.splice(index, 1);
                  },
               });
            }
            return map.get(prop);
         },
      },
   );
}

export const system = {
   get currentTick() {
      return currentTick;
   },
   run(callback) {
      return schedule(callback, 1, false);
   },
   runTimeout(callback, delayTicks = 1) {
      return schedule(callback, delayTicks, false);
   },
   runInterval(callback, delayTicks = 1) {
      return schedule(callback, delayTicks, true);
   },
   clearRun(id) {
      timers.delete(id);
   },
   runJob(generator) {
      // Run the generator to completion at once; tests do not need the slicing.
      let steps = 0;
      let next = generator.next();
      while (!next.done && steps < 10000) {
         steps++;
         next = generator.next();
      }
      return steps;
   },
   beforeEvents: {
      startup: {
         subscribe(callback) {
            startupSubscribers.push(callback);
            return callback;
         },
      },
   },
   afterEvents: eventBus('systemAfter'),
};

function makeBlock(location, typeId = 'minecraft:stone') {
   return {
      location,
      typeId,
      dimension: makeDimension('overworld'),
      permutation: { type: { id: typeId } },
      isAir: typeId === 'minecraft:air',
      isLiquid: false,
      setPermutation(permutation) {
         this.permutation = permutation;
         this.typeId = permutation?.type?.id ?? this.typeId;
      },
      setType(typeId) {
         this.typeId = typeId;
      },
      getComponent() {
         return undefined;
      },
   };
}

const dimensionOverrides = new Map();
// One object per dimension name, like the real API: `commands` and `sounds`
// then keep what several calls recorded instead of resetting every time.
const dimensionCache = new Map();

// Override one dimension for a test, e.g. a fake with `fallBlocks` or a
// throwing `runCommand`. `undefined` or `null` removes the override.
export function setDimensionOverride(name, override) {
   if (!override) dimensionOverrides.delete(name);
   else dimensionOverrides.set(name, override);
}

export function makeDimension(name) {
   const override = dimensionOverrides.get(name) ?? {};
   return {
      id: name,
      commands: [],
      sounds: [],
      runCommand(command) {
         this.commands.push(command);
         return { successCount: 1, command };
      },
      spawnParticle() {},
      spawnEntity() {
         return undefined;
      },
      spawnItem() {
         return undefined;
      },
      fillBlocks(volume, permutation) {
         this.filled = this.filled ?? [];
         this.filled.push({ volume, permutation });
      },
      getTopmostBlock() {
         return { y: 64, typeId: 'minecraft:grass_block', isValid: true };
      },
      playSound(sound, location) {
         this.sounds.push({ sound, location });
      },
      getBlock(location) {
         return makeBlock(location);
      },
      getBlockFromRay() {
         return undefined;
      },
      getEntities() {
         return [];
      },
      getPlayers() {
         return [];
      },
      ...override,
   };
}

const scoreObjectives = new Map();
const displaySlots = new Map();
const dynamicProperties = new Map();
const worldPlayers = [];

class MockObjective {
   constructor(id, displayName) {
      this.id = id;
      this.displayName = displayName;
      this.scores = new Map();
   }
   setScore(participant, score) {
      this.scores.set(participant, score);
   }
   addScore(participant, score) {
      const next = (this.scores.get(participant) ?? 0) + score;
      this.scores.set(participant, next);
      return next;
   }
   getScore(participant) {
      return this.scores.get(participant);
   }
   removeParticipant(participant) {
      this.scores.delete(participant);
   }
   getParticipants() {
      return Array.from(this.scores.keys());
   }
   getScores() {
      return Array.from(this.scores.entries()).map(([participant, score]) => ({ participant, score }));
   }
}

export const scoreboard = {
   addObjective(id, displayName = id) {
      const objective = new MockObjective(id, displayName);
      scoreObjectives.set(id, objective);
      return objective;
   },
   getObjective(id) {
      return scoreObjectives.get(id);
   },
   getObjectives() {
      return Array.from(scoreObjectives.values());
   },
   removeObjective(id) {
      return scoreObjectives.delete(id);
   },
   setObjectiveAtDisplaySlot(slot, options) {
      const previous = displaySlots.get(slot);
      displaySlots.set(slot, options?.objective);
      return previous;
   },
   getObjectiveAtDisplaySlot(slot) {
      const objective = displaySlots.get(slot);
      return objective ? { objective } : undefined;
   },
   clearObjectiveAtDisplaySlot(slot) {
      return displaySlots.delete(slot);
   },
};

// Every `world.gameRules.<name>` must be a real GameRules property, so a typo
// (the old `locatorBar` for example) fails in a test instead of silently doing
// nothing in the game. The list comes from @minecraft/server
// 2.13.0-beta (38 properties) and matches test/apicheck.js.
const GAME_RULE_KEYS = new Set([
   'commandBlockOutput',
   'commandBlocksEnabled',
   'doDayLightCycle',
   'doEntityDrops',
   'doFireTick',
   'doImmediateRespawn',
   'doInsomnia',
   'doLimitedCrafting',
   'doMobLoot',
   'doMobSpawning',
   'doTileDrops',
   'doWeatherCycle',
   'drowningDamage',
   'fallDamage',
   'fireDamage',
   'freezeDamage',
   'functionCommandLimit',
   'keepInventory',
   'maxCommandChainLength',
   'mobGriefing',
   'naturalRegeneration',
   'playersSleepingPercentage',
   'playerWaypoints',
   'projectilesCanBreakBlocks',
   'pvp',
   'randomTickSpeed',
   'recipesUnlock',
   'respawnBlocksExplode',
   'sendCommandFeedback',
   'showBorderEffect',
   'showCoordinates',
   'showDaysPlayed',
   'showDeathMessages',
   'showRecipeMessages',
   'showTags',
   'spawnRadius',
   'tntExplodes',
   'tntExplosionDropDecay',
]);

// The values the mock starts with; reset() puts these back.
const gameRuleDefaults = Object.freeze({
   pvp: false,
   showCoordinates: false,
   sendCommandFeedback: true,
   playerWaypoints: 'everyone',
   doDayLightCycle: true,
});
const gameRuleValues = { ...gameRuleDefaults };

function assertGameRuleName(prop) {
   if (GAME_RULE_KEYS.has(prop)) return;
   throw new Error(
      'Unknown GameRules property "' +
         prop +
         '". GameRules has no such property: use dimension.runCommand("gamerule ...") for a rule without one.',
   );
}

// Reads and writes of an unknown rule throw, the way a typo should fail.
const gameRules = new Proxy(gameRuleValues, {
   get(target, prop) {
      if (typeof prop !== 'string' || prop in Object.prototype) return target[prop];
      assertGameRuleName(prop);
      return target[prop];
   },
   set(target, prop, value) {
      if (typeof prop === 'string') assertGameRuleName(prop);
      target[prop] = value;
      return true;
   },
});

export const world = {
   gameRules,
   scoreboard,
   afterEvents: eventBus('afterEvents'),
   beforeEvents: eventBus('beforeEvents'),
   sendMessage() {},
   getPlayers() {
      return worldPlayers.slice();
   },
   getAllPlayers() {
      // The real API keeps this as an alias of getPlayers().
      return worldPlayers.slice();
   },
   getDimension(id) {
      if (dimensionError) throw dimensionError;
      if (typeof id !== 'string' || id.length === 0) {
         throw new Error('Dimension id must be a string');
      }
      const known = { overworld: true, nether: true, the_end: true };
      if (!known[id]) throw new Error(`Dimension ${id} not found`);
      let dimension = dimensionCache.get(id);
      if (!dimension) {
         dimension = makeDimension(id);
         dimensionCache.set(id, dimension);
      }
      return dimension;
   },
   setDifficulty() {},
   getDynamicProperty(key) {
      return dynamicProperties.get(key);
   },
   setDynamicProperty(key, value) {
      if (value === undefined) dynamicProperties.delete(key);
      else dynamicProperties.set(key, value);
   },
   getEntity() {
      return undefined;
   },
   getTimeOfDay() {
      return 0;
   },
   getDefaultSpawnLocation() {
      return { x: 0, y: 64, z: 0 };
   },
};

// Snapshot for __test.reset(): a test may replace these, so reset puts them back.
const defaultGameRules = gameRuleDefaults;
const originalGetDimension = world.getDimension;

export const GameMode = Object.freeze({
   Survival: 'survival',
   Adventure: 'adventure',
   Creative: 'creative',
   Spectator: 'spectator',
});

export const Difficulty = Object.freeze({
   Peaceful: 'peaceful',
   Easy: 'easy',
   Normal: 'normal',
   Hard: 'hard',
});

export const InputPermissionCategory = Object.freeze({
   Movement: 'movement',
   Camera: 'camera',
});

export const CommandPermissionLevel = Object.freeze({
   Any: 0,
   GameDirectives: 1,
   Admin: 2,
   Host: 3,
   Owner: 4,
});

export const CustomCommandStatus = Object.freeze({
   Success: 0,
   Failure: 1,
});

export const DisplaySlotId = Object.freeze({
   BelowName: 'belowName',
   Sidebar: 'sidebar',
   List: 'list',
});

export const ObjectiveSortOrder = Object.freeze({
   Ascending: 0,
   Descending: 1,
});

export const EntityDamageCause = Object.freeze({
   entityAttack: 'entityAttack',
   projectile: 'projectile',
   fall: 'fall',
   lava: 'lava',
   fire: 'fire',
   fireTick: 'fireTick',
   drowning: 'drowning',
   void: 'void',
   explosion: 'explosion',
   magic: 'magic',
   selfDestruct: 'selfDestruct',
});

export const EquipmentSlot = Object.freeze({
   Mainhand: 'Mainhand',
   Offhand: 'Offhand',
   Head: 'Head',
   Chest: 'Chest',
   Legs: 'Legs',
   Feet: 'Feet',
});

export const ItemComponentTypes = Object.freeze({
   Enchantable: 'minecraft:enchantable',
   Durability: 'minecraft:durability',
});

export const BlockComponentTypes = Object.freeze({
   Inventory: 'minecraft:inventory',
});

export const EntityComponentTypes = Object.freeze({
   Inventory: 'minecraft:inventory',
   Equippable: 'minecraft:equippable',
   Health: 'minecraft:health',
});

// Constructible like the real class: `new EnchantmentType('minecraft:efficiency')`.
export class EnchantmentType {
   constructor(id) {
      this.id = id;
   }
}

export const PlayerWaypointsMode = Object.freeze({
   Off: 'off',
   Everyone: 'everyone',
});

export const BlockPermutation = {
   resolve(id) {
      return Object.freeze({ type: { id } });
   },
};

export const BlockVolume = class BlockVolume {
   constructor(from, to) {
      this.from = from;
      this.to = to;
   }
};

export const MolangVariableMap = class MolangVariableMap {
   setColorRGBA() {}
   setFloat() {}
   setVector3() {}
};

export const ItemStack = class ItemStack {
   constructor(typeId, amount = 1) {
      this.typeId = typeId;
      this.amount = amount;
      this.lore = [];
   }
   getComponent() {
      return undefined;
   }
   clone() {
      const copy = new ItemStack(this.typeId, this.amount);
      copy.lore = this.lore.slice();
      copy.components = this.components;
      return copy;
   }
   getLore() {
      return this.lore.slice();
   }
   setLore(lines) {
      this.lore = Array.from(lines ?? []);
      return this;
   }
};

// Test-only controls. Import this object from './mock/minecraft-server.js'
// (same module instance the scripts get).
export const __test = {
   advanceTicks(count = 1) {
      for (let i = 0; i < count; i++) {
         currentTick++;
         runDueTimers();
      }
   },
   get pendingTimers() {
      return timers.size;
   },
   listeners(kind, name) {
      return eventSignals[kind]?.get(name)?.handlers.length ?? 0;
   },
   emit(kind, name, payload) {
      const signal = eventSignals[kind]?.get(name);
      if (!signal) return 0;
      const handlers = signal.handlers.slice();
      for (let i = 0; i < handlers.length; i++) handlers[i](payload);
      return handlers.length;
   },
   emitWorld(name, payload) {
      return this.emit('afterEvents', name, payload) + this.emit('beforeEvents', name, payload);
   },
   reset() {
      timers.clear();
      startupSubscribers.length = 0;
      currentTick = 0;
      nextTimerId = 1;
      dimensionError = null;
      dimensionCache.clear();
      dimensionOverrides.clear();
      world.getDimension = originalGetDimension;
      Object.assign(gameRuleValues, defaultGameRules);
      for (const key of GAME_RULE_KEYS) {
         if (!(key in defaultGameRules)) delete gameRuleValues[key];
      }
      for (const kind of Object.keys(eventSignals)) eventSignals[kind].clear();
      scoreObjectives.clear();
      displaySlots.clear();
      dynamicProperties.clear();
      worldPlayers.length = 0;
   },
   dynamicProperties,
   worldPlayers,
   failDimensionLookup(error = new Error('Dimension lookup failed')) {
      dimensionError = error;
   },
   emitStartup(init) {
      for (let i = 0; i < startupSubscribers.length; i++) startupSubscribers[i](init);
   },
};
```

### test/units/mock/minecraft-server-ui.js

```javascript
// Fake `@minecraft/server-ui`. Forms never render. Each `show()` resolves with
// the next queued response, so a test can drive the `.then(...)` branch.

const shown = [];
let queue = [];

function nextResponse() {
   if (queue.length > 0) return queue.shift();
   return { canceled: true, cancelationReason: 'UserBusy' };
}

class BaseForm {
   constructor(kind) {
      this.kind = kind;
      this.titleText = '';
      this.bodyText = '';
      this.buttons = [];
      this.fields = [];
   }
   title(text) {
      this.titleText = text;
      return this;
   }
   body(text) {
      this.bodyText = text;
      return this;
   }
   button(text, icon) {
      this.buttons.push({ text, icon });
      return this;
   }
   label(text) {
      this.fields.push({ type: 'label', text });
      return this;
   }
   divider() {
      this.fields.push({ type: 'divider' });
      return this;
   }
   header(text) {
      this.fields.push({ type: 'header', text });
      return this;
   }
   submitButton(text) {
      this.submitText = text;
      return this;
   }
   slider(label, min, max, step, value) {
      this.fields.push({ type: 'slider', label, min, max, step, value });
      return this;
   }
   dropdown(label, options, index) {
      this.fields.push({ type: 'dropdown', label, options, index });
      return this;
   }
   textField(label, placeholder, value) {
      this.fields.push({ type: 'textField', label, placeholder, value });
      return this;
   }
   toggle(label, value) {
      this.fields.push({ type: 'toggle', label, value });
      return this;
   }
   show() {
      shown.push(this);
      return Promise.resolve(nextResponse());
   }
}

export class ActionFormData extends BaseForm {
   constructor() {
      super('action');
   }
}

export class MessageFormData extends BaseForm {
   constructor() {
      super('message');
   }
   button1(text) {
      return this.button(text);
   }
   button2(text) {
      return this.button(text);
   }
}

export class ModalFormData extends BaseForm {
   constructor() {
      super('modal');
   }
}

export const FormCancelationReason = Object.freeze({
   UserBusy: 'UserBusy',
   UserClosed: 'UserClosed',
});

export const __test = {
   shown,
   queueResponse(response) {
      queue.push(response);
   },
   reset() {
      shown.length = 0;
      queue = [];
   },
};
```

## test tools (6 files)

### test/unit.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Run the unit tests of this world with Node.js, without the game.
 *
 *   node test/unit.js              run every test/units/**\/*.test.js
 *   node test/unit.js chat         run the files whose path contains "chat"
 *   node test/unit.js --list       show the test files, run nothing
 *   node test/unit.js --help       this text
 *
 * The runner adds `--import test/units/hooks.mjs`, which maps
 * `@minecraft/server` and `@minecraft/server-ui` to the stubs in
 * `test/units/mock/`. A test file can therefore import a script from
 * `behavior_packs/` directly and drive it with `__test` helpers.
 *
 * Exit code: 0 = all tests pass, 1 = a test failed or no file matches,
 * 2 = setup problem (no test folder, no test file at all).
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

// A closed pipe (for example `| head`) must end the run, not crash it.
process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const UNIT_DIR = path.join(__dirname, 'units');
const HOOKS = path.join(UNIT_DIR, 'hooks.mjs');
const TEST_RE = /\.test\.(?:js|mjs)$/;

const HELP = [
   'Usage: node test/unit.js [name] [options]',
   '',
   '  name        run only the test files whose path contains this text',
   '  --list      list the test files and exit',
   '  --help      this text',
   '',
   'Test files: test/units/**/*.test.js (or .mjs).',
   'Mock modules: test/units/mock/, wired by test/units/hooks.mjs.',
].join('\n');

/**
 * List every test file under `dir`, sorted, with forward slashes.
 * @param {string} dir
 * @returns {string[]}
 */
function listTests(dir) {
   /** @type {string[]} */
   const found = [];
   /** @type {string[]} */
   const queue = [dir];

   while (queue.length) {
      const current = queue.pop();
      let entries = [];
      try {
         entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
         continue;
      }
      for (const entry of entries) {
         if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'mock') continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (TEST_RE.test(entry.name)) found.push(full);
      }
   }

   return found.sort();
}

/**
 * Entry point.
 * @returns {number} process exit code
 */
function main() {
   const argv = process.argv.slice(2);
   if (argv.includes('--help')) {
      console.log(HELP);
      return 0;
   }

   const unknown = argv.find((arg) => arg.startsWith('--') && arg !== '--list');
   if (unknown) {
      console.error('Unknown option: ' + unknown);
      console.error('Run `node test/unit.js --help` to see the options.');
      return 2;
   }

   if (!fs.existsSync(UNIT_DIR)) {
      console.error('Not found: test/units');
      return 2;
   }

   const all = listTests(UNIT_DIR);
   if (!all.length) {
      console.error('No test file in test/units/ (a name like *.test.js is needed).');
      return 2;
   }

   const filter = argv.find((arg) => !arg.startsWith('--'));
   const picked = filter ? all.filter((file) => file.includes(filter)) : all;

   if (argv.includes('--list')) {
      for (const file of picked) console.log(path.relative(ROOT, file).split(path.sep).join('/'));
      return 0;
   }

   if (!picked.length) {
      console.error('No test file matches "' + filter + '".');
      console.error('Available: ' + all.map((file) => path.basename(file)).join(', '));
      return 1;
   }

   const result = spawnSync(process.execPath, ['--import', pathToFileURL(HOOKS).href, '--test', ...picked], {
      cwd: ROOT,
      stdio: 'inherit',
   });

   if (result.error) {
      console.error('Cannot start Node: ' + result.error.message);
      return 2;
   }
   return result.status === null ? 1 : result.status;
}

process.exit(main());
```

### test/flowchart.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Print a Mermaid `flowchart TD` of the addon script imports.
 *
 *   node test/flowchart.js                     all scripts, grouped by folder
 *   node test/flowchart.js --external          also show @minecraft modules
 *   node test/flowchart.js --no-groups         one flat graph
 *   node test/flowchart.js --json              print the graph data as JSON
 *   node test/flowchart.js --md                print a Markdown mermaid block
 *   node test/flowchart.js --no-save           do not write flowchart-data/
 *   node test/flowchart.js --out=chart.mmd     also write the printed text to a file
 *   node test/flowchart.js --path=DIR          draw another scripts folder
 *
 * The tool does not change the addon and it works offline. It reads
 * `behavior_packs/Javascript For Bedrock BP/scripts`, finds every `import ... from './x.js'`,
 * `import './x.js'`, dynamic `import('./x.js')` and `export ... from './x.js'`,
 * resolves the path, and prints one Mermaid diagram. Paste the output into any
 * Mermaid view.
 *
 * Every run also saves the graph as `test/flowchart-data/graph.json` and a
 * Markdown page as `test/flowchart-data/flowchart.md` (the folder is in
 * `.gitignore`). The Markdown page has a ```mermaid fenced block, so the VS
 * Code Markdown preview (with its built-in Mermaid support, version 11.12.0)
 * draws the diagram directly. Open the file and press Ctrl+Shift+V to see it.
 *
 * All paths, including `--out`, resolve against the project root.
 * An unknown option or a bad combination exits with code 2.
 *
 * @typedef {Object} Options
 * @property {boolean} groups    Draw one subgraph per top-level folder.
 * @property {boolean} external  Include `@minecraft/*` imports as nodes.
 * @property {boolean} save      Write the files in test/flowchart-data/.
 * @property {boolean} json      Print the graph data instead of Mermaid text.
 * @property {boolean} md        Print a Markdown `mermaid` fenced block.
 * @property {string|null} out   File to write the printed text to; null prints only.
 * @property {string} root       Scripts folder, relative to the project root.
 * @property {boolean} packs     Draw one diagram per behavior pack.
 */

const fs = require('node:fs');
const path = require('node:path');

// A closed pipe (for example `| head`) must end the run, not crash it.
process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SCRIPTS = path.join(ROOT, 'behavior_packs', 'Javascript For Bedrock BP', 'scripts');
const DATA_DIR = path.join(__dirname, 'flowchart-data');
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const ROOT_GROUP = '(root)';
const FLAT_GROUP = '(all)';
const GROUP_ORDER = ['events', 'router', 'module', 'plugin', 'shared'];

const HELP = [
   'Usage: node test/flowchart.js [options]',
   '',
   '  --external      include @minecraft/* imports as nodes',
   '  --no-groups     draw one flat graph instead of a subgraph per folder',
   '  --json          print the graph data as JSON instead of Mermaid text',
   '  --md            print a Markdown mermaid fenced block',
   '  --no-save       do not write test/flowchart-data/',
   '  --out=FILE      also write the diagram to FILE (or `--out FILE`)',
   '  --path=DIR      scripts folder to read',
   '                  (default: behavior_packs/Javascript For Bedrock BP/scripts)',
   '  --packs         one diagram per behavior_packs/<pack>/scripts,',
   '                  saved to test/flowchart-data/<pack>/',
   '  --help          this text',
   '',
   'Paths resolve against the project root.',
].join('\n');

/* ---------- arguments ---------- */

const VALUE_OPTIONS = new Set(['--out', '--path']);
const FLAG_OPTIONS = new Set(['--help', '--external', '--no-groups', '--json', '--md', '--no-save', '--packs']);

/**
 * Read the command line.
 * @param {string[]} argv
 * @returns {{help: boolean, error: string|null, options: Options}}
 */
function parseArgs(argv) {
   /** @type {Options} */
   const options = {
      groups: true,
      external: false,
      save: true,
      json: false,
      md: false,
      out: null,
      root: 'behavior_packs/Javascript For Bedrock BP/scripts',
      packs: false,
   };
   let scripts = DEFAULT_SCRIPTS;
   let help = false;

   for (let index = 0; index < argv.length; index++) {
      const arg = argv[index];
      if (!arg.startsWith('--')) return { help, error: 'Unknown argument: ' + arg, options };

      const equals = arg.indexOf('=');
      const name = equals === -1 ? arg : arg.slice(0, equals);
      const value = equals === -1 ? null : arg.slice(equals + 1);

      if (FLAG_OPTIONS.has(name)) {
         if (value !== null) return { help, error: 'Option ' + name + ' does not take a value.', options };
         if (name === '--help') help = true;
         else if (name === '--external') options.external = true;
         else if (name === '--no-groups') options.groups = false;
         else if (name === '--json') options.json = true;
         else if (name === '--md') options.md = true;
         else if (name === '--no-save') options.save = false;
         else if (name === '--packs') options.packs = true;
         continue;
      }

      if (VALUE_OPTIONS.has(name)) {
         let picked = value;
         if (picked === null) {
            picked = argv[index + 1];
            if (picked === undefined || picked.startsWith('--')) {
               return { help, error: 'Option ' + name + ' needs a value.', options };
            }
            index++;
         }
         if (picked === '') return { help, error: 'Option ' + name + ' needs a value.', options };

         if (name === '--path') {
            scripts = path.resolve(ROOT, picked);
            options.root = picked.split(path.sep).join('/');
         } else {
            options.out = picked;
         }
         continue;
      }

      return { help, error: 'Unknown option: ' + name, options };
   }

   if (options.json && options.md) return { help, error: 'Use --json or --md, not both.', options };

   return { help, error: null, options, scripts };
}

/* ---------- files ---------- */

/**
 * List every `.js` file under `dir`, sorted, with forward slashes.
 * @param {string} dir
 * @returns {string[]}
 */
function listScripts(dir) {
   const found = [];

   /** @param {string} current */
   function walk(current) {
      for (const dirent of fs.readdirSync(current, { withFileTypes: true })) {
         const full = path.join(current, dirent.name);
         if (dirent.isDirectory()) walk(full);
         else if (dirent.isFile() && dirent.name.endsWith('.js')) found.push(full);
      }
   }

   walk(dir);
   return found.sort();
}

/* ---------- lexer ---------- */

const STRING_TOKEN = '__str_';

/**
 * Replace comments with spaces and every string body with a token, so the
 * import patterns below only see executable code. A token looks like
 * `__str_3__` and maps back to the string value through `strings`.
 *
 * Regex literals are not recognised (they are rare in this repo); a `/` that
 * opens a regex is copied as normal code.
 * A template literal is masked as one string, so code inside `${...}` is not
 * scanned for imports.
 *
 * @param {string} source
 * @returns {{masked: string, strings: string[]}}
 */
function maskSource(source) {
   const strings = [];
   let masked = '';
   let index = 0;
   const length = source.length;

   /** @param {string} value @returns {string} */
   function token(value) {
      strings.push(value);
      return STRING_TOKEN + (strings.length - 1) + '__';
   }

   /** Read a quoted string or template body starting after the quote. @param {string} quote */
   function readString(quote) {
      let value = '';
      index++;
      while (index < length && source[index] !== quote) {
         if (source[index] === '\\') {
            value += source[index];
            index++;
            if (index < length) value += source[index];
            index++;
         } else if (quote !== '`' && source[index] === '\n') {
            break; // unterminated single-line string: stop at the line end
         } else {
            value += source[index];
            index++;
         }
      }
      if (index < length && source[index] === quote) index++;
      return value;
   }

   while (index < length) {
      const char = source[index];
      const next = source[index + 1];

      if (char === '/' && next === '/') {
         while (index < length && source[index] !== '\n') {
            masked += ' ';
            index++;
         }
         continue;
      }

      if (char === '/' && next === '*') {
         masked += '  ';
         index += 2;
         while (index < length && !(source[index] === '*' && source[index + 1] === '/')) {
            masked += source[index] === '\n' ? '\n' : ' ';
            index++;
         }
         if (index < length) {
            masked += '  ';
            index += 2;
         }
         continue;
      }

      if (char === '"' || char === "'") {
         const quote = char;
         masked += quote + token(readString(quote)) + quote;
         continue;
      }

      if (char === '`') {
         masked += '`' + token(readString('`')) + '`';
         continue;
      }

      masked += char;
      index++;
   }

   return { masked, strings };
}

/**
 * Read the module specifiers an ES module imports.
 * @param {string} source
 * @returns {string[]} unique specifiers, in file order
 */
function parseImports(source) {
   const { masked, strings } = maskSource(source);

   const specifiers = new Set();
   const patterns = [
      /\bimport\s+(?:[^;'"`]*?\bfrom\s*)?(['"`])([^'"`]+)\1/g,
      /\bexport\s+[^;'"`]*?\bfrom\s*(['"`])([^'"`]+)\1/g,
      /\bimport\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g,
   ];

   for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(masked)) !== null) {
         const id = Number(match[2].slice(STRING_TOKEN.length, -2));
         const value = strings[id];
         if (typeof value === 'string' && value !== '') specifiers.add(value);
      }
   }
   return [...specifiers];
}

/**
 * Turn a relative specifier into a file path, trying `.js` and `index.js`.
 * @param {string} fromFile
 * @param {string} specifier
 * @returns {string|null} absolute path, or null when the target is missing
 */
function resolveSpecifier(fromFile, specifier) {
   const base = path.resolve(path.dirname(fromFile), specifier);
   const candidates = [base, base + '.js', path.join(base, 'index.js')];
   for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
   }
   return null;
}

/* ---------- diagram ---------- */

/**
 * @typedef {Object} Graph
 * @property {string[]} nodes     Node ids, in draw order.
 * @property {Map<string,string>} labels  Node id -> display label.
 * @property {Map<string,string>} groups  Node id -> folder name.
 * @property {Map<string,string>} externals Node id -> module name.
 * @property {Array<[string,string,string]>} edges  [from id, to id, line label]
 */

/**
 * Build the import graph. `@minecraft/*` nodes are always collected so the
 * saved data is complete; the render step decides whether to draw them.
 * @param {string[]} files
 * @returns {Graph}
 */
function buildGraph(files, root) {
   /** @type {Graph} */
   const graph = { nodes: [], labels: new Map(), groups: new Map(), externals: new Map(), edges: [] };

   const idByFile = new Map();
   const edgeKeys = new Set();
   let nextId = 0;

   /** @param {string} file @returns {string} */
   function nodeId(file) {
      let id = idByFile.get(file);
      if (!id) {
         id = 'n' + nextId++;
         idByFile.set(file, id);
         graph.nodes.push(id);
         const relative = path.relative(root, file).split(path.sep).join('/');
         graph.labels.set(id, relative);
         const slash = relative.indexOf('/');
         graph.groups.set(id, slash === -1 ? ROOT_GROUP : relative.slice(0, slash));
      }
      return id;
   }

   /** @param {string} from @param {string} to */
   function addEdge(from, to) {
      const key = from + '\u0000' + to;
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      graph.edges.push([from, to, '']);
   }

   const fileSet = new Set(files);

   for (const file of files) {
      const from = nodeId(file);
      let source;
      try {
         source = fs.readFileSync(file, 'utf8');
      } catch {
         continue;
      }

      for (const specifier of parseImports(source)) {
         if (specifier.startsWith('@minecraft/')) {
            let id = graph.externals.get(specifier);
            if (!id) {
               id = 'x' + graph.externals.size;
               graph.externals.set(specifier, id);
            }
            addEdge(from, id);
            continue;
         }

         if (!specifier.startsWith('.')) continue; // bare package or node: built-in
         const target = resolveSpecifier(file, specifier);
         if (!target || !fileSet.has(target)) continue;
         addEdge(from, nodeId(target));
      }
   }

   return graph;
}

/**
 * Quote a Mermaid label.
 * @param {string} text
 * @returns {string}
 */
function label(text) {
   return '["' + text.replace(/"/g, '#quot;') + '"]';
}

/**
 * Render the graph as Mermaid text.
 * @param {Graph} graph
 * @param {Options} options
 * @returns {string}
 */
function render(graph, options) {
   const lines = ['flowchart TD'];
   const drawn = new Set();
   const externalIds = new Set(graph.externals.values());
   const showExternals = options.external;

   /**
    * @param {string} id
    * @param {string} text
    * @param {string} [indent]
    */
   function drawNode(id, text, indent = '   ') {
      if (drawn.has(id)) return;
      drawn.add(id);
      lines.push(indent + id + (externalIds.has(id) ? '[("' + text + '")]' : label(text)));
   }

   if (!options.groups) {
      for (const id of graph.nodes) drawNode(id, graph.labels.get(id) ?? id);
      if (showExternals) for (const [specifier, id] of graph.externals) drawNode(id, specifier);
   } else {
      const rank = (name) =>
         name === ROOT_GROUP
            ? -1
            : GROUP_ORDER.indexOf(name) === -1
              ? GROUP_ORDER.length
              : GROUP_ORDER.indexOf(name);

      const order = [...new Set(graph.nodes.map((id) => graph.groups.get(id)))];
      order.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

      // Nodes in a group show only the file name; the group name gives the folder.
      for (const group of order) {
         const members = graph.nodes.filter((id) => graph.groups.get(id) === group);
         lines.push('   subgraph ' + 'g_' + group.replace(/[^A-Za-z0-9_]/g, '_') + '["' + group + '"]');
         for (const id of members) {
            const relative = graph.labels.get(id) ?? id;
            const name = group === ROOT_GROUP ? relative : relative.slice(group.length + 1);
            drawNode(id, name, '      ');
         }
         lines.push('   end');
      }

      if (showExternals && graph.externals.size > 0) {
         lines.push('   subgraph g_minecraft["@minecraft"]');
         for (const [specifier, id] of graph.externals) drawNode(id, specifier, '      ');
         lines.push('   end');
      }
   }

   for (const [from, to] of graph.edges) {
      if (!showExternals && externalIds.has(to)) continue;
      lines.push('   ' + from + ' --> ' + to);
   }

   return lines.join('\n') + '\n';
}

/* ---------- data ---------- */

/**
 * Wrap a diagram in a Markdown page. A ```mermaid fenced block is what the
 * VS Code Markdown preview reads (built-in Mermaid support, version 11.12.0).
 * @param {string} diagram Mermaid text from render().
 * @param {Object} data    Data from toData(), used for the summary line.
 * @returns {string}
 */
function renderMarkdown(diagram, data) {
   return [
      '# Script imports',
      '',
      'Mermaid diagram of `' + data.root + '`.',
      'Open this file in the VS Code Markdown preview (Ctrl+Shift+V) to see it.',
      '',
      data.files + ' files, ' + data.edges.length + ' import edges, ' + data.groups.length + ' groups.',
      '',
      '```mermaid',
      diagram.trimEnd(),
      '```',
      '',
      'The same graph is in `graph.json`. Regenerate both with `node test/flowchart.js`.',
      '',
   ].join('\n');
}

/**
 * Turn the graph into plain data. `--no-groups` puts every file in one group
 * and `--external` controls the external list and its edges, so JSON output
 * follows the same options as the diagram.
 * @param {Graph} graph
 * @param {number} fileCount
 * @param {Options} options
 * @returns {Object}
 */
function toData(graph, fileCount, options) {
   const groups = new Map();
   if (options.groups) {
      for (const id of graph.nodes) {
         const group = graph.groups.get(id);
         if (!groups.has(group)) groups.set(group, []);
         groups.get(group).push(graph.labels.get(id));
      }
   } else {
      groups.set(FLAT_GROUP, graph.nodes.map((id) => graph.labels.get(id)));
   }

   const externalNameById = new Map([...graph.externals].map(([name, id]) => [id, name]));
   const externalIds = new Set(graph.externals.values());
   const nameOf = (id) => graph.labels.get(id) ?? externalNameById.get(id);

   return {
      root: options.root,
      files: fileCount,
      groups: [...groups].map(([name, files]) => ({ name, files })),
      externals: options.external ? [...graph.externals.keys()] : [],
      edges: graph.edges
         .filter(([, to]) => options.external || !externalIds.has(to))
         .map(([from, to]) => ({ from: nameOf(from), to: nameOf(to) })),
   };
}

/**
 * Write the data and Markdown files, creating the folder on first use.
 * @param {Object} data
 * @param {string} markdown
 * @param {string} [dir] folder to write into; test/flowchart-data/ by default
 * @returns {string[]} absolute paths written
 */
function saveData(data, markdown, dir = DATA_DIR) {
   fs.mkdirSync(dir, { recursive: true });
   const dataFile = path.join(dir, 'graph.json');
   const markdownFile = path.join(dir, 'flowchart.md');
   fs.writeFileSync(dataFile, JSON.stringify(data, null, 2) + '\n');
   fs.writeFileSync(markdownFile, markdown);
   return [dataFile, markdownFile];
}

/* ---------- packs ---------- */

/**
 * Draw one diagram per `behavior_packs/<pack>/scripts` and save it under
 * `test/flowchart-data/<pack>/`. `--no-save` prints the Markdown instead.
 * @param {Options} options
 * @returns {number} process exit code
 */
function drawPacks(options) {
   let names = [];
   try {
      names = fs
         .readdirSync(PACKS_DIR, { withFileTypes: true })
         .filter((entry) => entry.isDirectory())
         .map((entry) => entry.name)
         .sort();
   } catch {
      console.error('Not found: ' + path.relative(ROOT, PACKS_DIR));
      return 1;
   }

   let total = 0;
   for (const name of names) {
      const dir = path.join(PACKS_DIR, name, 'scripts');
      if (!fs.existsSync(dir)) continue;

      const files = listScripts(dir);
      const graph = buildGraph(files, dir);
      const packOptions = { ...options, groups: true, external: true, root: 'behavior_packs/' + name + '/scripts' };
      const data = toData(graph, files.length, packOptions);
      const markdown = renderMarkdown(render(graph, { ...packOptions, external: false }), data);

      if (options.save) {
         const saved = saveData(data, markdown, path.join(DATA_DIR, name));
         console.error('Wrote ' + saved.map((file) => path.relative(ROOT, file)).join(' and '));
      } else {
         process.stdout.write(markdown);
      }

      total += files.length;
   }

   console.error('(' + total + ' files)');
   return 0;
}

/* ---------- main ---------- */

/**
 * Entry point.
 * @returns {number} process exit code
 */
function main() {
   const { help, error, options, scripts } = parseArgs(process.argv.slice(2));

   if (error) {
      console.error(error);
      console.error('Run `node test/flowchart.js --help` to see the options.');
      return 2;
   }

   if (help) {
      console.log(HELP);
      return 0;
   }

   if (options.packs) return drawPacks(options);

   if (!fs.existsSync(scripts) || !fs.statSync(scripts).isDirectory()) {
      console.error('Not a folder: ' + path.relative(ROOT, scripts));
      return 1;
   }

   const files = listScripts(scripts);
   const graph = buildGraph(files, scripts);

   if (options.save) {
      // The saved files always use the full graph (groups on, externals on),
      // so a run with --external, --no-groups or --json does not change them.
      const savedOptions = { ...options, groups: true, external: true };
      const savedData = toData(graph, files.length, savedOptions);
      const saved = saveData(
         savedData,
         renderMarkdown(render(graph, { ...savedOptions, external: false }), savedData),
      );
      console.error('Wrote ' + saved.map((file) => path.relative(ROOT, file)).join(' and '));
   }

   const data = toData(graph, files.length, options);
   const diagram = render(graph, options);
   const text = options.json
      ? JSON.stringify(data, null, 2) + '\n'
      : options.md
        ? renderMarkdown(diagram.trimEnd() + '\n', data)
        : diagram;
   process.stdout.write(text);
   console.error('(' + files.length + ' files, ' + graph.edges.length + ' edges)');

   if (options.out) {
      const target = path.resolve(ROOT, options.out);
      try {
         fs.writeFileSync(target, text);
      } catch (writeError) {
         const reason = writeError instanceof Error ? writeError.message : String(writeError);
         console.error('Cannot write ' + options.out + ': ' + reason);
         return 1;
      }
      console.error('Wrote ' + path.relative(ROOT, target));
   }

   return 0;
}

process.exitCode = main();
```

### test/structure.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Print a folder tree of a project folder.
 *
 *   node test/structure.js                          project overview
 *   node test/structure.js resource_packs           one folder
 *   node test/structure.js test --files --size      files only, with size
 *   node test/structure.js behavior_packs --keep=scripts,manifest.json
 *                                                  only scripts/ and manifest.json
 *   node test/structure.js --packs --save      every behavior pack scripts/,
 *                                             written to test/structure-data/
 *
 * The tool is read-only and offline: it needs no AbortController, no streaming
 * download and no worker thread. The only async work is file system I/O, which
 * runs on libuv's thread pool, so `await` already keeps the main thread free.
 *
 * @typedef {Object} Entry      One folder item, ready to print.
 * @property {string} name      File or folder name.
 * @property {boolean} isDir    True for a folder.
 * @property {number} bytes     File size; 0 for a folder or an unreadable file.
 *
 * @typedef {Object} Totals     Counts for one report.
 * @property {number} files     Files counted.
 * @property {number} dirs      Folders counted.
 * @property {number} bytes     Bytes counted.
 *
 * @typedef {Object} Options    Parsed command line options.
 * @property {number} depth     How many levels to print.
 * @property {boolean} dirs     Show folders.
 * @property {boolean} files    Show files.
 * @property {boolean} size     Show file size.
 * @property {boolean} fullPath Show the path of each entry.
 * @property {string[]|null} keep Show only entries with one of these names.
 * @property {boolean} save   Write each report to test/structure-data/.
 * @property {boolean} packs  Read every behavior_packs/<pack>/scripts folder.
 * @property {string|null} target Folder to read; null means the project root.
 */

const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');

// A closed pipe (for example `| head`) must end the run, not crash it.
process.stdout.on('error', (error) => {
   if (/** @type {NodeJS.ErrnoException} */ (error).code === 'EPIPE') process.exit(0);
   throw error;
});

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_DEPTH = 3;
const ROOT_DEPTH = 1;
const OVERVIEW_DEPTH = 3;
const STAT_CONCURRENCY = 16;
const OVERVIEW_FOLDERS = ['behavior_packs', 'resource_packs', 'test'];
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const DATA_DIR = path.join(__dirname, 'structure-data');
const DEEP = 999;
const SKIP_NAMES = new Set(['.agents', 'db', '.cloud-attachments', 'node_modules', '.git']);

/** Lines of the report being printed, kept so --save can write the same text. */
let reportLines = [];

/**
 * Print one line and keep it for --save.
 * @param {string} text
 * @returns {void}
 */
function out(text) {
   console.log(text);
   reportLines.push(text);
}

/**
 * Write one report to test/structure-data/<pack>/<folder>.txt.
 * The last part of the title becomes the file name and the part before it
 * becomes the folder, so `Economy-Addon/scripts` gives
 * `test/structure-data/Economy-Addon/scripts.txt`.
 * @param {string} title
 * @param {string[]} lines
 * @returns {void}
 */
function saveReport(title, lines) {
   const parts = title.split('/');
   const name = parts.pop() || 'root';
   const folder = parts.length ? parts[parts.length - 1] : 'root';
   const dir = path.join(DATA_DIR, folder);
   fs.mkdirSync(dir, { recursive: true });
   const file = path.join(dir, name + '.txt');
   fs.writeFileSync(file, lines.join('\n').trimStart() + '\n');
   console.error('Wrote ' + toPosix(path.relative(ROOT, file)));
}

const HELP = [
   'Usage: node test/structure.js [path] [options]',
   '',
   '  path          folder to read (default: project root)',
   '  --depth=N     how deep to go (default 3, project root 1)',
   '  --size        show file size',
   '  --dirs        folders only',
   '  --files       files only',
   '  --all         folders and files (default)',
   '  --path        show the folder path of each entry',
   '  --keep=A,B    show only entries with these names',
   '                (for example --keep=scripts,manifest.json;',
   '                the walk still enters every folder to find them)',
   '  --packs       read every behavior_packs/<pack>/scripts folder',
   '                (deep by default, ignores path)',
   '  --save        write each report to test/structure-data/<pack>/<folder>.txt',
   '  --help        this text',
].join('\n');

/* ---------- helpers ---------- */

/**
 * Turn a byte count into a short human string.
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
   if (bytes < 1024) return bytes + ' B';
   if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB';
   if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + ' MB';
   return (bytes / 1024 ** 3).toFixed(1) + ' GB';
}

/**
 * Replace Windows separators with "/" so output is the same everywhere.
 * @param {string} value
 * @returns {string}
 */
function toPosix(value) {
   return value.split(path.sep).join('/');
}

/**
 * Run `task` over `items`, at most `limit` at a time.
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<R>} task
 * @returns {Promise<R[]>}
 */
async function mapLimit(items, limit, task) {
   const results = new Array(items.length);
   let next = 0;
   const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
         const index = next++;
         results[index] = await task(items[index]);
      }
   });
   await Promise.all(workers);
   return results;
}

/* ---------- arguments ---------- */

/**
 * Parse `--depth=N` and reject values that are not a positive whole number.
 * @param {string|null} raw
 * @returns {number|null} depth, or null when the value is invalid
 */
function parseDepth(raw) {
   if (raw === null) return DEFAULT_DEPTH;
   const value = Number(raw);
   if (!Number.isInteger(value) || value < 1) return null;
   return value;
}

/**
 * Read the command line. Options with no value are boolean switches.
 * @param {string[]} argv
 * @returns {{help: boolean, options: Options, errors: string[]}}
 */
function parseArgs(argv) {
   const switches = new Set(argv.filter((arg) => arg.startsWith('--') && !arg.includes('=')));
   const depthArg = argv.find((arg) => arg.startsWith('--depth='));
   const rawDepth = depthArg ? depthArg.slice('--depth='.length) : null;
   const depth = parseDepth(rawDepth);
   const keepArg = argv.find((arg) => arg.startsWith('--keep='));
   const rawKeep = keepArg ? keepArg.slice('--keep='.length) : null;
   const keep = rawKeep === null ? null : rawKeep.split(',').map((name) => name.trim()).filter(Boolean);

   /** @type {string[]} */
   const errors = [];
   if (depth === null) errors.push('Invalid --depth: use a whole number of 1 or more, got "' + rawDepth + '"');
   if (keep && !keep.length) errors.push('Invalid --keep: give at least one name, for example --keep=scripts,manifest.json');

   const showFiles = switches.has('--files') || !switches.has('--dirs');
   const showDirs = switches.has('--dirs') || !switches.has('--files');
   const packs = switches.has('--packs');

   /** @type {Options} */
   const options = {
      // --packs lists script trees, so it reads every level unless --depth is given.
      depth: rawDepth === null ? (packs ? DEEP : DEFAULT_DEPTH) : (depth ?? DEFAULT_DEPTH),
      dirs: showDirs,
      files: showFiles,
      size: switches.has('--size'),
      // A kept list hides its parent folders, so show the full path instead.
      fullPath: switches.has('--path') || !!keep,
      keep,
      save: switches.has('--save'),
      packs,
      target: argv.find((arg) => !arg.startsWith('--')) ?? null,
   };

   return { help: switches.has('--help'), options, errors };
}

/**
 * Find the folder to read: current working folder first, then project root.
 * @param {string|null} target
 * @returns {string|null}
 */
function resolveTarget(target) {
   if (!target) return null;
   for (const base of [process.cwd(), ROOT]) {
      const candidate = path.resolve(base, target);
      if (fs.existsSync(candidate)) return candidate;
   }
   return null;
}

/* ---------- file system ---------- */

/**
 * Read one folder and sort folders first. Folders stay in the list even when
 * they are hidden, because the walk must still enter them to find files.
 * @param {string} dir
 * @returns {Promise<Entry[]>}
 */
async function readEntries(dir) {
   /** @type {Entry[]} */
   const entries = [];
   try {
      for await (const dirent of await fsp.opendir(dir)) {
         if (SKIP_NAMES.has(dirent.name) || dirent.name.startsWith('.')) continue;
         entries.push({ name: dirent.name, isDir: dirent.isDirectory(), bytes: 0 });
      }
   } catch (error) {
      console.log('   (cannot read: ' + error.code + ')');
      return [];
   }

   entries.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));

   const files = entries.filter((entry) => !entry.isDir);
   await mapLimit(files, STAT_CONCURRENCY, async (entry) => {
      try {
         entry.bytes = (await fsp.stat(path.join(dir, entry.name))).size;
      } catch {
         entry.bytes = 0; // Gone or unreadable: show it, count nothing.
      }
   });

   return entries;
}

/* ---------- output ---------- */

/**
 * Build one printed line for an entry.
 * @param {Entry} entry
 * @param {string} fullPath
 * @param {Options} options
 * @returns {string}
 */
function describe(entry, fullPath, options) {
   let text = entry.name + (entry.isDir ? '/' : '');
   if (options.size && !entry.isDir) text += '  (' + formatBytes(entry.bytes) + ')';
   if (options.fullPath) {
      const relative = toPosix(path.relative(ROOT, fullPath)) || '.';
      text += '  ->  ' + relative;
   }
   return text;
}

/**
 * Gather one folder level, then print it and recurse.
 * @param {string} dir
 * @param {string} prefix
 * @param {number} levelsLeft
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function walk(dir, prefix, levelsLeft, options, totals) {
   const entries = await readEntries(dir);

   for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];
      const isLast = index === entries.length - 1;
      const fullPath = path.join(dir, entry.name);
      const branch = isLast ? '└── ' : '├── ';

      // --keep only hides names; the walk still enters every folder to find them.
      const shown = !options.keep || options.keep.includes(entry.name);
      // Hidden parent folders break the tree, so a kept list prints flat.
      const mark = options.keep ? '   ' : prefix + branch;

      if (entry.isDir) {
         if (shown) {
            totals.dirs++;
            out(mark + describe(entry, fullPath, options));
         }
         if (levelsLeft > 1) await walk(fullPath, prefix + (isLast ? '    ' : '│   '), levelsLeft - 1, options, totals);
      } else if (options.files && shown) {
         totals.files++;
         totals.bytes += entry.bytes;
         out(mark + describe(entry, fullPath, options));
      }
   }
}

/**
 * Folders-only mode still needs a tree, files-only mode reads better flat.
 * @param {string} dir
 * @param {string} base    Folder that paths are relative to.
 * @param {number} levelsLeft
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function walkFiles(dir, base, levelsLeft, options, totals) {
   const entries = await readEntries(dir);

   for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDir) {
         if (levelsLeft > 1) await walkFiles(fullPath, base, levelsLeft - 1, options, totals);
         continue;
      }
      if (options.keep && !options.keep.includes(entry.name)) continue;
      totals.files++;
      totals.bytes += entry.bytes;
      const relative = toPosix(path.relative(base, fullPath));
      out('   ' + relative + (options.size ? '  (' + formatBytes(entry.bytes) + ')' : ''));
   }
}

/**
 * Print one folder report and add its counts to the running totals.
 * @param {string} dir
 * @param {string} title
 * @param {number} depth
 * @param {Options} options
 * @param {Totals} totals
 * @returns {Promise<void>}
 */
async function report(dir, title, depth, options, totals) {
   reportLines = [];
   out('\n== ' + title + '/');
   const before = { ...totals };
   if (options.dirs) await walk(dir, '   ', depth, options, totals);
   else await walkFiles(dir, dir, depth, options, totals);

   const files = totals.files - before.files;
   const dirs = totals.dirs - before.dirs;
   const bytes = totals.bytes - before.bytes;
   if (!files && !dirs) {
      out('   (empty)');
   } else {
      out('   -- ' + files + ' file(s), ' + dirs + ' folder(s)' + (options.size ? ', ' + formatBytes(bytes) : ''));
   }

   if (options.save) saveReport(title, reportLines);
}

/* ---------- main ---------- */

/**
 * Entry point.
 * @returns {Promise<number>} process exit code
 */
async function main() {
   const { help, options, errors } = parseArgs(process.argv.slice(2));

   if (help) {
      console.log(HELP);
      return 0;
   }
   if (errors.length) {
      for (const message of errors) console.error(message);
      return 2;
   }

   if (options.packs) {
      /** @type {Totals} */
      const packTotals = { files: 0, dirs: 0, bytes: 0 };
      let entries = [];
      try {
         entries = fs.readdirSync(PACKS_DIR, { withFileTypes: true });
      } catch {
         console.error('Not found: ' + toPosix(path.relative(ROOT, PACKS_DIR)));
         return 1;
      }

      const names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      for (const name of names) {
         const scriptsDir = path.join(PACKS_DIR, name, 'scripts');
         if (!fs.existsSync(scriptsDir)) continue;
         await report(scriptsDir, name + '/scripts', options.depth, options, packTotals);
      }

      console.log(
         '\nTotal: ' + packTotals.files + ' file(s), ' + packTotals.dirs + ' folder(s), ' + formatBytes(packTotals.bytes),
      );
      return 0;
   }

   const picked = resolveTarget(options.target);
   if (options.target && !picked) {
      console.error('Not found: ' + options.target);
      return 1;
   }
   if (picked && !fs.statSync(picked).isDirectory()) {
      console.error('Not a folder: ' + options.target);
      return 1;
   }

   /** @type {Totals} */
   const totals = { files: 0, dirs: 0, bytes: 0 };
   const depth = options.depth;

   if (picked) {
      const title = toPosix(path.relative(ROOT, picked)) || '.';
      await report(picked, title, depth, options, totals);
   } else if (!options.target && process.argv.length <= 2) {
      await report(ROOT, 'root', ROOT_DEPTH, options, totals);
      for (const name of OVERVIEW_FOLDERS) {
         const dir = path.join(ROOT, name);
         if (fs.existsSync(dir)) await report(dir, name, OVERVIEW_DEPTH, options, totals);
      }
   } else {
      await report(ROOT, 'root', depth, options, totals);
   }

   console.log(
      '\nTotal: ' + totals.files + ' file(s), ' + totals.dirs + ' folder(s), ' + formatBytes(totals.bytes),
   );
   return 0;
}

main().then(
   (code) => process.exit(code),
   (error) => {
      console.error('Error: ' + (error && error.message ? error.message : error));
      process.exit(1);
   },
);
```

### test/changelog.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Read a Minecraft Bedrock changelog and print it as sections.
 *
 *   node test/changelog.js 26.70
 *   node test/changelog.js 26.70 --section=API
 *   node test/changelog.js 26.70 --grep="Script API"
 *   node test/changelog.js --file=page.html
 *
 * Pages are parsed once and saved as JSON under test/changelog-data/, so the
 * next run reads a small local file. feedback.minecraft.net blocks bots, so
 * when that happens the same release is read from mcbe.news instead.
 *
 * @typedef {Object} Section  One heading and the lines below it.
 * @property {number} level   Heading level, 1 to 4.
 * @property {string} title   Heading text.
 * @property {string[]} lines Text lines until the next heading.
 *
 * @typedef {Object} Doc      One parsed changelog page.
 * @property {string} title   Page title.
 * @property {Section[]} sections Headings in page order.
 *
 * @typedef {Object} Loaded   A doc with where it came from.
 * @property {Doc} doc
 * @property {string} source  URL or file path.
 * @property {string} note    Extra message for the user; may be empty.
 */

const fs = require('node:fs');
const path = require('node:path');

const CACHE_DIR = path.join(__dirname, 'changelog-data');
const SECTION_INDEX = 'https://feedback.minecraft.net/hc/en-us/sections/360001186971-Release-Changelogs';
const FEEDBACK_ARTICLE = 'https://feedback.minecraft.net/hc/en-us/articles/';
const MIRROR = 'https://mcbe.news/changelogs/bedrock_edition_';
const USER_AGENT =
   'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 20_000;
const VERSION_EXACT_RE = /^v?(\d{1,2})[.\-](\d{1,2})$/i;
const VERSION_TAIL_RE = /(?:^|[^\d.])(\d{1,2})[.\-](\d{1,2})$/;
const BLOCKED_RE = /Just a moment|cf-browser-verification/i;

const HELP = [
   'Usage: node test/changelog.js <version | article-id | url | file> [options]',
   '',
   '  26.70              version number',
   '  50315932701837     article id',
   '  <url>              full changelog URL',
   '  <file>             saved HTML file',
   '',
   '  --sections         list top-level sections (default)',
   '  --section=NAME     print one section, by number or part of title',
   '  --grep=TEXT        print only lines that contain TEXT',
   '  --json             JSON output',
   '  --file=PATH        read saved HTML',
   '  --refresh          download again and overwrite the cache',
   '  --list             list cached versions',
   '  --no-mirror        do not fall back to mcbe.news',
   '  --help             this text',
].join('\n');

/* ---------- text helpers ---------- */

/**
 * One Unicode code point, or empty text when the number is out of range.
 * @param {number} value
 * @returns {string}
 */
function codePoint(value) {
   return value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : '';
}

/**
 * Turn HTML entities into plain characters.
 * @param {string} input
 * @returns {string}
 */
function decodeEntities(input) {
   return input
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => codePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => codePoint(Number(dec)))
      .replace(/&amp;/g, '&'); // last, so "&amp;lt;" becomes "&lt;"
}

/**
 * Strip tags from an HTML fragment and keep line breaks.
 * @param {string} html
 * @returns {string}
 */
function toPlainText(html) {
   return decodeEntities(
      html
         .replace(/<script[\s\S]*?<\/script>/gi, '')
         .replace(/<style[\s\S]*?<\/style>/gi, '')
         .replace(/<li[^>]*>/gi, '\n- ')
         .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
         .replace(/<br\s*\/?>/gi, '\n')
         .replace(/<[^>]+>/g, ''),
   );
}

/**
 * Split text into trimmed, non-empty lines.
 * @param {string} text
 * @returns {string[]}
 */
function toLines(text) {
   return text
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
}

/**
 * Read one heading or paragraph as a single line.
 * @param {string} html
 * @returns {string}
 */
function toText(html) {
   return toLines(toPlainText(html))[0] || '';
}

/* ---------- HTML parsing ---------- */

/**
 * Index of the </div> that closes the div starting at `from`.
 * @param {string} html
 * @param {number} from  Index of the opening div tag.
 * @returns {number} Index of the closing tag, or the end of the page.
 */
function divEnd(html, from) {
   const tagRe = /<div\b[^>]*>|<\/div\s*>/gi;
   tagRe.lastIndex = from;
   let depth = 1;
   let match;
   while ((match = tagRe.exec(html))) {
      if (match[0].startsWith('</')) {
         depth--;
         if (depth === 0) return match.index;
      } else {
         depth++;
      }
   }
   return html.length;
}

/**
 * Pick the article body when the page has one, else use the whole page.
 * The body ends at its own closing tag, so nested divs stay inside.
 * @param {string} html
 * @returns {string}
 */
function articleBody(html) {
   const open = html.match(/<div[^>]+class="[^"]*(?:article-body|changelog-content)[^"]*"[^>]*>/i);
   if (open) {
      const start = open.index + open[0].length;
      const end = divEnd(html, open.index);
      if (end > start) return html.slice(start, end);
   }
   const article = html.match(/<article[\s\S]*?<\/article>/i);
   return article ? article[0] : html;
}

/**
 * Parse a changelog page into a title and a heading list.
 * @param {string} html
 * @returns {Doc}
 */
function parseDoc(html) {
   const body = articleBody(html);
   const title = toText((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [, ''])[1]);

   /** @type {{level: number, title: string, start: number, end: number}[]} */
   const marks = [];
   const headingRe = /<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi;
   let match;
   while ((match = headingRe.exec(body))) {
      marks.push({ level: Number(match[1]), title: toText(match[2]), start: match.index, end: headingRe.lastIndex });
   }
   if (!marks.length) throw new Error('No headings found. The page layout changed, or this is not a changelog.');

   const sections = marks.map((mark, index) => {
      const stop = index + 1 < marks.length ? marks[index + 1].start : body.length;
      return { level: mark.level, title: mark.title, lines: toLines(toPlainText(body.slice(mark.end, stop))) };
   });

   return { title, sections };
}

/**
 * True for a heading that only names the version, such as "v26.70".
 * @param {string} title
 * @returns {boolean}
 */
function isVersionHeading(title) {
   return /^v?\d+\.\d+/i.test(title.trim());
}

/**
 * Top-level sections, with version-only headings removed.
 * @param {Doc} doc
 * @returns {Section[]}
 */
function topSections(doc) {
   return doc.sections.filter((section) => section.level === 2 && !isVersionHeading(section.title));
}

/**
 * The level-2 section that owns a section.
 * @param {Doc} doc
 * @param {Section} section
 * @returns {Section}
 */
function parentOf(doc, section) {
   for (let index = doc.sections.indexOf(section); index >= 0; index--) {
      if (doc.sections[index].level === 2) return doc.sections[index];
   }
   return doc.sections[0];
}

/* ---------- version handling ---------- */

/**
 * Read "26.70" style versions. The number is used as written (leading zero
 * dropped), so 26.5 and 26.50 stay two different releases. The number must be
 * the whole input, or the end of a path such as bedrock_edition_26.70, so a
 * longer string like 1.21.70 is not read as 21.70.
 * @param {string} input
 * @returns {{key: string}|null}
 */
function parseVersion(input) {
   const text = (input || '').trim();
   const match = text.match(VERSION_EXACT_RE) || text.match(VERSION_TAIL_RE);
   if (!match) return null;
   return { key: match[1] + '.' + match[2].replace(/^0(?=\d)/, '') };
}

/* ---------- cache ---------- */

/**
 * @param {string} version
 * @returns {string} absolute cache file path
 */
function cacheFile(version) {
   return path.join(CACHE_DIR, 'bedrock_' + version + '.json');
}

/**
 * Read a cached doc. Returns null on a missing or damaged file.
 * @param {string} version
 * @returns {{doc: Doc, source: string, fetchedAt: string, file: string}|null}
 */
function readCache(version) {
   const file = cacheFile(version);
   try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!Array.isArray(raw.sections)) return null;
      return { doc: { title: String(raw.title || ''), sections: raw.sections }, source: raw.source || '', fetchedAt: raw.fetchedAt || '', file };
   } catch {
      return null;
   }
}

/**
 * Write a doc to the cache via a temp file, so a crash cannot leave half a file.
 * @param {string} version
 * @param {Doc} doc
 * @param {string} source
 * @returns {string} the cache file path
 */
function writeCache(version, doc, source) {
   fs.mkdirSync(CACHE_DIR, { recursive: true });
   const file = cacheFile(version);
   const temp = file + '.tmp';
   const data = { version, source, fetchedAt: new Date().toISOString(), title: doc.title, sections: doc.sections };
   fs.writeFileSync(temp, JSON.stringify(data, null, 1));
   fs.renameSync(temp, file);
   return file;
}

/* ---------- network ---------- */

/**
 * Fetch a page. Cloudflare answers 403 for bots; that counts as a failure.
 * @param {string} url
 * @returns {Promise<{ok: boolean, status: number, text: string}>}
 */
async function fetchHtml(url) {
   const response = await fetch(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'text/html', 'accept-language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
   });
   const text = await response.text();
   const blocked = response.status === 403 || BLOCKED_RE.test(text);
   return { ok: response.ok && !blocked, status: response.status, blocked, text };
}

/**
 * Short description of a failed fetch, so a bot block is not reported as a
 * plain HTTP 200.
 * @param {{status: number, blocked: boolean}} response
 * @returns {string}
 */
function failureText(response) {
   return response.blocked ? 'HTTP ' + response.status + ' (blocked page)' : 'HTTP ' + response.status;
}

/**
 * Resolve the input to text: local file, cache, feedback.minecraft.net, mirror.
 * @param {string|null} input
 * @param {{allowMirror: boolean, refresh: boolean}} settings
 * @returns {Promise<Loaded>}
 */
async function loadDoc(input, settings) {
   if (input && fs.existsSync(input)) {
      return { doc: parseDoc(fs.readFileSync(input, 'utf8')), source: input, note: '' };
   }

   const version = parseVersion(input || '');
   if (version && !settings.refresh) {
      const cached = readCache(version.key);
      if (cached) {
         const relative = path.relative(__dirname, cached.file).split(path.sep).join('/');
         const day = cached.fetchedAt ? ' (' + cached.fetchedAt.slice(0, 10) + ')' : '';
         return { doc: cached.doc, source: cached.source, note: 'cache ' + relative + day };
      }
   }

   let url = input || '';
   if (!/^https?:\/\//i.test(url)) {
      if (/^\d{6,}$/.test(url)) url = FEEDBACK_ARTICLE + url;
      else if (version) url = FEEDBACK_ARTICLE + '?query=' + version.key;
      else url = SECTION_INDEX;
   }

   const first = await fetchHtml(url);
   let firstDoc = null;
   let firstError = null;
   if (first.ok) {
      // A search page can answer 200 without any changelog. That is a failure
      // too, so the mirror still gets a chance.
      try {
         firstDoc = parseDoc(first.text);
      } catch (error) {
         firstError = error;
      }
   }
   if (firstDoc) {
      if (version) writeCache(version.key, firstDoc, url);
      return { doc: firstDoc, source: url, note: '' };
   }

   if (!settings.allowMirror || !version) {
      if (firstError) throw firstError;
      throw new Error(
         failureText(first) + ' — use a version number (for example 26.70) or --file=PATH with a saved page',
      );
   }

   const mirror = MIRROR + version.key;
   const second = await fetchHtml(mirror);
   if (!second.ok) {
      throw new Error(
         failureText(first) + (firstError ? ' (not a changelog)' : '') + ' and mirror ' + failureText(second) + ' — use --file=PATH',
      );
   }
   const doc = parseDoc(second.text);
   writeCache(version.key, doc, mirror);
   return {
      doc,
      source: mirror,
      note:
         (firstError
            ? 'feedback.minecraft.net answered ' + failureText(first) + ' without a changelog'
            : 'feedback.minecraft.net blocks bots (' + failureText(first) + ')') + '; reading the mirror instead',
   };
}

/* ---------- output ---------- */

/**
 * Print the top-level section list.
 * @param {Doc} doc
 * @returns {void}
 */
function printSections(doc) {
   console.log('== ' + doc.title);
   topSections(doc).forEach((section, index) => {
      const count = doc.sections.filter((s) => s.level === 3 && parentOf(doc, s) === section).length;
      console.log('  ' + (index + 1) + '. ' + section.title + '  [' + count + ' subsections]');
   });
}

/**
 * Print one section: its heading, subheadings and lines.
 * @param {Doc} doc
 * @param {string} name  Number or part of the title.
 * @returns {number} exit code
 */
function printSection(doc, name) {
   const wanted = name.toLowerCase();
   const top = topSections(doc);
   let target = /^\d+$/.test(wanted) ? top[Number(wanted) - 1] || null : null;
   if (!target) target = doc.sections.find((s) => s.title.toLowerCase().includes(wanted)) || null;
   if (!target) {
      console.error('Section not found: ' + name + ' — run --sections to list them');
      return 1;
   }

   const start = doc.sections.indexOf(target);
   let end = doc.sections.length;
   for (let index = start + 1; index < doc.sections.length; index++) {
      if (doc.sections[index].level <= target.level) {
         end = index;
         break;
      }
   }

   console.log('== ' + doc.title + ' — ' + target.title);
   for (let index = start; index < end; index++) {
      const section = doc.sections[index];
      const pad = '  '.repeat(Math.max(0, section.level - target.level));
      console.log('\n' + pad + '#'.repeat(section.level) + ' ' + section.title);
      for (const line of section.lines) console.log(pad + '  ' + line);
   }
   return 0;
}

/**
 * Print every line that contains the text.
 * @param {Doc} doc
 * @param {string} needle
 * @returns {number} exit code, 1 when nothing matched
 */
function printGrep(doc, needle) {
   const wanted = needle.toLowerCase();
   const hits = doc.sections.flatMap((section) =>
      section.lines.filter((line) => line.toLowerCase().includes(wanted)).map((line) => [section.title, line]),
   );
   if (!hits.length) {
      console.error('No match for: ' + needle);
      return 1;
   }
   for (const [title, line] of hits) console.log('[' + title + '] ' + line);
   return 0;
}

/**
 * List cache files. A damaged file is reported, not fatal.
 * @returns {number} exit code
 */
function listCache() {
   if (!fs.existsSync(CACHE_DIR)) {
      console.log('No cache yet: ' + CACHE_DIR);
      return 0;
   }
   const files = fs.readdirSync(CACHE_DIR).filter((name) => name.endsWith('.json')).sort();
   if (!files.length) {
      console.log('No cache yet: ' + CACHE_DIR);
      return 0;
   }

   console.log('Cached changelogs (' + CACHE_DIR + '):');
   let skipped = 0;
   for (const name of files) {
      const file = path.join(CACHE_DIR, name);
      try {
         const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
         const size = (fs.statSync(file).size / 1024).toFixed(1);
         const headings = Array.isArray(raw.sections) ? raw.sections.length : 0;
         console.log('  ' + (raw.version || name) + '  ' + (raw.title || '') + '  [' + headings + ' headings, ' + size + ' KB]');
      } catch {
         skipped++;
         console.log('  ' + name + '  (damaged, skipped)');
      }
   }
   if (skipped) console.log('  ' + skipped + ' file(s) skipped — rerun the version with --refresh');
   return 0;
}

/* ---------- main ---------- */

/**
 * Run the command line.
 * @param {string[]} argv arguments after the script name
 * @returns {Promise<number>} exit code
 */
async function main(argv) {
   const has = (flag) => argv.includes(flag);
   const valueOf = (name) => {
      const prefix = '--' + name + '=';
      const hit = argv.find((arg) => arg.startsWith(prefix));
      return hit === undefined ? null : hit.slice(prefix.length);
   };
   const positional = argv.find((arg) => !arg.startsWith('--')) ?? null;

   if (has('--help')) {
      console.log(HELP);
      return 0;
   }
   if (has('--list')) return listCache();

   const FLAGS = new Set(['--help', '--list', '--sections', '--json', '--refresh', '--no-mirror']);
   const VALUE_NAMES = ['--section', '--grep', '--file'];
   const unknown = argv.find((arg) => {
      if (!arg.startsWith('--')) return false;
      if (FLAGS.has(arg)) return false;
      return !VALUE_NAMES.some((name) => arg.startsWith(name + '='));
   });
   if (unknown) {
      console.error('Unknown option: ' + unknown);
      console.error('Run `node test/changelog.js --help` to see the options.');
      return 2;
   }

   /** @type {string|null} */
   const sectionName = valueOf('section');
   if (sectionName === '' || (sectionName === null && has('--section'))) {
      console.error('--section needs a name or a number, as --section=NAME');
      return 2;
   }
   const grep = valueOf('grep');
   if (grep === '' || (grep === null && has('--grep'))) {
      console.error('--grep needs text, as --grep=TEXT');
      return 2;
   }

   const fileArg = valueOf('file');
   if (fileArg === '' || (fileArg !== null && !fs.existsSync(fileArg))) {
      console.error('File not found: ' + (fileArg || '(empty --file)'));
      return 2;
   }
   if (fileArg === null && positional && !/^https?:\/\//i.test(positional) && /[\\/]|\.html?$/i.test(positional) && !fs.existsSync(positional)) {
      console.error('File not found: ' + positional);
      return 2;
   }

   const loaded = await loadDoc(fileArg ?? positional, {
      allowMirror: !has('--no-mirror'),
      refresh: has('--refresh'),
   });
   // Notes go to stderr, so --json output stays valid JSON.
   if (loaded.note) console.error('[note] ' + loaded.note + '\n[source] ' + loaded.source + '\n');

   if (has('--json')) {
      console.log(JSON.stringify({ title: loaded.doc.title, sections: loaded.doc.sections }, null, 2));
      return 0;
   }
   // --sections always wins, then --section, then --grep.
   if (has('--sections')) {
      printSections(loaded.doc);
      return 0;
   }
   if (sectionName !== null) return printSection(loaded.doc, sectionName);
   if (grep !== null) return printGrep(loaded.doc, grep);
   printSections(loaded.doc);
   return 0;
}

if (require.main === module) {
   // process.exitCode, not process.exit(), so piped output is fully written.
   main(process.argv.slice(2)).then(
      (code) => {
         process.exitCode = code;
      },
      (error) => {
         console.error('Error: ' + (error && error.message ? error.message : error));
         process.exitCode = 1;
      },
   );
}

module.exports = {
   decodeEntities,
   toPlainText,
   toLines,
   toText,
   articleBody,
   divEnd,
   parseDoc,
   parseVersion,
   topSections,
};
```

### test/api.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Find Script API names in the installed @minecraft type files.
 *
 * This tool reads `node_modules/@minecraft/<module>/index.d.ts`, so the names
 * match the packages in `package.json` exactly. No network is needed.
 *
 *   node test/api.js --list                modules and counts
 *   node test/api.js Player                every member of class Player
 *   node test/api.js Player.teleport       signature and text of one member
 *   node test/api.js --search=teleport     search names and members
 *   node test/api.js --module=server-ui    limit to one module
 *   node test/api.js --limit=100           change the result limit
 *   node test/api.js --json                machine readable result
 *
 * Exit code: 0 = found, 1 = nothing found, 2 = bad arguments.
 *
 * @typedef {Object} Member     One member of a class, interface or enum.
 * @property {string} name      Member name.
 * @property {string} signature Short signature text.
 * @property {string} doc       Doc text, may be empty.
 *
 * @typedef {Object} Declaration One exported name.
 * @property {string} module    Module short name, for example "server".
 * @property {string} version   Package version.
 * @property {string} kind      class, interface, enum, type, function, const.
 * @property {string} name      Exported name.
 * @property {string} signature First declaration line.
 * @property {string} doc       Doc text, may be empty.
 * @property {string[]} bases   Names in `extends` and `implements`.
 * @property {Member[]} members Members; empty for a type alias or a function.
 *
 * @typedef {Object} Options     Parsed command line options.
 * @property {string} query      Name or "Name.member"; empty when none.
 * @property {string} search     Search text; empty when none.
 * @property {string} module     Module filter; empty when none.
 * @property {number} limit      Maximum results to print.
 * @property {boolean} list      Print the module list.
 * @property {boolean} json      Print JSON.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SCOPE_DIR = path.join(ROOT, 'node_modules', '@minecraft');
const DEFAULT_LIMIT = 40;
const MAX_PARSE_BYTES = 40 * 1024 * 1024;
const DOC_LIMIT = 600;

const HELP = [
   'Usage: node test/api.js [name | name.member | options]',
   '',
   '  (no option)         show every member of one class, interface or enum',
   '  name.member         show one member, with signature and text',
   '  --search=TEXT       search exported names and members',
   '  --module=NAME       limit to one module, for example server-ui',
   '  --limit=N           maximum results (default 40)',
   '  --list              list modules, versions and counts',
   '  --json              print JSON',
   '  --help              this text',
   '',
   'Examples:',
   '  node test/api.js Player.teleport',
   '  node test/api.js --search=applyKnockback',
   '  node test/api.js ActionFormData --module=server-ui',
].join('\n');

/* ---------- arguments ---------- */

/**
 * Read the command line.
 * @param {string[]} argv
 * @returns {{help: boolean, options: Options, errors: string[]}}
 */
function parseArgs(argv) {
   const searchArg = argv.find((arg) => arg.startsWith('--search='));
   const moduleArg = argv.find((arg) => arg.startsWith('--module='));
   const limitArg = argv.find((arg) => arg.startsWith('--limit='));
   const rawLimit = limitArg ? limitArg.slice('--limit='.length) : '';
   const limit = rawLimit ? Number(rawLimit) : DEFAULT_LIMIT;

   /** @type {string[]} */
   const errors = [];
   if (searchArg && searchArg === '--search=') errors.push('--search needs text');
   if (moduleArg && moduleArg === '--module=') errors.push('--module needs a name');
   if (!Number.isInteger(limit) || limit < 1) errors.push('--limit needs a whole number of 1 or more');

   const query = argv.find((arg) => !arg.startsWith('--')) || '';

   return {
      help: argv.includes('--help'),
      errors,
      options: {
         query,
         search: searchArg ? searchArg.slice('--search='.length) : '',
         module: moduleArg ? moduleArg.slice('--module='.length) : '',
         limit,
         list: argv.includes('--list'),
         json: argv.includes('--json'),
      },
   };
}

/* ---------- docs text ---------- */

/**
 * Turn a JSDoc block into one short line of text.
 * @param {string[]} lines
 * @returns {string}
 */
function cleanDoc(lines) {
   /** @type {string[]} */
   const kept = [];
   for (const raw of lines) {
      const line = raw.trim().replace(/^\/\*\*/, '').replace(/\*\/$/, '').replace(/^\*\s?/, '');
      if (!line || line.startsWith('@')) continue;
      kept.push(line);
   }
   const text = kept.join(' ').replace(/\s+/g, ' ').trim();
   return text.length > DOC_LIMIT ? text.slice(0, DOC_LIMIT) + '...' : text;
}

/**
 * Doc block that sits directly above a line.
 * @param {string[]} lines
 * @param {number} index
 * @returns {string}
 */
function docAbove(lines, index) {
   let cursor = index - 1;
   while (cursor >= 0 && lines[cursor].trim() === '') cursor--;
   if (cursor < 0 || !lines[cursor].trim().endsWith('*/')) return '';

   const block = [];
   while (cursor >= 0 && !lines[cursor].trim().startsWith('/**')) {
      block.unshift(lines[cursor]);
      cursor--;
   }
   if (cursor >= 0) block.unshift(lines[cursor]);
   return cleanDoc(block);
}

/* ---------- parsing ---------- */

/**
 * Index of the line that closes the block opened on `start`.
 * @param {string[]} lines
 * @param {number} start
 * @returns {number}
 */
function blockEnd(lines, start) {
   let depth = 0;
   for (let index = start; index < lines.length; index++) {
      for (const char of lines[index]) {
         if (char === '{') depth++;
         else if (char === '}') depth--;
      }
      if (depth === 0 && lines[index].includes('}')) return index;
   }
   return lines.length - 1;
}

/**
 * Signature text of a member: the declaration up to the first `;` or `}`.
 * @param {string} line
 * @returns {string}
 */
function shortSignature(line) {
   const text = line.trim().replace(/\s+/g, ' ');
   const cut = text.search(/[;{]/);
   return (cut === -1 ? text : text.slice(0, cut)).trim();
}

/**
 * Members inside a class or interface body.
 * @param {string[]} lines
 * @param {number} from
 * @param {number} to
 * @returns {Member[]}
 */
function classMembers(lines, from, to) {
   /** @type {Member[]} */
   const members = [];
   for (let index = from; index < to; index++) {
      const line = lines[index];
      if (!line || !/^\s{4}\S/.test(line)) continue;
      const text = line.trim();
      if (text.startsWith('*') || text.startsWith('//')) continue;

      const match = text.match(/^(?:static\s+)?(?:readonly\s+)?(?:get\s+|set\s+)?([A-Za-z_$][\w$]*)\??\s*[(:<]/);
      if (!match) continue;
      members.push({ name: match[1], signature: shortSignature(text), doc: docAbove(lines, index) });
   }
   return members;
}

/**
 * Members inside an enum body.
 * @param {string[]} lines
 * @param {number} from
 * @param {number} to
 * @returns {Member[]}
 */
function enumMembers(lines, from, to) {
   /** @type {Member[]} */
   const members = [];
   for (let index = from; index < to; index++) {
      const text = lines[index].trim();
      if (!text || text.startsWith('*') || text.startsWith('//')) continue;
      const match = text.match(/^(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))\s*=\s*([^;]+)/);
      if (!match) continue;
      members.push({
         name: match[1] || match[2] || match[3],
         signature: text.replace(/,$/, ''),
         doc: docAbove(lines, index),
      });
   }
   return members;
}

/**
 * Every exported declaration in one type file.
 * @param {string} text
 * @param {string} module
 * @param {string} version
 * @returns {Declaration[]}
 */
function parseModule(text, module, version) {
   const lines = text.split(/\r?\n/);
   /** @type {Declaration[]} */
   const found = [];

   for (let index = 0; index < lines.length; index++) {
      const match = lines[index].match(/^export (?:declare )?(class|interface|enum|type|function|const|let) ([A-Za-z_$][\w$]*)/);
      if (!match) continue;

      const kind = match[1];
      /** @type {Declaration} */
      const entry = {
         module,
         version,
         kind,
         name: match[2],
         signature: shortSignature(lines[index]),
         doc: docAbove(lines, index),
         bases: [],
         members: [],
      };

      if (kind === 'class' || kind === 'interface' || kind === 'enum') {
         const end = blockEnd(lines, index);
         entry.members =
            kind === 'enum' ? enumMembers(lines, index + 1, end) : classMembers(lines, index + 1, end);
         if (kind !== 'enum') entry.bases = baseNames(lines[index]);
      }
      found.push(entry);
   }
   return found;
}

/**
 * Load every installed module.
 * @returns {Declaration[]}
 */
function loadDeclarations() {
   let dirs = [];
   try {
      dirs = fs.readdirSync(SCOPE_DIR, { withFileTypes: true });
   } catch {
      return [];
   }

   /** @type {Declaration[]} */
   const all = [];
   for (const dir of dirs) {
      if (!dir.isDirectory()) continue;
      const folder = path.join(SCOPE_DIR, dir.name);
      const types = path.join(folder, 'index.d.ts');
      if (!fs.existsSync(types)) continue;
      if (fs.statSync(types).size > MAX_PARSE_BYTES) continue;

      let version = '?';
      try {
         version = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8')).version || '?';
      } catch {}
      all.push(...parseModule(fs.readFileSync(types, 'utf8'), dir.name, version));
   }
   return all;
}

/* ---------- inheritance ---------- */

/**
 * Names after `extends` and `implements` on a declaration line.
 * @param {string} line
 * @returns {string[]}
 */
function baseNames(line) {
   /** @type {string[]} */
   const names = [];
   for (const key of ['extends', 'implements']) {
      const match = line.match(new RegExp('\\b' + key + '\\s+([^{]+)'));
      if (!match) continue;
      for (const part of match[1].split(',')) {
         const name = part.trim().replace(/<.*$/, '').trim();
         if (/^[A-Za-z_$][\w$]*$/.test(name)) names.push(name);
      }
   }
   return names;
}

/**
 * Add inherited members to every class and interface.
 * @param {Declaration[]} declarations
 * @returns {Declaration[]}
 */
function withInherited(declarations) {
   /** @type {Map<string, Declaration>} */
   const byKey = new Map();
   for (const entry of declarations) {
      const key = entry.module + '::' + entry.name;
      if (!byKey.has(key)) byKey.set(key, entry);
   }

   /** @type {Map<string, Member[]>} */
   const done = new Map();

   /**
    * @param {Declaration} entry
    * @param {Set<string>} stack
    * @returns {Member[]}
    */
   const resolve = (entry, stack) => {
      const key = entry.module + '::' + entry.name;
      const cached = done.get(key);
      if (cached) return cached;
      if (stack.has(key)) return entry.members.slice();

      const next = new Set(stack);
      next.add(key);
      /** @type {Member[]} */
      const merged = entry.members.slice();
      const names = new Set(merged.map((member) => member.name));

      for (const base of entry.bases) {
         const parent = byKey.get(entry.module + '::' + base);
         if (!parent) continue;
         for (const member of resolve(parent, next)) {
            if (names.has(member.name)) continue;
            names.add(member.name);
            merged.push(member);
         }
      }

      done.set(key, merged);
      return merged;
   };

   for (const entry of declarations) {
      if (entry.kind === 'class' || entry.kind === 'interface') entry.members = resolve(entry, new Set());
   }
   return declarations;
}

/* ---------- output ---------- */

/**
 * Keep only declarations of the chosen module.
 * @param {Declaration[]} all
 * @param {string} module
 * @returns {Declaration[]}
 */
function pickModule(all, module) {
   return module ? all.filter((entry) => entry.module === module) : all;
}

/**
 * Print one declaration with its members.
 * @param {Declaration} entry
 * @param {number} limit
 * @returns {void}
 */
function printDeclaration(entry, limit) {
   console.log('== ' + entry.module + ' ' + entry.kind + ' ' + entry.name + ' (' + entry.version + ')');
   if (entry.doc) console.log('   ' + entry.doc);
   if (!entry.members.length) {
      console.log('   ' + entry.signature);
      return;
   }

   console.log('   Members (' + entry.members.length + '):');
   for (const member of entry.members.slice(0, limit)) {
      console.log('   ' + member.signature);
      if (member.doc) console.log('      ' + member.doc);
   }
   if (entry.members.length > limit) console.log('   ... and ' + (entry.members.length - limit) + ' more');
}

/**
 * Print one member of one declaration.
 * @param {Declaration} entry
 * @param {Member} member
 * @returns {void}
 */
function printMember(entry, member) {
   console.log('== ' + entry.module + ' ' + entry.kind + ' ' + entry.name + '.' + member.name);
   console.log('   ' + member.signature);
   if (member.doc) console.log('   ' + member.doc);
}

/* ---------- main ---------- */

/**
 * Run one query.
 * @returns {number} process exit code
 */
function main() {
   const { help, options, errors } = parseArgs(process.argv.slice(2));
   if (help) {
      console.log(HELP);
      return 0;
   }
   if (errors.length) {
      for (const message of errors) console.error(message);
      return 2;
   }

   const all = withInherited(pickModule(loadDeclarations(), options.module));
   if (!all.length) {
      console.error('No @minecraft type files found. Run: npm install');
      return 2;
   }

   if (options.list) {
      /** @type {Map<string, {version: string, classes: number, enums: number, other: number}>} */
      const modules = new Map();
      for (const entry of all) {
         if (!modules.has(entry.module)) modules.set(entry.module, { version: entry.version, classes: 0, enums: 0, other: 0 });
         const row = modules.get(entry.module);
         if (entry.kind === 'enum') row.enums++;
         else if (entry.kind === 'class' || entry.kind === 'interface') row.classes++;
         else row.other++;
      }
      for (const [name, row] of [...modules].sort()) {
         console.log(
            name.padEnd(18) + ' ' + row.version.padEnd(30) + ' ' + row.classes + ' class/interface, ' +
               row.enums + ' enum, ' + row.other + ' other',
         );
      }
      return 0;
   }

   if (options.search) {
      const needle = options.search.toLowerCase();
      /** @type {Array<{entry: Declaration, member: Member|null}>} */
      const hits = [];
      for (const entry of all) {
         if (entry.name.toLowerCase().includes(needle)) hits.push({ entry, member: null });
         for (const member of entry.members) {
            if (member.name.toLowerCase().includes(needle) || member.signature.toLowerCase().includes(needle)) {
               hits.push({ entry, member });
            }
         }
      }

      if (options.json) {
         console.log(
            JSON.stringify(
               hits.slice(0, options.limit).map((hit) => ({
                  module: hit.entry.module,
                  kind: hit.entry.kind,
                  name: hit.entry.name + (hit.member ? '.' + hit.member.name : ''),
                  signature: hit.member ? hit.member.signature : hit.entry.signature,
               })),
               null,
               2,
            ),
         );
      } else {
         for (const hit of hits.slice(0, options.limit)) {
            const label = hit.entry.name + (hit.member ? '.' + hit.member.name : '');
            console.log(hit.entry.module.padEnd(18) + ' ' + label.padEnd(36) + ' ' + (hit.member ? hit.member.signature : hit.entry.signature));
         }
         console.log(hits.length + ' hit(s)' + (hits.length > options.limit ? ', showing ' + options.limit : ''));
      }
      return hits.length ? 0 : 1;
   }

   if (!options.query) {
      console.log(HELP);
      return 2;
   }

   const dot = options.query.indexOf('.');
   const name = dot === -1 ? options.query : options.query.slice(0, dot);
   const memberName = dot === -1 ? '' : options.query.slice(dot + 1);
   const entries = all.filter((entry) => entry.name === name);

   if (!entries.length) {
      console.error('Not found: ' + name + '. Try: node test/api.js --search=' + name);
      return 1;
   }

   if (!memberName) {
      for (const entry of entries) printDeclaration(entry, options.limit);
      return 0;
   }

   /** @type {Array<{entry: Declaration, member: Member}>} */
   const members = [];
   for (const entry of entries) {
      for (const member of entry.members) if (member.name === memberName) members.push({ entry, member });
   }
   if (!members.length) {
      console.error('No member "' + memberName + '" in ' + name + '. Try: node test/api.js ' + name);
      return 1;
   }
   for (const hit of members) printMember(hit.entry, hit.member);
   return 0;
}

process.exit(main());
```

### test/apicheck.js

```javascript
#!/usr/bin/env node
'use strict';

/**
 * @file Check API names used in the add-on against the npm type definitions.
 *
 * Version source: https://solightzz.github.io/bedrocknpm/ (npm registry).
 * The Stable Beta build is used. If it does not exist, Stable is used.
 *
 *   node test/apicheck.js              every behavior_packs\/*\/scripts folder
 *   node test/apicheck.js --stable     Stable only
 *   node test/apicheck.js --refresh    download the .d.ts again
 *   node test/apicheck.js --path=DIR   one folder to check
 *   node test/apicheck.js --json       machine readable result
 *   node test/apicheck.js --help       this text
 *
 * The installed `node_modules/@minecraft/server/index.d.ts` is read first, so
 * the check normally needs no network. Without it, the Stable Beta (or Stable)
 * package is downloaded and kept in `test/bedrocknpm-data/`.
 *
 * Two kinds of name are checked:
 *   1. `gameRules.NAME`  — must be a property of class GameRules.
 *   2. `EnumName.MEMBER` — must be a member of that enum.
 *
 * Exit code: 0 = no problem, 1 = unknown name found, 2 = setup problem.
 *
 * @typedef {Object} Finding  One unknown name.
 * @property {string} file    Path of the script.
 * @property {number} line    1-based line number.
 * @property {string} text    The matched code.
 * @property {string} reason  Why it is reported.
 *
 * @typedef {Object} Options  Parsed command line options.
 * @property {boolean} stable  Force the Stable build.
 * @property {boolean} refresh Download the type file again.
 * @property {boolean} json    Print JSON.
 * @property {string[]} dirs   Folders that hold the scripts.
 *
 * @typedef {Object} Api      Names ready for the check.
 * @property {string} version Chosen package version.
 * @property {string} channel "Stable Beta" or "Stable".
 * @property {Map<string, Set<string>>} classes Class member names.
 * @property {Map<string, Set<string>>} enums   Enum member names.
 */

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'behavior_packs');
const CACHE_DIR = path.join(__dirname, 'bedrocknpm-data');
const LOCAL_DIR = path.join(ROOT, 'node_modules', '@minecraft', 'server');
const REGISTRY = 'https://registry.npmjs.org/@minecraft/server';
const PACKAGE_TGZ = 'https://registry.npmjs.org/@minecraft/server/-/server-';
const FETCH_TIMEOUT_MS = 20000;
const SKIP_NAMES = new Set(['node_modules', '.git']);

const STABLE_RE = /^\d+\.\d+\.\d+$/;
const STABLE_BETA_RE = /^\d+\.\d+\.\d+.*stable$/;

const HELP = [
   'Usage: node test/apicheck.js [options]',
   '',
   '  --stable      force the Stable build (default: Stable Beta, else Stable)',
   '  --refresh     ignore node_modules and download the type file again',
   '  --path=DIR    one folder to check (default: every behavior_packs/*/scripts)',
   '  --json        print JSON',
   '  --help        this text',
].join('\n');

const GAME_RULE_RE = /gameRules\s*\.\s*([A-Za-z_$][\w$]*)/g;
const ENUM_RE = /\b([A-Z][A-Za-z0-9_]*)\s*\.\s*([A-Za-z_$][\w$]*)\b/g;

/* ---------- arguments ---------- */

/**
 * Read the command line.
 * @param {string[]} argv
 * @returns {{help: boolean, options: Options, errors: string[]}}
 */
function parseArgs(argv) {
   const pathArg = argv.find((arg) => arg.startsWith('--path='));
   const rawPath = pathArg ? pathArg.slice('--path='.length) : '';
   /** @type {string[]} */
   const errors = [];
   if (pathArg && !rawPath) errors.push('--path needs a folder');

   return {
      help: argv.includes('--help'),
      errors,
      options: {
         stable: argv.includes('--stable'),
         refresh: argv.includes('--refresh'),
         json: argv.includes('--json'),
         dirs: rawPath ? [path.resolve(ROOT, rawPath)] : defaultDirs(),
      },
   };
}

/**
 * Every `behavior_packs/<pack>/scripts` folder of this world.
 * @returns {string[]}
 */
function defaultDirs() {
   let entries = [];
   try {
      entries = fs.readdirSync(PACKS_DIR, { withFileTypes: true });
   } catch {
      return [];
   }

   /** @type {string[]} */
   const found = [];
   for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(PACKS_DIR, entry.name, 'scripts');
      if (fs.existsSync(dir)) found.push(dir);
   }
   return found.sort();
}

/* ---------- version lookup ---------- */

/**
 * Pick the highest version that matches one rule.
 * @param {string[]} versions
 * @param {RegExp} rule
 * @returns {string|null}
 */
function highest(versions, rule) {
   const picked = versions.filter((version) => rule.test(version));
   return picked.length ? picked[picked.length - 1] : null;
}

/**
 * Ask the registry for the newest Stable Beta, else the newest Stable.
 * @param {boolean} forceStable
 * @returns {Promise<{version: string, channel: string}>}
 */
async function resolveVersion(forceStable) {
   const response = await fetchJson(REGISTRY);
   const versions = Object.keys(response.versions || {});
   if (!versions.length) throw new Error('registry returned no versions');

   if (!forceStable) {
      const beta = highest(versions, STABLE_BETA_RE);
      if (beta) return { version: beta, channel: 'Stable Beta' };
   }
   const stable = highest(versions, STABLE_RE);
   if (stable) return { version: stable, channel: 'Stable' };
   throw new Error('no Stable or Stable Beta version found');
}

/**
 * GET a URL as JSON, with a timeout.
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchJson(url) {
   return JSON.parse((await fetchBuffer(url)).toString('utf8'));
}

/**
 * GET a URL as bytes, with a timeout.
 * @param {string} url
 * @returns {Promise<Buffer>}
 */
async function fetchBuffer(url) {
   const controller = new AbortController();
   const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
   try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
      return Buffer.from(await response.arrayBuffer());
   } finally {
      clearTimeout(timer);
   }
}

/* ---------- type file ---------- */

/**
 * Read one file from a gzip tar archive.
 * @param {Buffer} gz  The .tgz bytes.
 * @param {string} wanted Entry name, for example "package/index.d.ts".
 * @returns {string}
 */
function readTarEntry(gz, wanted) {
   const tar = zlib.gunzipSync(gz);
   let offset = 0;
   while (offset + 512 <= tar.length) {
      const name = tar.toString('utf8', offset, offset + 100).replace(/\0.*$/, '');
      if (!name) break;
      const sizeText = tar.toString('utf8', offset + 124, offset + 136).replace(/[^0-7]/g, '');
      const size = sizeText ? parseInt(sizeText, 8) : 0;
      const start = offset + 512;
      if (name === wanted) return tar.toString('utf8', start, start + size);
      offset = start + Math.ceil(size / 512) * 512;
   }
   throw new Error('no ' + wanted + ' in the archive');
}

/**
 * Return the cached type file, or download it.
 * @param {string} version
 * @param {boolean} refresh
 * @returns {Promise<string>} The text of index.d.ts.
 */
async function loadTypes(version, refresh) {
   const file = path.join(CACHE_DIR, 'server-' + version + '.d.ts');
   if (!refresh && fs.existsSync(file)) return fs.readFileSync(file, 'utf8');

   const gz = await fetchBuffer(PACKAGE_TGZ + version + '.tgz');
   const text = readTarEntry(gz, 'package/index.d.ts');
   fs.mkdirSync(CACHE_DIR, { recursive: true });
   fs.writeFileSync(file, text);
   return text;
}

/**
 * The type file installed by `npm install`.
 * @returns {{version: string, text: string}|null}
 */
function localTypes() {
   const file = path.join(LOCAL_DIR, 'index.d.ts');
   if (!fs.existsSync(file)) return null;

   let version = '';
   try {
      version = JSON.parse(fs.readFileSync(path.join(LOCAL_DIR, 'package.json'), 'utf8')).version || '';
   } catch {
      version = '';
   }
   return { version: version || 'installed', text: fs.readFileSync(file, 'utf8') };
}

/**
 * Find the newest cached type file. Used when the network is down.
 * @returns {string|null}
 */
function cachedTypes() {
   let files = [];
   try {
      files = fs.readdirSync(CACHE_DIR);
   } catch {
      return null;
   }
   const picked = files.filter((file) => file.startsWith('server-') && file.endsWith('.d.ts')).sort().pop();
   if (!picked) return null;
   return path.join(CACHE_DIR, picked);
}

/* ---------- parsing ---------- */

/**
 * Lines of one `export class Name {` or `export enum Name {` block.
 * @param {string[]} lines
 * @param {string} kind  "class" or "enum"
 * @returns {Map<string, string[]>}
 */
function blocksOf(lines, kind) {
   /** @type {Map<string, string[]>} */
   const blocks = new Map();
   const start = new RegExp('^export ' + kind + ' ([A-Za-z_$][\\w$]*)[^\\{]*\\{');
   for (let index = 0; index < lines.length; index++) {
      const match = lines[index].match(start);
      if (!match) continue;

      const body = [];
      for (let inner = index + 1; inner < lines.length; inner++) {
         if (lines[inner] === '}') break;
         body.push(lines[inner]);
      }
      blocks.set(match[1], body);
   }
   return blocks;
}

/**
 * Property and method names inside a class body.
 * @param {string[]} body
 * @returns {Set<string>}
 */
function classMembers(body) {
   /** @type {Set<string>} */
   const names = new Set();
   for (const raw of body) {
      const line = raw.trim();
      if (!line || line.startsWith('*') || line.startsWith('/') || line.startsWith('//')) continue;
      if (line.startsWith('private') || line.startsWith('protected') || line.startsWith('constructor')) continue;

      const match = line.match(/^(?:static\s+)?(?:readonly\s+)?(?:get\s+|set\s+)?([A-Za-z_$][\w$]*)\s*[?(:<]/);
      if (match) names.add(match[1]);
   }
   return names;
}

/**
 * Member names inside an enum body.
 * @param {string[]} body
 * @returns {Set<string>}
 */
function enumMembers(body) {
   /** @type {Set<string>} */
   const names = new Set();
   for (const raw of body) {
      // Some members are quoted, for example `'void' = 'void'`.
      const match = raw.trim().match(/^(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))\s*=/);
      if (match) names.add(match[1] || match[2] || match[3]);
   }
   return names;
}

/**
 * Build the name sets from the type file text.
 * @param {string} text
 * @returns {{classes: Map<string, Set<string>>, enums: Map<string, Set<string>>}}
 */
function parseTypes(text) {
   const lines = text.split(/\r?\n/);
   /** @type {Map<string, Set<string>>} */
   const classes = new Map();
   /** @type {Map<string, Set<string>>} */
   const enums = new Map();

   for (const [name, body] of blocksOf(lines, 'class')) classes.set(name, classMembers(body));
   for (const [name, body] of blocksOf(lines, 'enum')) enums.set(name, enumMembers(body));

   return { classes, enums };
}

/* ---------- scripts ---------- */

/**
 * List every .js file under one folder.
 * @param {string} dir
 * @returns {string[]}
 */
function listScripts(dir) {
   /** @type {string[]} */
   const found = [];
   /** @type {string[]} */
   const queue = [dir];
   while (queue.length) {
      const current = queue.pop();
      let entries = [];
      try {
         entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
         continue;
      }
      for (const entry of entries) {
         if (SKIP_NAMES.has(entry.name) || entry.name.startsWith('.')) continue;
         const full = path.join(current, entry.name);
         if (entry.isDirectory()) queue.push(full);
         else if (entry.name.endsWith('.js')) found.push(full);
      }
   }
   return found.sort();
}

/**
 * Check one file and add every problem to `findings`.
 * @param {string} file
 * @param {Map<string, Set<string>>} classes
 * @param {Map<string, Set<string>>} enums
 * @param {Finding[]} findings
 * @returns {void}
 */
function checkFile(file, classes, enums, findings) {
   let text = '';
   try {
      text = fs.readFileSync(file, 'utf8');
   } catch {
      return;
   }

   const gameRules = classes.get('GameRules');
   const lines = text.split(/\r?\n/);
   for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      const raw = path.relative(ROOT, file).split(path.sep).join('/');
      const relative = raw.startsWith('..') ? file.split(path.sep).join('/') : raw;

      GAME_RULE_RE.lastIndex = 0;
      let match;
      while ((match = GAME_RULE_RE.exec(line)) !== null) {
         if (gameRules && gameRules.has(match[1])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'class GameRules has no property "' + match[1] + '"',
         });
      }

      ENUM_RE.lastIndex = 0;
      while ((match = ENUM_RE.exec(line)) !== null) {
         const members = enums.get(match[1]);
         if (!members || members.has(match[2])) continue;
         findings.push({
            file: relative,
            line: index + 1,
            text: match[0],
            reason: 'enum ' + match[1] + ' has no member "' + match[2] + '"',
         });
      }
   }
}

/* ---------- main ---------- */

/**
 * Run the check.
 * @returns {Promise<number>} process exit code
 */
async function main() {
   const { help, options, errors } = parseArgs(process.argv.slice(2));
   if (help) {
      console.log(HELP);
      return 0;
   }
   if (errors.length) {
      for (const message of errors) console.error(message);
      return 2;
   }
   if (!options.dirs.length) {
      console.error('No behavior_packs/*/scripts folder found under ' + PACKS_DIR);
      return 2;
   }
   for (const dir of options.dirs) {
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
         console.error('Not a folder: ' + dir);
         return 2;
      }
   }

   let version = '';
   let channel = '';
   let text = '';

   const local = options.refresh ? null : localTypes();
   const localIsBeta = !!local && STABLE_BETA_RE.test(local.version);
   const localFits = !!local && (!options.stable || !localIsBeta);

   if (local && localFits) {
      version = local.version;
      channel = localIsBeta ? 'Stable Beta' : 'Stable';
      text = local.text;
   } else {
      try {
         const picked = await resolveVersion(options.stable);
         version = picked.version;
         channel = picked.channel;
         text = await loadTypes(version, options.refresh);
      } catch (error) {
         const cached = cachedTypes();
         if (!cached) {
            console.error('Cannot read @minecraft/server types: ' + error.message);
            return 2;
         }
         version = path.basename(cached, '.d.ts').replace('server-', '');
         channel = 'cached';
         text = fs.readFileSync(cached, 'utf8');
         console.error('Network failed (' + error.message + '), using cached ' + version);
      }
   }

   const { classes, enums } = parseTypes(text);
   if (!classes.has('GameRules')) {
      console.error('GameRules not found in the type file for ' + version);
      return 2;
   }

   const files = options.dirs.flatMap((dir) => listScripts(dir));
   /** @type {Finding[]} */
   const findings = [];
   for (const file of files) checkFile(file, classes, enums, findings);

   if (options.json) {
      console.log(
         JSON.stringify(
            { version, channel, files: files.length, gameRules: classes.get('GameRules').size, enums: enums.size, findings },
            null,
            2,
         ),
      );
   } else {
      for (const finding of findings) {
         console.log(finding.file + ':' + finding.line + '  ' + finding.text + '  ->  ' + finding.reason);
      }
      console.log(
         'Checked ' + files.length + ' file(s) against @minecraft/server ' + version + ' (' + channel + '): ' +
            classes.get('GameRules').size + ' GameRules properties, ' + enums.size + ' enum(s).',
      );
      if (findings.length) console.log(findings.length + ' unknown name(s).');
      else console.log('OK: no unknown name.');
   }

   return findings.length ? 1 : 0;
}

main().then(
   (code) => process.exit(code),
   (error) => {
      console.error('Error: ' + (error && error.message ? error.message : error));
      process.exit(2);
   },
);
```

## Tool output

### node test/unit.js

```text
✔ getDimLocKey joins dimension and position with spaces and commas (3.0474ms)
✔ getBlockSafe returns the block of the dimension (1.1007ms)
✔ getBlockSafe returns undefined when the position is outside the world (0.9981ms)
✔ getDimension keeps one object per dimension (1.5652ms)
✔ getComponent asks the entity once, then keeps the result (0.3896ms)
✔ getComponent returns undefined for a missing entity (0.2333ms)
✔ a dynamic property is read once per tick (0.7307ms)
✔ setDynamicProperty writes and caches in the same tick (0.3053ms)
✔ getPlayers is stable inside one tick and refreshed after it (0.2742ms)
✔ getDefaultSpawnLocation is cached for the tick (0.2491ms)
✔ loadGlobal returns the saved value (4.4234ms)
✔ loadGlobal returns the fallback for broken JSON (0.5225ms)
✔ formatThaiDate uses the Thailand day (3.0233ms)
✔ thaiDateKey gives a dd/mm/yyyy key (0.3508ms)
✔ parseThaiDateKey reads the key back as UTC midnight (0.3577ms)
✔ formatThaiDateTime prints dd/mm/yyyy HH:nn (0.3285ms)
✔ formatItemName drops the namespace and title-cases every word (1.9233ms)
✔ getChestKey joins dimension and position, like the shop record (0.2661ms)
✔ findItemInContainer returns the item that fills a slot (0.5971ms)
✔ findItemInContainer returns null below the slot amount (1.6833ms)
✔ findItemInContainer adds up the same item in several slots (0.4163ms)
✔ findItemInContainer skips diamonds, the payment item (0.2453ms)
✔ plain and enchanted items of one type are counted as two groups (0.6108ms)
✔ removeItemsFromContainer takes items from the first slots first (0.2813ms)
✔ removeItemsFromContainer leaves other items alone (0.3168ms)
✔ a throwing handler does not stop the other handlers (1.9011ms)
✔ a cancelled event stops the handlers at once (0.253ms)
✔ pushJob adds jobs in order (1.2702ms)
✔ popJob fills the hole with the last job (0.2828ms)
✔ popJob on the last slot only shrinks the queue (0.2221ms)
✔ lastProcessedIndex can be read and moved (0.2275ms)
✔ pending keys are shared by every JobQueue (0.2547ms)
✔ player job count goes up and clears at one (0.2614ms)
✔ cleanupPlayerState drops count and last end time (0.237ms)
ℹ tests 34
ℹ suites 0
ℹ pass 34
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 385.8383
```

### node test/apicheck.js

```text
behavior_packs/SilentHill (Addon)/scripts/durability_manager.js:17  EntityDamageCause.suicide  ->  enum EntityDamageCause has no member "suicide"
behavior_packs/SilentHill (Addon)/scripts/durability_manager.js:247  ItemComponentTypes.Armor  ->  enum ItemComponentTypes has no member "Armor"
Checked 246 file(s) against @minecraft/server 2.13.0-beta.1.26.70-stable (Stable Beta): 38 GameRules properties, 75 enum(s).
2 unknown name(s).
```
