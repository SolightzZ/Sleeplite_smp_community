import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSlot, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { getPlayerAxe } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/treeCapitator/utils/inventory.js';
test('axe in mainhand returned; pickaxe/sword/empty/null rejected', () => {
  const mk = (id, held) => makePlayer({ id, equipment: { [EquipmentSlot.Mainhand]: held } });
  assert.equal(getPlayerAxe(mk('t1', makeItem('minecraft:iron_axe')))?.typeId, 'minecraft:iron_axe');
  assert.equal(getPlayerAxe(mk('t2', makeItem('minecraft:iron_pickaxe'))), undefined);
  assert.equal(getPlayerAxe(mk('t3', makeItem('minecraft:diamond_sword'))), undefined);
  assert.equal(getPlayerAxe(mk('t4', null)), undefined);
  assert.equal(getPlayerAxe(null), undefined);
});
