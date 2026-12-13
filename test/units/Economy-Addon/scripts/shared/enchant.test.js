import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem } from '../../../mock/minecraft-server.js';

import { getEnchantData, getEnchantLevel } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/enchant.js';
test('enchant helpers read fortune/silk/unbreaking; missing component gives zeros', () => {
  const item = makeItem('minecraft:diamond_pickaxe', { enchantments: { fortune: 3, silk_touch: 1, unbreaking: 2 } });
  assert.deepEqual(getEnchantData(item), { fortune: 3, silk: true, unbreaking: 2 });
  assert.equal(getEnchantLevel(item, 'fortune'), 3);
  assert.equal(getEnchantLevel(item, 'efficiency'), 0);
  const plain = makeItem('minecraft:stick');
  assert.deepEqual(getEnchantData(plain), { fortune: 0, silk: false, unbreaking: 0 });
});
