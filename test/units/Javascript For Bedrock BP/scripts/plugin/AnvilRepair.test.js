import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeBlock, makeItem, makePlayer } from '../../../mock/minecraft-server.js';
import { handleRepairAnvil } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/AnvilRepair.js';
function anvil(damage) {
  return makeBlock({ typeId: damage === 'very_damaged' ? 'minecraft:chipped_anvil' : 'minecraft:damaged_anvil', states: { damage } });
}
test('iron ingot on damaged anvil: cancel + next tick steps damage down and consumes 1 ingot', () => {
  const p = makePlayer({ id: 'anv1', inventory: [makeItem('minecraft:iron_ingot', { amount: 3 })], selectedSlotIndex: 0 });
  const block = anvil('very_damaged');
  const ev = { block, player: p, itemStack: makeItem('minecraft:iron_ingot', { amount: 3 }) };
  handleRepairAnvil(ev);
  assert.equal(ev.cancel, true);
  __test.advanceTicks(1);
  assert.equal(block.permutation.getState('damage'), 'slightly_damaged');
  const slot = p._inventory.getItem(0);
  assert.equal(slot?.typeId, 'minecraft:iron_ingot');
  assert.equal(slot?.amount, 2);
});
test('last ingot consumed clears slot; slightly_damaged -> undamaged', () => {
  const p = makePlayer({ id: 'anv2', inventory: [makeItem('minecraft:iron_ingot', { amount: 1 })], selectedSlotIndex: 0 });
  const block = anvil('slightly_damaged');
  handleRepairAnvil({ block, player: p, itemStack: makeItem('minecraft:iron_ingot', { amount: 1 }) });
  __test.advanceTicks(1);
  assert.equal(block.permutation.getState('damage'), 'undamaged');
  assert.equal(p._inventory.getItem(0), undefined);
});
test('guards: sneaking / wrong item / wrong block / undamaged -> no cancel, no change', () => {
  const p = makePlayer({ id: 'anv3', isSneaking: true, inventory: [makeItem('minecraft:iron_ingot')] });
  const ev1 = { block: anvil('very_damaged'), player: p, itemStack: makeItem('minecraft:iron_ingot') };
  handleRepairAnvil(ev1);
  assert.ok(!ev1.cancel);
  const p2 = makePlayer({ id: 'anv4', inventory: [makeItem('minecraft:gold_ingot')] });
  const ev2 = { block: anvil('very_damaged'), player: p2, itemStack: makeItem('minecraft:gold_ingot') };
  handleRepairAnvil(ev2);
  assert.ok(!ev2.cancel);
  const ev3 = { block: makeBlock({ typeId: 'minecraft:stone', states: { damage: 'very_damaged' } }), player: p2, itemStack: makeItem('minecraft:iron_ingot') };
  handleRepairAnvil(ev3);
  assert.ok(!ev3.cancel);
  const ev4 = { block: makeBlock({ typeId: 'minecraft:damaged_anvil', states: { damage: 'undamaged' } }), player: p2, itemStack: makeItem('minecraft:iron_ingot') };
  handleRepairAnvil(ev4);
  assert.ok(!ev4.cancel);
  __test.advanceTicks(2);
});
