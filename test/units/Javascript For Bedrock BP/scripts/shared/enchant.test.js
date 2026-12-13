// Behavioral test for shared/enchant.js. Run with: node test/unit.js enchant.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { getEnchantData, getEnchantLevel } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/enchant.js';
import { makeItem } from '../../../../../test/units/mock/minecraft-server.js';

test('item without enchantable component gives zero data', () => {
   const it = makeItem('minecraft:stick');
   assert.deepEqual(getEnchantData(it), { fortune: 0, silk: false, unbreaking: 0 });
   assert.equal(getEnchantLevel(it, 'fortune'), 0);
});

test('fortune/silk/unbreaking are read from the component', () => {
   const it = makeItem('minecraft:diamond_pickaxe', {
      enchantments: { fortune: 3, silk_touch: 1, unbreaking: 2 },
   });
   assert.deepEqual(getEnchantData(it), { fortune: 3, silk: true, unbreaking: 2 });
   assert.equal(getEnchantLevel(it, 'fortune'), 3);
   assert.equal(getEnchantLevel(it, 'efficiency'), 0);
});

test('fortune without silk_touch gives silk:false', () => {
   const it = makeItem('minecraft:diamond_pickaxe', { enchantments: { fortune: 1 } });
   assert.deepEqual(getEnchantData(it), { fortune: 1, silk: false, unbreaking: 0 });
});
