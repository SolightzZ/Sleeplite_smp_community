import test from 'node:test';
import assert from 'node:assert/strict';
import { ORE_DROP, ORE_XP, PICKAXE_BREAKS } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/veinMiner/data/ores.js';
test('tier sets widen wooden->netherite; drop/xp tables cover iron-tier ores', () => {
  assert.ok(PICKAXE_BREAKS['minecraft:wooden_pickaxe'].has('minecraft:coal_ore'));
  assert.ok(!PICKAXE_BREAKS['minecraft:wooden_pickaxe'].has('minecraft:iron_ore'));
  assert.ok(PICKAXE_BREAKS['minecraft:iron_pickaxe'].has('minecraft:diamond_ore'));
  // wooden set is a subset of stone set within this table for shared entries
  for (const ore of PICKAXE_BREAKS['minecraft:wooden_pickaxe']) assert.ok(PICKAXE_BREAKS['minecraft:stone_pickaxe'].has(ore));
  assert.equal(ORE_DROP['minecraft:coal_ore'], 'minecraft:coal');
  assert.equal(ORE_DROP['minecraft:iron_ore'], 'minecraft:raw_iron');
  assert.equal(ORE_DROP['minecraft:diamond_ore'], 'minecraft:diamond');
  assert.ok(Array.isArray(ORE_XP['minecraft:coal_ore']) && ORE_XP['minecraft:coal_ore'].length > 0);
  for (const [pick] of Object.entries(PICKAXE_BREAKS)) assert.match(pick, /_pickaxe$/);
});
