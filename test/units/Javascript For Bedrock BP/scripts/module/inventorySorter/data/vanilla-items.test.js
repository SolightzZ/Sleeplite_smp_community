import test from 'node:test';
import assert from 'node:assert/strict';
import { VanillaItemData } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/data/vanilla-items.js';
test('every entry has cat/grp/tier/r numbers; known entries exact', () => {
  const keys = Object.keys(VanillaItemData);
  assert.ok(keys.length > 1000);
  for (const k of keys) {
    const d = VanillaItemData[k];
    assert.equal(typeof d.cat, 'number', k);
    assert.equal(typeof d.grp, 'number', k);
    assert.equal(typeof d.tier, 'number', k);
    assert.equal(typeof d.r, 'number', k);
  }
  assert.deepEqual(VanillaItemData['minecraft:andesite'], { cat: 4, grp: 1, tier: 7, r: 0 });
  assert.deepEqual(VanillaItemData['minecraft:apple'], { cat: 3, grp: 99, tier: 99, r: 5 });
});
test('every entry values stay in the ranges compareItemsByMode expects', () => {
  const cats = new Set([0, 1, 2, 3, 4, 5, 6]);
  const grps = new Set([0, 1, 2, 99]);
  const tiers = new Set([2, 3, 4, 5, 6, 7, 8, 9, 99]);
  for (const [k, d] of Object.entries(VanillaItemData)) {
    assert.ok(cats.has(d.cat), k + ' cat=' + d.cat);
    assert.ok(grps.has(d.grp), k + ' grp=' + d.grp);
    assert.ok(tiers.has(d.tier), k + ' tier=' + d.tier);
    assert.ok((d.r >= 0 && d.r <= 9) || d.r === 99, k + ' r=' + d.r);
    assert.ok(k.startsWith('minecraft:'), k);
  }
});
