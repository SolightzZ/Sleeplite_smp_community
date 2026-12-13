import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeItem, makePlayer } from '../../../mock/minecraft-server.js';
import { handleSpongeAbsorption } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/SpongeAbsorption.js';
function waterPlayer(id, seed) {
  const water = makeBlock({ typeId: 'minecraft:water', location: { x: 0, y: 64, z: 1 } });
  const p = makePlayer({ id, inventory: seed, playerType: 'player', blockFromView: { block: water } });
  if (p.getBlockFromViewDirection) p.getBlockFromViewDirection = () => ({ block: water });
  return { p, water };
}
test('using sponge on aimed water: water becomes sponge, 1 sponge consumed from stack', () => {
  const { p, water } = waterPlayer('spg1', [makeItem('minecraft:sponge', { amount: 2 })]);
  p.selectedSlotIndex = 0;
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:sponge'), source: p });
  assert.equal(water.permutation.type.id, 'minecraft:sponge');
  assert.equal(p._inventory.getItem(0)?.amount, 1);
});
test('single sponge consumed to empty slot; guards: wrong item / no sponge in inv / aiming at stone', () => {
  const { p, water } = waterPlayer('spg2', [makeItem('minecraft:sponge', { amount: 1 })]);
  p.selectedSlotIndex = 0;
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:sponge'), source: p });
  assert.equal(water.permutation.type.id, 'minecraft:sponge');
  assert.equal(p._inventory.getItem(0), undefined);
  const { p: p2, water: w2 } = waterPlayer('spg3', [makeItem('minecraft:stone')]);
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:stone'), source: p2 });
  assert.equal(w2.permutation.type.id, 'minecraft:water');
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:sponge'), source: p2 });
  assert.equal(w2.permutation.type.id, 'minecraft:water');
  const p3 = makePlayer({ id: 'spg4', inventory: [makeItem('minecraft:sponge')] });
  p3.selectedSlotIndex = 0;
  p3.getBlockFromViewDirection = () => ({ block: makeBlock({ typeId: 'minecraft:stone' }) });
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:sponge'), source: p3 });
  assert.equal(p3._inventory.getItem(0)?.amount, 1);
  handleSpongeAbsorption({ itemStack: null, source: p3 });
  handleSpongeAbsorption({ itemStack: makeItem('minecraft:sponge'), source: null });
});
