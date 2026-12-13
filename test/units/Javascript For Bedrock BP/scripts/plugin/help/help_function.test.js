import test from 'node:test';
import assert from 'node:assert/strict';
import { getDamageReduction } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/help_function.js';
const ench = (id, level) => ({ type: { id }, level });
test('base reduction formula at no enchants; protection adds 4%/lvl (cap 20); breach subtracts 15%/lvl; total clamped 0..80', () => {
  const plain = getDamageReduction(20, 8, [], 10);
  assert.ok(Math.abs(plain.total - plain.base) < 1e-9);
  assert.equal(plain.protectionBonus, 0);
  assert.equal(plain.breachReduction, 0);
  const prot = getDamageReduction(20, 8, [ench('protection', 4)], 10);
  assert.equal(prot.protectionBonus, 16);
  assert.ok(Math.abs(prot.total - Math.min(80, plain.base + 16)) < 1e-9); // total clamped to 80
  assert.equal(getDamageReduction(20, 8, [ench('protection', 5)], 10).protectionBonus, 0); // level>4 ignored
  const breach = getDamageReduction(20, 8, [ench('breach', 2)], 10);
  assert.equal(breach.breachReduction, 30);
  assert.ok(breach.total < plain.total);
  const capped = getDamageReduction(30, 20, [ench('protection', 4), ench('breach', 4)], 0);
  assert.ok(capped.total <= 80 && capped.total >= 0);
  assert.equal(getDamageReduction(20, 8, null, 10).protectionBonus, 0);
  assert.equal(getDamageReduction(20, 8, undefined, 10).breachReduction, 0);
  assert.equal(getDamageReduction(0, 0, [], 0).total, 0);
});
