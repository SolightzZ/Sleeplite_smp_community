import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../../mock/minecraft-server.js';

import { ARMOR_ENCHANT_LORE, ELYTRA_ENCHANTS } from '../../../../../behavior_packs/ArmoredElytras (Addon)/scripts/elytra/consts.js';
test('consts: lore map keys and elytra enchant set', () => {
  assert.equal(ARMOR_ENCHANT_LORE.get('protection'), 'enchantment.protect.all');
  assert.equal(ARMOR_ENCHANT_LORE.get('thorns'), 'enchantment.thorns');
  assert.equal(ARMOR_ENCHANT_LORE.size, 5);
  assert.ok(ELYTRA_ENCHANTS.has('mending'));
  assert.ok(ELYTRA_ENCHANTS.has('unbreaking'));
  assert.equal(ELYTRA_ENCHANTS.has('protection'), false);
});
