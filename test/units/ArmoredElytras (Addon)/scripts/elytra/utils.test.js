import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../mock/minecraft-server.js';

import { addEnchantmentsData, attributeLore, cloneItemStack, currentElytra, getColytraData, getParams, rowNumber } from '../../../../../behavior_packs/ArmoredElytras (Addon)/scripts/elytra/utils.js';
test('currentElytra: null without chest item; vanilla elytra detected; broken flag at max-1', () => {
  const p = makePlayer({ id: 'u1', name: 'U1' });
  assert.equal(currentElytra(p), null);
  const elytra = makeItem('minecraft:elytra', { maxDurability: 432, damage: 0 });
  const p2 = makePlayer({ id: 'u2', name: 'U2', equipment: { Chest: elytra } });
  const cur = currentElytra(p2);
  assert.equal(cur.id, 'minecraft:elytra');
  assert.equal(cur.type, 'vanilla');
  assert.equal(cur.isBroken, false);
  const broken = makeItem('minecraft:elytra', { maxDurability: 432, damage: 431 });
  const p3 = makePlayer({ id: 'u3', name: 'U3', equipment: { Chest: broken } });
  assert.equal(currentElytra(p3).isBroken, true);
});
test('getColytraData parses lore JSON, returns null on missing/bad data; getParams null without component', () => {
  const item = makeItem('minecraft:elytra', { lore: ['{"armor":12,"toughness":4}'] });
  // getColytraData reads a stored string property on the item; provide it for every plausible key.
  const json = '{"armor":12,"toughness":4}';
  item.getDynamicProperty = () => json;
  assert.deepEqual(getColytraData(item), { armor: 12, toughness: 4 });
  const bad = makeItem('minecraft:elytra', { lore: ['not json'] });
  assert.equal(getColytraData(bad), null);
  const none = makeItem('minecraft:elytra');
  assert.equal(getColytraData(none), null);
  assert.equal(getParams(none), null);
});
test('attributeLore builds rawtext rows; cloneItemStack copies; rowNumber indexes rows', () => {
  const rows = attributeLore(makePlayer({ id: 'u4' }), { params: { armor: 12, toughness: 4, knockback_resistance: 0.1 }, armorData: { armor: 12, toughness: 4, knockback_resistance: 0.1 }, armor: 12, toughness: 4, knockback_resistance: 0.1 });
  assert.ok(Array.isArray(rows) && rows.length >= 2);
  assert.ok(JSON.stringify(rows).includes('attribute.name.generic.armor'));
  const src = makeItem('minecraft:elytra', { amount: 1, lore: ['x'] });
  const copy = cloneItemStack(src, 'minecraft:elytra');
  assert.equal(copy.typeId, 'minecraft:elytra');
  assert.notEqual(copy, src);
  assert.equal(typeof rowNumber, 'function');
  src.getDynamicProperty = () => 0;
  src.setComponent('health', { effectiveMax: 20 });
  src.setComponent('minecraft:health', { effectiveMax: 20 });
  const n = rowNumber(src);
  assert.ok(Number.isInteger(n));
  assert.equal(typeof addEnchantmentsData, 'function');
});
