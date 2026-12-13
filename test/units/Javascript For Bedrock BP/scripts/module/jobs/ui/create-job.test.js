import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { createJob } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ui/create-job.js';
import { jobs, selectedMap, amountMap } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive() { __test.advanceTicks(1); await flush(); }
test('createJob with empty inventory warns and reopens create form, creates nothing', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-c1', name: 'Empty' });
  const beforeCount = jobs.filter((j) => j.owner === 'jb-c1').length;
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: true });
  uiMock.__test.queueResponse({ canceled: true });
  createJob(p); await flush(); await drive(); await drive(); await drive();
  assert.ok(p.messages.some((m) => String(m).includes('ไม่พบไอเท็ม')), `warn shown: ${p.messages.join(' | ')}`);
  assert.equal(jobs.filter((j) => j.owner === 'jb-c1').length, beforeCount);
  assert.ok(uiMock.__test.shown.length >= 1);
});
test('createJob at max own jobs warns with the limit and creates nothing new', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-c2', name: 'Maxy' });
  p._inventory.setItem(0, makeItem('minecraft:stone', { amount: 5 }));
  const added = [];
  for (let i = 0; i < 5; i++) { const j = { id: 900000 + i, owner: 'jb-c2', status: 'open', items: [] }; jobs.push(j); added.push(j); }
  try {
    createJob(p); await flush(); await drive();
    assert.ok(p.messages.some((m) => String(m).includes('5')), `limit warn: ${p.messages.join(' | ')}`);
    assert.equal(jobs.filter((j) => j.owner === 'jb-c2').length, 5);
  } finally { for (const j of added) jobs.splice(jobs.indexOf(j), 1); }
});
test('createJob invalid player shows no form and creates nothing', async () => {
  uiMock.__test.reset();
  createJob(null); await flush();
  assert.equal(uiMock.__test.shown.length, 0);
});

test('confirm with too few diamonds blocks creation and keeps diamonds', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-c4', name: 'Poor' });
  p._inventory.setItem(0, makeItem('minecraft:stone', { amount: 5 }));
  p._inventory.setItem(1, makeItem('minecraft:diamond', { amount: 1 }));
  selectedMap.set('jb-c4', ['minecraft:stone']);
  amountMap.set('jb-c4', [{ amount: 1, diamond: 5 }]);
  const before = jobs.filter((j) => j.owner === 'jb-c4').length;
  uiMock.__test.queueResponse({ canceled: false, selection: 2 }); // create form: nextIndex=2
  uiMock.__test.queueResponse({ canceled: false, formValues: ['1', 5] }); // amount modal
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // confirm
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // warn form: cancel
  createJob(p); await flush(); await drive(); await drive(); await drive(); await drive(); await flush();
  assert.equal(jobs.filter((j) => j.owner === 'jb-c4').length, before);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = p._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 1, 'diamond not spent on blocked creation');
  selectedMap.delete('jb-c4'); amountMap.delete('jb-c4');
});

test('confirm with enough diamonds creates job and spends exactly total', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-c5', name: 'Rich' });
  p._inventory.setItem(0, makeItem('minecraft:stone', { amount: 5 }));
  p._inventory.setItem(1, makeItem('minecraft:diamond', { amount: 10 }));
  selectedMap.set('jb-c5', ['minecraft:stone']);
  amountMap.set('jb-c5', [{ amount: 2, diamond: 3 }]);
  const before = jobs.filter((j) => j.owner === 'jb-c5').length;
  uiMock.__test.queueResponse({ canceled: false, selection: 2 });
  uiMock.__test.queueResponse({ canceled: false, formValues: ['2', 3] });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  createJob(p); await flush(); await drive(); await drive(); await drive(); await drive(); await flush();
  assert.equal(jobs.filter((j) => j.owner === 'jb-c5').length, before + 1);
  let diamonds = 0;
  for (let i = 0; i < 36; i++) { const it = p._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond') diamonds += it.amount; }
  assert.equal(diamonds, 7, 'exactly 3 diamonds spent');
  const created = jobs.find((j) => j.owner === 'jb-c5');
  assert.equal(created.items[0].amount, 2);
  assert.equal(created.items[0].diamond, 3);
  jobs.splice(jobs.indexOf(created), 1);
  selectedMap.delete('jb-c5'); amountMap.delete('jb-c5');
});
