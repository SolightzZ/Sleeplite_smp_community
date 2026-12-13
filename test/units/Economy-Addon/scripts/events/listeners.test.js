import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeContainer, makeItem, makePlayer, world } from '../../../mock/minecraft-server.js';
import * as uiMock from '../../../mock/minecraft-server-ui.js';
import { addChest } from '../../../../../behavior_packs/Economy-Addon/scripts/core/database.js';
import { hasActiveSnapshot, setSnapshot } from '../../../../../behavior_packs/Economy-Addon/scripts/core/state.js';

async function flush(n = 40) {
   for (let i = 0; i < n; i++) await Promise.resolve();
}

function setup(t) {
   t.mock.method(console, 'warn', () => {});
   __test.resetWorldState();
   __test.advanceTicks(1);
   uiMock.__test.reset();
}

// Chest in the dimension instance that world.getDimension() returns:
// Economy cache.getDimension() goes through world.getDimension(), so shop
// lookups (protection.js -> database.js) must find the block there.
function chestAt(x, y, z, items = []) {
   const dim = world.getDimension('minecraft:overworld');
   const block = dim.setBlock({ x, y, z }, 'minecraft:chest');
   const inv = makeContainer(27);
   items.forEach((it, i) => inv.setItem(i, it));
   block._container = inv;
   const orig = block.getComponent;
   block.getComponent = (typeId) => {
      if (typeId === 'inventory' || typeId === 'minecraft:inventory') return { container: inv };
      return orig?.(typeId);
   };
   block.dimension = dim;
   return { block, inv };
}

function shopAt(x, y, z, overrides = {}) {
   addChest('k1', {
      name: { player: 'Owner' },
      itemId: 'minecraft:iron_ingot',
      pricePerSlot: 1,
      slotsPerDiamond: 3,
      loc: { dim: 'minecraft:overworld', x, y, z },
      ...overrides,
   });
}

// The unit under test. Import listeners.js directly (not main.js) so these
// cases prove the protections registered by this file itself.
import '../../../../../behavior_packs/Economy-Addon/scripts/events/listeners.js';

test('listeners: startup event registers the shop and shopadmin commands', () => {
   setup({ mock: { method: () => {} } });
   const names = [];
   __test.emitStartup({
      customCommandRegistry: {
         registerCommand(def) {
            names.push(def.name);
         },
      },
   });
   assert.deepEqual(names.sort(), ['addon:shop', 'addon:shopadmin']);
});

test('listeners: explosion removes only protected shop chests from impactedBlocks', () => {
   setup({ mock: { method: () => {} } });
   const { block } = chestAt(20, 64, 20);
   shopAt(20, 64, 20);
   const dim = world.getDimension('minecraft:overworld');
   const stone = dim.setBlock({ x: 21, y: 64, z: 20 }, 'minecraft:stone');
   const plainChest = dim.setBlock({ x: 22, y: 64, z: 20 }, 'minecraft:chest');

   const ev = { impactedBlocks: [block, stone, plainChest] };
   __test.emit('beforeEvents', 'explosion', ev);
   assert.deepEqual(
      ev.impactedBlocks.map((b) => b.typeId),
      ['minecraft:stone', 'minecraft:chest'],
   );
   assert.equal(ev.impactedBlocks[1], plainChest);

   // No protected chest in the list: the handler leaves the array untouched.
   const clean = { impactedBlocks: [plainChest] };
   __test.emit('beforeEvents', 'explosion', clean);
   assert.equal(clean.impactedBlocks[0], plainChest);

   // Missing impactedBlocks is treated as an empty list.
   const empty = {};
   __test.emit('beforeEvents', 'explosion', empty);
   assert.equal(empty.impactedBlocks, undefined);
});

test('listeners: breaking a protected shop chest is cancelled, other blocks are not', () => {
   setup({ mock: { method: () => {} } });
   const { block } = chestAt(20, 64, 20);
   shopAt(20, 64, 20);
   const dim = world.getDimension('minecraft:overworld');
   const stone = dim.setBlock({ x: 21, y: 64, z: 20 }, 'minecraft:stone');
   const plainChest = dim.setBlock({ x: 22, y: 64, z: 20 }, 'minecraft:chest');

   const shopEv = { block, cancel: false };
   __test.emit('beforeEvents', 'playerBreakBlock', shopEv);
   assert.equal(shopEv.cancel, true);

   const stoneEv = { block: stone, cancel: false };
   __test.emit('beforeEvents', 'playerBreakBlock', stoneEv);
   assert.equal(stoneEv.cancel, false);

   const plainEv = { block: plainChest, cancel: false };
   __test.emit('beforeEvents', 'playerBreakBlock', plainEv);
   assert.equal(plainEv.cancel, false);
});

