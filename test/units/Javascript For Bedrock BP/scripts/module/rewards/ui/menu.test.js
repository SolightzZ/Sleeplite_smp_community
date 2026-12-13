import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { menu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/ui/menu.js';
import { load, reset, save } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/database.js';
import { time } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/rewards.js';
async function flush(n=40){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('menu shows 30 day buttons; claiming today advances count and gives item; second claim same day blocked', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'rw-l1', name: 'Steve' });
  reset(p);
  assert.deepEqual(load(p), { last: null, count: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // Claim button2
  menu(p);
  await flush();
  assert.equal(uiMock.__test.shown[0].buttons.length, 30);
  const data = load(p);
  assert.equal(data.count, 1);
  assert.equal(data.last, time());
  const apples = p._inventory._slots.reduce((s, i) => s + (i?.typeId === 'minecraft:apple' ? i.amount : 0), 0);
  assert.equal(apples, 8);
  // second claim same day: selection 1 (next day target) -> already claimed today path in confirm/menu
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  menu(p);
  await flush();
  assert.equal(load(p).count, 1);
});
test('menu when all claimed sends completion message without form', () => {
  const p = makePlayer({ id: 'rw-l2' });
  save(p, { last: time(), count: 30 });
  menu(p);
  assert.ok(p.messages.some((m) => String(m).includes('ครบ')));
  reset(p);
});
test('wrong-order selection shows order title and does not advance', async () => {
  uiMock.__test.reset();
  const p = makePlayer({ id: 'rw-l3' });
  reset(p);
  uiMock.__test.queueResponse({ canceled: false, selection: 5 });
  menu(p);
  await flush();
  assert.equal(load(p).count, 0);
});
