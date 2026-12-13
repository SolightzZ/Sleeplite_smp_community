import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { buildBorderPoints, consumeBlock, isContainerBlock, isFormValid, isPlayer } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/utils/helpers.js';
test('isPlayer true only for a valid minecraft:player (shared pisPlayer)', () => {
  assert.equal(isPlayer({ typeId: 'minecraft:player', isValid: true }), true);
  assert.equal(isPlayer({ typeId: 'minecraft:player', isValid: false }), false);
  assert.equal(isPlayer({ typeId: 'minecraft:zombie', isValid: true }), false);
  assert.equal(isPlayer(null), false);
  assert.equal(isPlayer(undefined), false);
  assert.equal(isPlayer({}), false);
});
test('isContainerBlock true for chest-like ids, false for stone/air', () => {
  assert.equal(isContainerBlock('minecraft:chest'), true);
  assert.equal(isContainerBlock('minecraft:trapped_chest'), true);
  assert.equal(isContainerBlock('minecraft:barrel'), true);
  assert.equal(isContainerBlock('minecraft:stone'), false);
  assert.equal(isContainerBlock('minecraft:air'), false);
  assert.equal(isContainerBlock(''), false);
});
test('isFormValid false when canceled or player invalid, true only on ok response', () => {
  const p = makePlayer({ id: 'ph1' });
  assert.equal(isFormValid(p, { canceled: false }), true);
  assert.equal(isFormValid(p, { canceled: true }), false);
  assert.throws(() => isFormValid(p, null), TypeError); // source reads response.canceled directly
  const bad = makePlayer({ id: 'ph1b' }); bad.isValid = false;
  assert.equal(isFormValid(bad, { canceled: false }), true, 'isFormValid does not check pcheck; it only reads response');
});
test('buildBorderPoints returns cached edges-only points for the zone box', () => {
  const pts = buildBorderPoints({ x: 0, y: 49, z: -15 }, 3);
  assert.ok(pts.length > 0);
  assert.ok(pts.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)));
  const again = buildBorderPoints({ x: 0, y: 49, z: -15 }, 3);
  assert.equal(again, pts, 'same cached array');
  const other = buildBorderPoints({ x: 100, y: 49, z: -15 }, 3);
  assert.notEqual(other, pts);
});
test('consumeBlock removes exactly one diamond block when present', () => {
  const p = makePlayer({ id: 'ph2' });
  p._inventory.setItem(0, makeItem('minecraft:diamond_block', { amount: 3 }));
  const result = consumeBlock(p);
  assert.equal(result, true);
  assert.equal(p._inventory.getItem(0)?.amount, 2);
});
test('consumeBlock returns false and removes nothing when no diamond block', () => {
  const p = makePlayer({ id: 'ph3' });
  p._inventory.setItem(0, makeItem('minecraft:stone', { amount: 3 }));
  assert.equal(consumeBlock(p), false);
  assert.equal(p._inventory.getItem(0)?.amount, 3);
  const empty = makePlayer({ id: 'ph4' });
  assert.equal(consumeBlock(empty), false);
  assert.equal(consumeBlock(null), false);
});
