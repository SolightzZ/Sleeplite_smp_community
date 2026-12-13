import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeItem } from '../../../../../mock/minecraft-server.js';
import { findNearbyItems, safeAddItem } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/core/container.js';
test('findNearbyItems queries item entities within radius 4', () => {
  const calls = [];
  const dim = { getEntities(opts) { calls.push(opts); return [{ id: 'd1' }]; } };
  const out = findNearbyItems(dim, { x: 1, y: 64, z: 1 });
  assert.equal(out.length, 1);
  assert.equal(calls[0].type, 'minecraft:item');
  assert.equal(calls[0].maxDistance, 4);
  assert.deepEqual(calls[0].location, { x: 1, y: 64, z: 1 });
});
test('safeAddItem adds when space, false when full or add throws', () => {
  const c = makeContainer(2);
  assert.equal(safeAddItem(c, makeItem('minecraft:stone')), true);
  assert.ok(c.getItem(0));
  const full = makeContainer(1);
  full.setItem(0, makeItem('minecraft:stone'));
  assert.equal(safeAddItem(full, makeItem('minecraft:dirt')), false);
  const boom = { emptySlotsCount: 1, addItem() { throw new Error('x'); } };
  assert.equal(safeAddItem(boom, makeItem('minecraft:dirt')), false);
});
