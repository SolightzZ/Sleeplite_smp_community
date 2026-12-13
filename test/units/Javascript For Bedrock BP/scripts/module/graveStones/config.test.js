import test from 'node:test';
import assert from 'node:assert/strict';
import { CENTER_OFFSET, DIMENSION_HEIGHT_RULE, GRAVESTONE_ENTITY, INVENTORY_COMPONENT, ITEM_ENTITY, MAX_ITEM_RADIUS } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/graveStones/config.js';
test('exact gravestone config', () => {
  assert.equal(GRAVESTONE_ENTITY, 'addon:gravestone_storage');
  assert.equal(ITEM_ENTITY, 'minecraft:item');
  assert.equal(INVENTORY_COMPONENT, 'minecraft:inventory');
  assert.equal(MAX_ITEM_RADIUS, 4);
  assert.equal(CENTER_OFFSET, 0.5);
  assert.ok(DIMENSION_HEIGHT_RULE && typeof DIMENSION_HEIGHT_RULE === 'object');
});
