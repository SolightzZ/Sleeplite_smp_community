import test from 'node:test';
import assert from 'node:assert/strict';
import { LOG_TO_LEAF } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/data/trees.js';
test('11 log->leaf pairs incl. stems; unknown undefined', () => {
  assert.equal(LOG_TO_LEAF.size, 11);
  assert.equal(LOG_TO_LEAF.get('minecraft:oak_log'), 'minecraft:oak_leaves');
  assert.equal(LOG_TO_LEAF.get('minecraft:dark_oak_log'), 'minecraft:dark_oak_leaves');
  assert.equal(LOG_TO_LEAF.get('minecraft:crimson_stem'), 'minecraft:nether_wart_block');
  assert.equal(LOG_TO_LEAF.get('minecraft:stone'), undefined);
});
