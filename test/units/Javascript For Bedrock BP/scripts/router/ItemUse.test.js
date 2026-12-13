import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeItem, captureConsole, resetWorld, uiTest, flushMicrotasks } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/ItemUse.js';

async function drive(rounds = 3) { for (let i = 0; i < rounds; i++) { __test.advanceTicks(1); await flushMicrotasks(); } }


test('prefix dispatch: magnet and fullbright open forms; unknown item does nothing', async () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-item', name: 'Holder' });

  __test.emit('afterEvents', 'itemUse', { source: p, itemStack: makeItem('minecraft:apple') });
  assert.equal(uiTest.shown.length, 0, 'unknown prefix falls through');

  __test.emit('afterEvents', 'itemUse', { source: p, itemStack: makeItem('addon:magnet_test') });
  await drive();
  assert.ok(uiTest.shown.some((f) => String(f.titleText).includes('Magnet')), 'magnet form shown: ' + uiTest.shown.map((f) => f.titleText).join(','));

  const beforeFb = uiTest.shown.length;
  __test.emit('afterEvents', 'itemUse', { source: p, itemStack: makeItem('addon:fullbright_test') });
  await drive();
  assert.ok(uiTest.shown.length > beforeFb, 'fullbright form shown');
  assert.ok(uiTest.shown.some((f) => String(f.titleText).includes('FullBright')), uiTest.shown.map((f) => f.titleText).join(','));

  const beforeRp = uiTest.shown.length;
  __test.emit('afterEvents', 'itemUse', { source: p, itemStack: makeItem('addon:trade_test') });
  await drive();
  assert.ok(uiTest.shown.length > beforeRp || p.messages.length > 0, 'rewards menu/form or message produced');
  assert.ok(uiTest.shown.some((f) => String(f.titleText).includes('Daily Reward')), uiTest.shown.map((f) => f.titleText).join(','));
});

test('null itemStack stopped by router guard', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-item-null', name: 'NullP' });
  __test.emit('afterEvents', 'itemUse', { source: p, itemStack: null });
  assert.equal(uiTest.shown.length, 0);
});
