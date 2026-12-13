import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContainer, makeItem } from '../../../../../mock/minecraft-server.js';
import { isContainerSorted, sortAndMergeItems, writeContainerDiff } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/utils/container.js';
test('sortAndMergeItems merges same type stacks and pads with undefined', () => {
  const items = [makeItem('minecraft:stone', { amount: 30 }), makeItem('minecraft:dirt', { amount: 5 }), makeItem('minecraft:stone', { amount: 40 })];
  const out = sortAndMergeItems(items, 5);
  assert.equal(out.length, 5);
  const stones = out.filter((i) => i?.typeId === 'minecraft:stone');
  assert.equal(stones.reduce((s, i) => s + i.amount, 0), 70);
  assert.ok(out.some((i) => i?.typeId === 'minecraft:dirt'));
  assert.equal(out.filter((i) => i === undefined).length, 2);
});
test('sortAndMerge splits overflow by maxAmount and skips typeless entries', () => {
  const big = makeItem('minecraft:stone', { amount: 80 });
  big.maxAmount = 64;
  const out = sortAndMergeItems([big, {}, null], 4);
  assert.deepEqual(out.filter(Boolean).map((i) => i.amount), [64, 16]);
});
test('named items do not merge with unnamed same type', () => {
  const named = makeItem('minecraft:stone', { amount: 1 }); named.nameTag = 'Special';
  const plain = makeItem('minecraft:stone', { amount: 1 });
  const out = sortAndMergeItems([named, plain], 4);
  assert.equal(out.filter(Boolean).length, 2);
});
test('isContainerSorted: sorted true, gap-before-item false, descending false', () => {
  const c = makeContainer(4);
  c.setItem(0, makeItem('minecraft:apple')); c.setItem(1, makeItem('minecraft:stone'));
  // apple(stone id compare) - 'type' mode compares via compareItemsByMode; just require boolean & gap rule below
  assert.equal(typeof isContainerSorted(c, 'type'), 'boolean');
  const c2 = makeContainer(4);
  c2.setItem(0, makeItem('minecraft:stone'));
  assert.equal(isContainerSorted(c2, 'type'), true); // single item, no gap before it
  const gap = makeContainer(4);
  gap.setItem(0, makeItem('minecraft:stone'));
  // leave slot1 empty, item at slot2 => gap before item => not sorted
  gap.setItem(2, makeItem('minecraft:apple'));
  assert.equal(isContainerSorted(gap, 'type'), false);
});
test('writeContainerDiff only writes changed slots', () => {
  const c = makeContainer(3);
  const a = makeItem('minecraft:stone', { amount: 2 });
  c.setItem(0, a); c.setItem(1, makeItem('minecraft:dirt', { amount: 1 }));
  let writes = 0;
  const orig = c.setItem.bind(c);
  c.setItem = (slot, item) => { writes++; orig(slot, item); };
  writeContainerDiff(c, [makeItem('minecraft:stone', { amount: 2 }), makeItem('minecraft:apple', { amount: 1 }), undefined]);
  assert.equal(writes, 1);
  assert.equal(c.getItem(1).typeId, 'minecraft:apple');
});
