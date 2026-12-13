// Fake `@minecraft/server` for unit tests. The loader (test/units/hooks.mjs)
// maps the bare specifier to this file, so every script sees one shared stub.
//
// API values (enums, version) come from node_modules/@minecraft/server/
// index.d.ts only, via ./api-from-node-modules.js. The npm package ships
// types only (no runnable JS), so the mock implements the behaviour and
// takes every constant from that file. No hand-typed enum literals here.
//
// The scheduler is manual: tests call `__test.advanceTicks(n)` to run
// system.run* callbacks, and `__test.emit*` to fire world events.

import { loadServerEnums, loadServerVersion } from './api-from-node-modules.js';

const timers = new Map();
const startupSubscribers = [];

// Perf counters for __test.stats(). Real elapsed time (performance.now) and
// call counts only: this is Node time under mocks, not game TPS or CPU.
const perf = { ticks: 0, ms: 0, callbacks: 0, emits: 0, handlerCalls: 0 };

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
      perf.callbacks++;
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

function makeBlockInternal(location, typeId = 'minecraft:stone') {
   return {
      location,
      typeId,
      dimension: makeDimension('overworld'),
      permutation: { type: { id: typeId } },
      isAir: typeId === 'minecraft:air',
      isLiquid: false,
      isValid: true,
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

// A minecraft: dimension id argument of the real API, so a block's dimension
// is the same id the addon compares against ('minecraft:overworld').
function normalizeDimensionId(id) {
   if (!id) return 'minecraft:overworld';
   return id.startsWith('minecraft:') ? id : `minecraft:${id}`;
}

export function makeDimension(name) {
   const override = dimensionOverrides.get(name) ?? {};
   const dimensionId = normalizeDimensionId(name);
   return {
      id: dimensionId,
      commands: [],
      sounds: [],
      spawnedItems: [],
      spawnedEntities: [],
      heightRange: { min: -64, max: 320 },
      _biomeId: 'minecraft:plains',
      getBiome(_location) {
         return { id: this._biomeId };
      },
      runCommand(command) {
         this.commands.push(command);
         return { successCount: 1, command };
      },
      async runCommandAsync(command) {
         this.commands.push(command);
         return { successCount: 1, command };
      },
      spawnParticle() {},
      spawnEntity(typeId, location) {
         this.spawnedEntities.push({ typeId, location });
         return { typeId, location, dimension: this };
      },
      spawnItem(item, location) {
         this.spawnedItems.push({ item, location });
         return { item, location, dimension: this };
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
      _blocks: new Map(),
      setBlock(location, typeId) {
         const key = `${location.x},${location.y},${location.z}`;
         if (!typeId || typeId === 'minecraft:air') this._blocks.delete(key);
         else {
            const b = makeBlockInternal(location, typeId);
            b.dimension = this;
            const orig = b.setPermutation.bind(b);
            b.setPermutation = (perm) => { orig(perm); if (perm?.type?.id === 'minecraft:air') this._blocks.delete(key); };
            this._blocks.set(key, b);
         }
         return this.getBlock(location);
      },
      getBlock(location) {
         const key = `${location.x},${location.y},${location.z}`;
         const found = this._blocks.get(key);
         if (found) return found;
         const b = makeBlockInternal(location, 'minecraft:air');
         b.dimension = this;
         return b;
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
      const shortId = id.startsWith('minecraft:') ? id.slice('minecraft:'.length) : id;
      if (!known[shortId]) throw new Error(`Dimension ${id} not found`);
      // 'overworld' and 'minecraft:overworld' are the same dimension: one instance.
      let dimension = dimensionCache.get(shortId);
      if (!dimension) {
         dimension = makeDimension(shortId);
         dimensionCache.set(shortId, dimension);
      }
      return dimension;
   },
   setDifficulty() {},
   getDynamicProperty(key) {
      return dynamicProperties.get(key);
   },
   getDynamicPropertyIds() {
      return [...dynamicProperties.keys()];
   },
   getDynamicPropertyTotalByteCount() {
      let total = 0;
      for (const [k, v] of dynamicProperties) total += k.length + (typeof v === 'string' ? v.length : 8);
      return total;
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

// All enum values below are read from
// node_modules/@minecraft/server/index.d.ts (see api-from-node-modules.js).
// Changing the installed package changes the mock; nothing is typed by hand.
const SERVER_ENUMS = loadServerEnums();
export const GameMode = SERVER_ENUMS.GameMode;
export const Difficulty = SERVER_ENUMS.Difficulty;
export const InputPermissionCategory = SERVER_ENUMS.InputPermissionCategory;
export const CommandPermissionLevel = SERVER_ENUMS.CommandPermissionLevel;
export const CustomCommandStatus = SERVER_ENUMS.CustomCommandStatus;
export const DisplaySlotId = SERVER_ENUMS.DisplaySlotId;
export const ObjectiveSortOrder = SERVER_ENUMS.ObjectiveSortOrder;
export const EntityDamageCause = SERVER_ENUMS.EntityDamageCause;
export const EquipmentSlot = SERVER_ENUMS.EquipmentSlot;
export const ItemComponentTypes = SERVER_ENUMS.ItemComponentTypes;
export const BlockComponentTypes = SERVER_ENUMS.BlockComponentTypes;
export const EntityComponentTypes = SERVER_ENUMS.EntityComponentTypes;
export const HudVisibility = SERVER_ENUMS.HudVisibility;
export const HudElement = SERVER_ENUMS.HudElement;
export const CustomCommandParamType = SERVER_ENUMS.CustomCommandParamType;
export const EasingType = SERVER_ENUMS.EasingType;
export const PlayerWaypointsMode = SERVER_ENUMS.PlayerWaypointsMode;
export const __apiVersion = loadServerVersion();

// Minimal block id registry: common vanilla ids so VanillaItems/isVanillaBlock behave realistically.
const MOCK_BLOCK_IDS = ['minecraft:stone', 'minecraft:air', 'minecraft:dirt', 'minecraft:grass_block', 'minecraft:oak_log', 'minecraft:oak_planks', 'minecraft:bedrock', 'minecraft:sand', 'minecraft:gravel', 'minecraft:cobblestone', 'minecraft:glass', 'minecraft:obsidian', 'minecraft:diamond_block', 'minecraft:chest', 'minecraft:furnace', 'minecraft:water', 'minecraft:lava', 'minecraft:coal_ore', 'minecraft:iron_ore'];
export const BlockTypes = {
   getAll() {
      return MOCK_BLOCK_IDS.map((id) => ({ id }));
   },
   get(id) {
      return id ? { id } : undefined;
   },
};

export const EnchantmentTypes = {
   get(id) {
      return id ? new EnchantmentType(id) : undefined;
   },
};

// Only used with `instanceof` in the addons.
export class ItemEnchantableComponent {}

// Constructible like the real class: `new EnchantmentType('minecraft:efficiency')`.
export class EnchantmentType {
   constructor(id) {
      this.id = id;
   }
}

export const BlockPermutation = {
   resolve(id, states) {
      const permutation = {
         type: { id },
         _states: new Map(Object.entries(states ?? {})),
         getState(name) {
            return this._states.get(name);
         },
         withState(name, value) {
            const next = BlockPermutation.resolve(id);
            for (const [k, v] of permutation._states) next._states.set(k, v);
            next._states.set(name, value);
            next.type.id = id;
            return next;
         },
      };
      return permutation;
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

export class ItemStack {
   constructor(typeId, amount = 1) {
      this.typeId = typeId;
      this.amount = amount;
      this.maxAmount = 64;
      this.lore = [];
      this._components = new Map();
   }
   getComponent(typeId) {
      const lit = { enchantable: ItemComponentTypes.Enchantable, durability: ItemComponentTypes.Durability };
      return this._components.get(typeId) ?? (lit[typeId] ? this._components.get(lit[typeId]) : undefined);
   }
   setComponent(typeId, component) {
      this._components.set(typeId, component);
      return this;
   }
   clone() {
      const copy = new ItemStack(this.typeId, this.amount);
      copy.lore = this.lore.slice();
      copy._components = new Map(this._components);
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
   getTags() { return this._tags ?? []; }
   hasTag(tag) { return (this._tags ?? []).includes(tag); }
   hasComponent() { return false; }
   getNameTag() {
      return this.nameTag;
   }
   setNameTag(name) {
      this.nameTag = name;
      return this;
   }
   getCanDestroy() { return this._canDestroy ?? []; }
   setCanDestroy(list) { this._canDestroy = [...(list ?? [])]; return this; }
   getCanPlaceOn() { return this._canPlaceOn ?? []; }
   setCanPlaceOn(list) { this._canPlaceOn = [...(list ?? [])]; return this; }
}

// Container mock: fixed-size slots, `getItem` returns undefined for empty.
export function makeContainer(size = 36) {
   const slots = new Array(size).fill(undefined);
   return {
      size,
      get emptySlotsCount() {
         return slots.filter((s) => s === undefined).length;
      },
      getItem(slot) {
         return slots[slot];
      },
      setItem(slot, item) {
         slots[slot] = item;
      },
      addItem(item) {
         if (!item) return undefined;
         let remaining = item.amount ?? 1;
         const maxOf = (s) => s?.maxAmount ?? item.maxAmount ?? 64;
         // merge into existing stacks of same type
         for (let i = 0; i < slots.length && remaining > 0; i++) {
            const s = slots[i];
            if (s && s.typeId === item.typeId && s.amount < maxOf(s)) {
               const room = maxOf(s) - s.amount;
               const take = Math.min(room, remaining);
               s.amount += take;
               remaining -= take;
            }
         }
         // empty slots
         for (let i = 0; i < slots.length && remaining > 0; i++) {
            if (slots[i] === undefined) {
               const take = Math.min(remaining, item.maxAmount ?? 64);
               const placed = item.clone ? item.clone() : item;
               placed.amount = take;
               slots[i] = placed;
               remaining -= take;
            }
         }
         if (remaining <= 0) return undefined;
         const rem = item.clone ? item.clone() : item;
         rem.amount = remaining;
         return rem;
      },
      _slots: slots,
   };
}

function makeEnchantableComponent(enchantments = {}) {
   const map = new Map();
   for (const [name, level] of Object.entries(enchantments)) {
      map.set(name, { type: new EnchantmentType(name), level });
   }
   return {
      getEnchantment(name) {
         return map.get(name);
      },
      getEnchantments() {
         return [...map.values()];
      },
      hasEnchantment(name) {
         return map.has(name);
      },
      setEnchantment(name, level) {
         map.set(name, { type: new EnchantmentType(name), level });
      },
   };
}

function makeDurabilityComponent(maxDurability = 100, damage = 0) {
   return { maxDurability, damage };
}

export function makeItem(typeId, options = {}) {
   const item = new ItemStack(typeId, options.amount ?? 1);
   item.maxAmount = options.maxAmount ?? 64;
   if (options.enchantments) {
      const ench = makeEnchantableComponent(options.enchantments);
      item.setComponent(ItemComponentTypes.Enchantable, ench);
      item._components.set('enchantable', ench);
      item._components.set('minecraft:enchantable', ench);
   }
   if (options.maxDurability !== undefined || options.damage !== undefined) {
      const dur = makeDurabilityComponent(options.maxDurability ?? 100, options.damage ?? 0);
      item.setComponent(ItemComponentTypes.Durability, dur);
      item._components.set('durability', dur);
      item._components.set('minecraft:durability', dur);
   }
   if (options.lore) item.setLore(options.lore);
   return item;
}

// Player mock: records messages/effects/tags and fakes inventory+equipment.
export function makePlayer(options = {}) {
   const tags = new Set(options.tags ?? []);
   const dynamic = new Map(Object.entries(options.dynamicProperties ?? {}));
   const inventoryContainer = makeContainer(options.inventorySize ?? 36);
   if (options.inventory) {
      options.inventory.forEach((item, i) => inventoryContainer.setItem(i, item));
   }
   const equipmentSlots = new Map();
   const equippable = {
      getEquipment(slot) {
         return equipmentSlots.get(slot);
      },
      setEquipment(slot, item) {
         if (item === undefined) equipmentSlots.delete(slot);
         else equipmentSlots.set(slot, item);
         return this;
      },
      getEquipmentSlot(slot) {
         const item = equipmentSlots.get(slot);
         return item ? { getItem: () => item, setItem: (it) => equippable.setEquipment(slot, it) } : null;
      },
   };
   if (options.equipment) {
      for (const [slot, item] of Object.entries(options.equipment)) equippable.setEquipment(slot, item);
   }
      const dimension = options.dimension ?? makeDimension('minecraft:overworld');
   const player = {
      id: options.id ?? 'player-1',
      name: options.name ?? 'Steve',
      nameTag: options.name ?? 'Steve',
      typeId: 'minecraft:player',
      isValid: options.isValid ?? true,
      isSneaking: options.isSneaking ?? false,
      location: options.location ?? { x: 0, y: 64, z: 0 },
      dimension,
      selectedSlotIndex: options.selectedSlotIndex ?? 0,
      messages: [],
      effects: [],
      commands: [],
      teleports: [],
      _dynamic: dynamic,
      _tags: tags,
      getTags() {
         return [...tags];
      },
      hasTag(tag) {
         return tags.has(tag);
      },
      addTag(tag) {
         tags.add(tag);
      },
      removeTag(tag) {
         tags.delete(tag);
      },
      sendMessage(message) {
         this.messages.push(message);
      },
      addEffect(effectType, duration, options2) {
         this.effects.push({ effectType, duration, options: options2 });
      },
      removeEffect(effectType) {
         this.effects = this.effects.filter((e) => e.effectType !== effectType);
      },
      getEffect(effectType) {
         return this.effects.find((e) => e.effectType === (effectType?.typeId ?? effectType));
      },
      hasEffect(effectType) {
         return this.effects.some((e) => e.effectType === (effectType?.typeId ?? effectType));
      },
      applyDamage(amount, options2) {
         this.damageTaken = (this.damageTaken ?? 0) + amount;
         this.lastDamageOptions = options2;
      },
      addExperience(amount) {
         this.experience = (this.experience ?? 0) + amount;
      },
      teleport(location, options2) {
         this.teleports.push({ location, options: options2 });
         this.location = location;
      },
      runCommand(command) {
         this.commands.push(command);
         return { successCount: 1 };
      },
      getGameMode() { return this._gameMode ?? 'survival'; },
      _gameMode: options.gameMode,
      getRotation() {
         return options.rotation ?? { x: 0, y: 0 };
      },
      getViewDirection() {
         return options.viewDirection ?? { x: 0, y: 0, z: 1 };
      },
      getBlockFromViewDirection() {
         return options.blockFromView ?? { block: undefined, face: undefined };
      },
      isJumping: false,
      isGliding: false,
      isFlying: false,
      isInWater: false,
      onScreenDisplay: {
         calls: [],
         setTitle(title, options2) {
            this.calls.push({ fn: 'setTitle', title, options: options2 });
         },
         setActionBar(text, options2) {
            this.calls.push({ fn: 'setActionBar', text, options: options2 });
         },
         setHudVisibility(...args) {
            this.calls.push({ fn: 'setHudVisibility', args });
         },
      },
      camera: {
         calls: [],
         setCameraEaseOptions(opts) { this.calls.push({ fn: 'setCameraEaseOptions', opts }); },
         setCameraLocation(opts) { this.calls.push({ fn: 'setCameraLocation', opts }); },
         setCamera(preset, opts) { this.calls.push({ fn: 'setCamera', preset, opts }); },
         setFov(opts) { this.calls.push({ fn: 'setFov', opts }); },
         clear() { this.calls.push({ fn: 'clear' }); },
      },
      getComponent(typeId) {
         if (typeId === EntityComponentTypes.Inventory || typeId === 'inventory' || typeId === 'minecraft:inventory') return { container: inventoryContainer };
         if (typeId === EntityComponentTypes.Equippable || typeId === 'equippable' || typeId === 'minecraft:equippable') return equippable;
         return undefined;
      },
      getDynamicProperty(key) {
         return dynamic.get(key);
      },
      setDynamicProperty(key, value) {
         if (value === undefined) dynamic.delete(key);
         else dynamic.set(key, value);
      },
      kill() {
         this.isValid = false;
      },
      remove() {
         this.isValid = false;
      },
      getVelocity() {
         return { x: 0, y: 0, z: 0 };
      },
      applyImpulse() {},
      playSound() {},
      scoreboardIdentity: undefined,
   };
   player._inventory = inventoryContainer;
   player._equipmentSlots = equipmentSlots;
   player._equippable = equippable;
   return player;
}

export function makeEntity(options = {}) {
   return {
      id: options.id ?? 'entity-1',
      typeId: options.typeId ?? 'minecraft:zombie',
      isValid: options.isValid ?? true,
      location: options.location ?? { x: 0, y: 64, z: 0 },
      dimension: options.dimension ?? makeDimension('minecraft:overworld'),
      nameTag: options.nameTag,
      getComponent() {
         return undefined;
      },
      _tags: new Set(options.tags ?? []),
      hasTag(tag) { return this._tags.has(tag); },
      addTag(tag) { this._tags.add(tag); return true; },
      remove() {
         this.isValid = false;
      },
      kill() {},
      teleport(location) {
         this.location = location;
      },
   };
}

export function makeBlock(options = {}) {
   const typeId = options.typeId ?? 'minecraft:stone';
   const container = options.inventory ? makeContainer(options.inventorySize ?? 27) : null;
   if (container && options.inventory) options.inventory.forEach((item, i) => container.setItem(i, item));
   const block = {
      typeId,
      location: options.location ?? { x: 0, y: 64, z: 0 },
      dimension: options.dimension ?? makeDimension('minecraft:overworld'),
      permutation: {
         type: { id: typeId },
         _states: new Map(Object.entries(options.states ?? {})),
         getState(name) {
            return this._states.get(name);
         },
         withState(name, value) {
            const next = { type: { id: typeId }, _states: new Map(this._states) };
            next._states.set(name, value);
            next.getState = (n) => next._states.get(n);
            next.withState = (n, v) => {
               const m = new Map(next._states); m.set(n, v);
               const p = { type: { id: typeId }, _states: m };
               p.getState = (k) => m.get(k);
               p.withState = (nn, vv) => { const mm = new Map(m); mm.set(nn, vv); const pp = { type: { id: typeId }, _states: mm }; pp.getState = (k) => mm.get(k); pp.withState = () => pp; return pp; };
               return p;
            };
            return next;
         },
      },
      isAir: typeId === 'minecraft:air',
      isLiquid: options.isLiquid ?? false,
      isValid: options.isValid ?? true,
      setType(newTypeId) {
         this.typeId = newTypeId;
         this.permutation.type.id = newTypeId;
      },
      setPermutation(permutation) {
         this.permutation = permutation;
         this.typeId = permutation?.type?.id ?? this.typeId;
      },
      getComponent(typeId2) {
         if ((typeId2 === BlockComponentTypes.Inventory || typeId2 === 'inventory' || typeId2 === 'minecraft:inventory') && container) return { container };
         return undefined;
      },
      matches(type) {
         return this.typeId === type;
      },
   };
   Object.defineProperty(block, '_container', { value: container, writable: true });
   return block;
}

// Test-only controls. Import this object from './mock/minecraft-server.js'
// (same module instance the scripts get).
export const __test = {
   advanceTicks(count = 1) {
      const started = performance.now();
      for (let i = 0; i < count; i++) {
         currentTick++;
         runDueTimers();
      }
      perf.ticks += count;
      perf.ms += performance.now() - started;
   },
   // Snapshot of real Node time and mock call counts since the last reset.
   // Not game TPS/CPU: it only shows how much work the mocks did.
   stats() {
      return {
         players: worldPlayers.length,
         ticks: perf.ticks,
         msTotal: Math.round(perf.ms * 100) / 100,
         msPerTick: perf.ticks ? Math.round((perf.ms / perf.ticks) * 100) / 100 : 0,
         callbacks: perf.callbacks,
         emits: perf.emits,
         handlerCalls: perf.handlerCalls,
         pendingTimers: timers.size,
         listeners: this.totalListeners(),
      };
   },
   resetStats() {
      perf.ticks = 0;
      perf.ms = 0;
      perf.callbacks = 0;
      perf.emits = 0;
      perf.handlerCalls = 0;
   },
   get pendingTimers() {
      return timers.size;
   },
   listeners(kind, name) {
      return eventSignals[kind]?.get(name)?.handlers.length ?? 0;
   },
   totalListeners() {
      let total = 0;
      for (const kind of Object.keys(eventSignals)) {
         for (const signal of eventSignals[kind].values()) total += signal.handlers.length;
      }
      return total;
   },
   emit(kind, name, payload) {
      perf.emits++;
      const signal = eventSignals[kind]?.get(name);
      if (!signal) return 0;
      const handlers = signal.handlers.slice();
      for (let i = 0; i < handlers.length; i++) handlers[i](payload);
      perf.handlerCalls += handlers.length;
      return handlers.length;
   },
   emitWorld(name, payload) {
      return this.emit('afterEvents', name, payload) + this.emit('beforeEvents', name, payload);
   },
   reset() {
      this.resetStats();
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
   // Soft reset for simulation tests that import the real addon once and then
   // fire many events: clears world/player state and pending one-shot timers
   // but KEEPS event listeners, startup subscribers and repeating intervals,
   // because the addon registered them at import time. The tick is left
   // monotonic so due repeating timers stay due in order.
   resetWorldState() {
      for (const [id, timer] of timers) {
         if (!timer.interval) timers.delete(id);
      }
      dimensionError = null;
      // Keep one dimension object per id (add-on module caches hold the
      // object); clear its contents instead of dropping the instance.
      for (const dim of dimensionCache.values()) {
         dim._blocks?.clear();
         dim.commands.length = 0;
         dim.sounds.length = 0;
         dim.spawnedItems.length = 0;
         dim.spawnedEntities.length = 0;
      }
      dimensionOverrides.clear();
      Object.assign(gameRuleValues, defaultGameRules);
      for (const key of GAME_RULE_KEYS) {
         if (!(key in defaultGameRules)) delete gameRuleValues[key];
      }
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
