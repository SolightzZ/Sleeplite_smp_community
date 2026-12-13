import test from 'node:test';
import assert from 'node:assert/strict';
import { applyChessPattern, applyColumnPattern, applyLinePattern } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/patterns.js';
const items = ['a', 'b', 'c', 'd', 'e', 'f'].map((typeId) => ({ typeId }));
test('chess: even slots first then odd slots', () => {
  const out = applyChessPattern(items, 9);
  assert.equal(out.length, 9);
  // slots 0,2,4,6,8 filled first, then 1,3,5,7: physical order is a,f,b,c,d,e,undefineds interleaved
  assert.deepEqual(out.map((i) => i?.typeId), ['a', 'f', 'b', undefined, 'c', undefined, 'd', undefined, 'e']);
  assert.equal(out[0].typeId, 'a');
  assert.equal(out[2].typeId, 'b');
  assert.equal(out[8] === undefined || typeof out[8].typeId === 'string', true);
});
test('line: even rows (row size 9) first then odd rows', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ typeId: 'i' + i }));
  const out = applyLinePattern(many, 18);
  assert.deepEqual(out.slice(0, 9).map((i) => i.typeId), many.slice(0, 9).map((i) => i.typeId));
  assert.deepEqual(out.slice(9, 12).map((i) => i.typeId), many.slice(9).map((i) => i.typeId));
});
test('column: even columns first then odd columns', () => {
  const out = applyColumnPattern(items, 9);
  assert.equal(out[0].typeId, 'a');
  // ROW=9, so (i % 9) % 2 === 0 slots fill first: 0,2,4,5? no - slots 0,2,4,6,8 are even columns of the single row
  assert.equal(out.filter(Boolean).length, 6);
  assert.equal(out[2] !== undefined, true);
  assert.equal(out[0].typeId, 'a');
});
test('empty input yields all undefined of container size', () => {
  assert.deepEqual(applyChessPattern([], 4), [undefined, undefined, undefined, undefined]);
});
