import test from 'node:test';
import assert from 'node:assert/strict';
import { ItemCategories, RarityTiers } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/data/rarity.js';
test('rarity tiers: common 0, mid, rare 2, top 3; categories exact order', () => {
  assert.equal(RarityTiers['minecraft:dirt'], 0);
  assert.equal(RarityTiers['minecraft:iron_ingot'], 1);
  assert.equal(RarityTiers['minecraft:diamond'], 2);
  assert.equal(RarityTiers['minecraft:netherite_ingot'], 3);
  assert.equal(RarityTiers['minecraft:elytra'], 3);
  assert.deepEqual(ItemCategories, { weapon: 0, tool: 1, armor: 2, food: 3, block: 4, material: 5, misc: 6 });
  for (const v of Object.values(RarityTiers)) assert.ok([0, 1, 2, 3].includes(v));
});