test('listeners: owner interacts normally; a stranger is cancelled and gets the buy form', async () => {
   setup({ mock: { method: () => {} } });
   const { block } = chestAt(20, 64, 20, [makeItem('minecraft:iron_ingot', { amount: 64 })]);
   shopAt(20, 64, 20);

   const owner = makePlayer({ id: 'e1', name: 'Owner' });
   const ownerEv = { player: owner, block, cancel: false };
   __test.emit('beforeEvents', 'playerInteractWithBlock', ownerEv);
   assert.equal(ownerEv.cancel, false);
   __test.advanceTicks(2);
   await flush();
   assert.equal(uiMock.__test.shown.length, 0);

   const stranger = makePlayer({ id: 'e2', name: 'Stranger' });
   const strangerEv = { player: stranger, block, cancel: false };
   __test.emit('beforeEvents', 'playerInteractWithBlock', strangerEv);
   assert.equal(strangerEv.cancel, true);

   // startBuy runs on the next tick (system.run + pcheck in listeners.js)
   // and shows the buy modal for the shop chest.
   __test.advanceTicks(2);
   await flush();
   assert.equal(uiMock.__test.shown.length, 1);
   assert.equal(uiMock.__test.shown[0].kind, 'modal');
});

test('listeners: a stranger with an invalid player entity gets no buy form', async () => {
   setup({ mock: { method: () => {} } });
   const { block } = chestAt(20, 64, 20, [makeItem('minecraft:iron_ingot', { amount: 64 })]);
   shopAt(20, 64, 20);

   const gone = makePlayer({ id: 'e3', name: 'Gone', isValid: false });
   const ev = { player: gone, block, cancel: false };
   __test.emit('beforeEvents', 'playerInteractWithBlock', ev);
   assert.equal(ev.cancel, true);

   __test.advanceTicks(2);
   await flush();
   assert.equal(uiMock.__test.shown.length, 0);
});

test('listeners: break and interact on a non-chest block are ignored', () => {
   setup({ mock: { method: () => {} } });
   const dim = world.getDimension('minecraft:overworld');
   const stone = dim.setBlock({ x: 21, y: 64, z: 20 }, 'minecraft:stone');
   shopAt(21, 64, 20);

   const breakEv = { block: stone, cancel: false };
   __test.emit('beforeEvents', 'playerBreakBlock', breakEv);
   assert.equal(breakEv.cancel, false);

   const stranger = makePlayer({ id: 'e4', name: 'Stranger' });
   const interactEv = { player: stranger, block: stone, cancel: false };
   __test.emit('beforeEvents', 'playerInteractWithBlock', interactEv);
   assert.equal(interactEv.cancel, false);
});

test('listeners: player leaving removes the saved snapshot', () => {
   setup({ mock: { method: () => {} } });
   setSnapshot('leaver', { key: 'k1' }, [], null);
   assert.equal(hasActiveSnapshot('leaver'), true);

   __test.emit('afterEvents', 'playerLeave', { playerId: 'leaver' });
   assert.equal(hasActiveSnapshot('leaver'), false);

   // Unknown player: no throw, nothing changes.
   __test.emit('afterEvents', 'playerLeave', { playerId: 'nobody' });
   assert.equal(hasActiveSnapshot('nobody'), false);
});

test('listeners: a protection lookup that throws is caught and logged, cancel stays unset', () => {
   setup({ mock: { method: () => {} } });
   const warns = [];
   const origWarn = console.warn;
   console.warn = (...args) => warns.push(args.join(' '));
   try {
      const bad = {
         typeId: 'minecraft:chest',
         location: { x: 30, y: 64, z: 30 },
         get dimension() {
            throw new Error('dimension gone');
         },
      };

      const breakEv = { block: bad, cancel: false };
      __test.emit('beforeEvents', 'playerBreakBlock', breakEv);
      assert.equal(breakEv.cancel, false);

      const stranger = makePlayer({ id: 'e5', name: 'Stranger' });
      const interactEv = { player: stranger, block: bad, cancel: false };
      __test.emit('beforeEvents', 'playerInteractWithBlock', interactEv);
      assert.equal(interactEv.cancel, false);
   } finally {
      console.warn = origWarn;
   }
   assert.ok(warns.some((w) => String(w).includes('[Economy][BreakProtect]')));
   assert.ok(warns.some((w) => String(w).includes('[Economy][InteractShop]')));
});
