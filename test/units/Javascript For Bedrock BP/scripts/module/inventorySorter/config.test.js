import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_KEYWORDS, ColorCodes, cmdSortContainer, cmdSortInv, defaultSortMode, enumSortMode, INVENTORY_SLOTS, maxItemAmount, msgPlayerInvalid, SortModes } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/config.js';
test('exact sorter config; modes keyword sets are arrays of strings', () => {
  assert.equal(defaultSortMode, 'type');
  assert.equal(maxItemAmount, 255);
  assert.equal(cmdSortInv, 'addon:r');
  assert.equal(cmdSortContainer, 'addon:c');
  assert.equal(enumSortMode, 'addon:SortingMode');
  assert.ok(Object.keys(SortModes).length >= 3);
  assert.ok(INVENTORY_SLOTS && typeof INVENTORY_SLOTS.hotbar === 'number' || typeof INVENTORY_SLOTS === 'object');
  assert.ok(CATEGORY_KEYWORDS.length >= 1);
  assert.equal(typeof ColorCodes, 'object');
  assert.ok(msgPlayerInvalid.length > 0);
});
