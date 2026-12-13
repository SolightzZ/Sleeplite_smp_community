import test from 'node:test';
import assert from 'node:assert/strict';
import { armorData } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_armorData.js';
test('armor table: known pieces have numeric armor/toughness; unknown undefined', () => {
  const keys = Object.keys(armorData);
  assert.ok(keys.length >= 20);
  for (const k of keys) {
    assert.match(k, /^minecraft:/);
    assert.equal(typeof armorData[k].armor, 'number');
    assert.equal(typeof armorData[k].toughness, 'number');
  }
  assert.ok(armorData['minecraft:diamond_chestplate'].armor >= armorData['minecraft:leather_chestplate'].armor);
  assert.equal(armorData['minecraft:stone'], undefined);
});
