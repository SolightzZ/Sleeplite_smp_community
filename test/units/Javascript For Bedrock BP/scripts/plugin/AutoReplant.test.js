import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockPermutation, makeBlock, makeItem, makePlayer } from '../../../mock/minecraft-server.js';
import { handleAutoReplant } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/AutoReplant.js';
function cropEvt(player, cropId, growth) {
  const block = makeBlock({ typeId: cropId });
  return { player, block, brokenBlockPermutation: BlockPermutation.resolve(cropId, { growth }) };
}
test('mature wheat with seeds: consumes 1 seed and replants at growth 0', () => {
  const p = makePlayer({ id: 'arp1', inventory: [makeItem('minecraft:wheat_seeds', { amount: 5 })] });
  const ev = cropEvt(p, 'minecraft:wheat', 7);
  handleAutoReplant(ev);
  assert.equal(ev.block.permutation.getState('growth'), 0);
  assert.equal(ev.block.permutation.type.id, 'minecraft:wheat');
  assert.equal(p._inventory.getItem(0)?.amount, 4);
});
test('carrot consumed to zero clears slot; immature crop / no seeds / non-crop do nothing', () => {
  const p = makePlayer({ id: 'arp2', inventory: [makeItem('minecraft:carrot', { amount: 1 })] });
  const ev = cropEvt(p, 'minecraft:carrots', 7);
  handleAutoReplant(ev);
  assert.equal(p._inventory.getItem(0), undefined);
  const young = makePlayer({ id: 'arp3', inventory: [makeItem('minecraft:wheat_seeds', { amount: 2 })] });
  const evYoung = cropEvt(young, 'minecraft:wheat', 3);
  handleAutoReplant(evYoung);
  assert.equal(young._inventory.getItem(0)?.amount, 2);
  const empty = makePlayer({ id: 'arp4' });
  const evEmpty = cropEvt(empty, 'minecraft:wheat', 7);
  handleAutoReplant(evEmpty);
  assert.ok(evEmpty.block.permutation.getState('growth') !== 0);
  const stone = cropEvt(empty, 'minecraft:stone', 7);
  handleAutoReplant(stone);
  handleAutoReplant({ player: null, block: stone.block, brokenBlockPermutation: stone.brokenBlockPermutation });
  handleAutoReplant({ player: empty, block: stone.block, brokenBlockPermutation: null });
});
