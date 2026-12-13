import test from 'node:test';
import assert from 'node:assert/strict';
import { EntityComponentTypes } from '../../../../../mock/minecraft-server.js';
import { __test } from '../../../../../mock/minecraft-server.js';
import { makeContainer, makeItem, makePlayer, world } from '../../../../../mock/minecraft-server.js';
import { gravestone_main } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/events.js';
function dropItem(typeId, amount = 1) {
  return {
    isValid: true, removed: false,
    getComponent(tc) { return tc === EntityComponentTypes.Item ? { itemStack: makeItem(typeId, { amount }) } : undefined; },
    remove() { this.removed = true; this.isValid = false; },
  };
}
test('death spawns gravestone below player, stores nearby drops, removes them, sets nametag', () => {
  const dim = world.getDimension('overworld');
  const graveContainer = makeContainer(27);
  const grave = { nameTag: null, getComponent(tc) { return tc === 'minecraft:inventory' ? { container: graveContainer } : undefined; } };
  const spawned = [];
  dim.spawnEntity = (typeId, loc) => { spawned.push({ typeId, loc }); return grave; };
  const d1 = dropItem('minecraft:stone', 3);
  const d2 = dropItem('minecraft:apple', 1);
  dim.getEntities = () => [d1, d2];
  const dead = makePlayer({ id: 'gs1', name: 'Steve', nameTag: 'Steve', location: { x: 5.7, y: 64.2, z: -2.3 }, dimension: dim });
  gravestone_main({ deadEntity: dead });
  assert.deepEqual(spawned, [{ typeId: 'addon:gravestone_storage', loc: { x: 4.5, y: 65, z: -3.5 } }]);
  assert.match(grave.nameTag, /Steve/);
  assert.equal(graveContainer.getItem(0).typeId, 'minecraft:stone');
  assert.equal(graveContainer.getItem(0).amount, 3);
  assert.equal(graveContainer.getItem(1).typeId, 'minecraft:apple');
  assert.equal(d1.removed, true);
  assert.equal(d2.removed, true);
});
test('no nearby items or non-player dead entity: nothing spawns', () => {
  const dim = world.getDimension('overworld');
  dim.getEntities = () => [];
  let spawned = 0;
  dim.spawnEntity = () => { spawned++; return { getComponent: () => undefined }; };
  const dead = makePlayer({ id: 'gs2', location: { x: 0, y: 64, z: 0 }, dimension: dim });
  gravestone_main({ deadEntity: dead });
  assert.equal(spawned, 0);
  gravestone_main({ deadEntity: { typeId: 'minecraft:zombie', isValid: true, dimension: dim, location: { x: 0, y: 64, z: 0 } } });
  assert.equal(spawned, 0);
  gravestone_main({ deadEntity: null });
});
test('below minY in overworld uses baseY -55; drops with no itemstack skipped', () => {
  const dim = world.getDimension('overworld');
  const graveContainer = makeContainer(27);
  const grave = { nameTag: null, getComponent: () => ({ container: graveContainer }) };
  const spawned = [];
  dim.spawnEntity = (t, loc) => { spawned.push(loc); return grave; };
  const good = dropItem('minecraft:dirt');
  const bad = { isValid: true, getComponent: () => undefined, remove() { this.removed = true; } };
  dim.getEntities = () => [bad, good];
  const dead = makePlayer({ id: 'gs3', name: 'Alex', location: { x: 0, y: -70, z: 0 }, dimension: dim });
  gravestone_main({ deadEntity: dead });
  assert.equal(spawned[0].y, -55);
  assert.equal(graveContainer.getItem(0).typeId, 'minecraft:dirt');
  assert.equal(bad.removed, undefined);
});
