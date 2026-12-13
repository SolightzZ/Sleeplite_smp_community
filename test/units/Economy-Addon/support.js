// Simulation support for Economy-Addon tests.
// Builds a real chest block in the mock dimension, registers shop records
// through the real core/database.js, and resets world state between cases.

import { __test, makeBlock, makeDimension, makeItem, makePlayer, world } from '../mock/minecraft-server.js';

export function resetEconomy(t) {
   if (t?.mock?.method) t.mock.method(console, 'warn', () => {});
   __test.resetWorldState();
   // core/database.js caches on first _load(); a fresh process per file keeps
   // this safe. Dynamic properties are cleared by resetWorldState.
}

export function makeShopPlayer(t, name = 'Buyer', extra = {}) {
   return makePlayer({ id: 'eco-' + name, name, ...extra });
}

/** Create a chest block with a 27-slot inventory at a location in a dimension. */
export function makeChestBlock(dim, location, items = []) {
   const block = makeBlock({ typeId: 'minecraft:chest', location, dimension: dim, inventory: items, inventorySize: 27 });
   dim.setBlock(location, 'minecraft:chest');
   // dimension.getBlock returns the stored block (no inventory). Replace it
   // with our block that carries the container, keeping the same location.
   const stored = dim.getBlock(location);
   stored._container = block._container;
   stored.getComponent = block.getComponent;
   return stored;
}

export function shopRecord(overrides = {}) {
   return {
      name: { player: 'Owner', playId: 'owner-1' },
      itemId: 'minecraft:iron_ingot',
      pricePerSlot: 2,
      slotsPerDiamond: 3,
      loc: { dim: 'minecraft:overworld', x: 10, y: 64, z: 10 },
      createdAt: 1,
      ...overrides,
   };
}

export { __test, makeBlock, makeDimension, makeItem, makePlayer, world };
