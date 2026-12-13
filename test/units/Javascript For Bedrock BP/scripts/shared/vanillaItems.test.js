import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockTypes } from '../../../mock/minecraft-server.js';
import { VanillaItems } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/vanillaItems.js';
test('isValidBlock: known ids true (with/without namespace), unknown/invalid false; class cannot be constructed', () => {
  const all = BlockTypes.getAll(); // first isValidBlock call below builds the lazy cache
  assert.ok(all.length > 0);
  const first = all[0].id;
  assert.equal(VanillaItems.isValidBlock(first), true);
  assert.equal(VanillaItems.isValidBlock(first.replace('minecraft:', '')), true);
  assert.equal(VanillaItems.isValidBlock('minecraft:not_a_real_block_xyz'), false);
  assert.equal(VanillaItems.isValidBlock(''), false);
  assert.equal(VanillaItems.isValidBlock(null), false);
  assert.equal(VanillaItems.isValidBlock(42), false);
  assert.throws(() => new VanillaItems());
});
