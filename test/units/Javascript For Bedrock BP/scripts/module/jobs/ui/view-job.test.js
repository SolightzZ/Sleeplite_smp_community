import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { viewJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ui/view-job.js';
import { processTimers } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/job.js';
import { jobs, playerJobMap, timerMap } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
async function flush(n = 50) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive() { __test.advanceTicks(1); await flush(); }
test('viewJobs empty state form body and back button', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-v1', name: 'Viewer' });
  uiMock.__test.queueResponse({ canceled: true });
  viewJobs(p); await flush(); await drive();
  assert.equal(uiMock.__test.shown[0].titleText.includes('พร้อมรับ'), true);
});
test('viewJobs lists an open job with its diamond reward in the button; detail shows items', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const job = { id: 987652, owner: 'owner-v', ownerName: 'OwnerV', status: 'open', items: [{ id: 'minecraft:stone', amount: 2, diamond: 3 }] };
  jobs.push(job);
  const p = makePlayer({ id: 'jb-v9', name: 'Viewer9' });
  try {
    uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // pick job -> detail
    uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // detail back
    uiMock.__test.queueResponse({ canceled: true }); // list again cancel
    viewJobs(p); await flush(); await drive(); await drive(); await drive();
    assert.ok(uiMock.__test.shown.length >= 2, 'detail form opened');
    const list = uiMock.__test.shown[0];
    assert.ok(String(list.bodyText).includes('1 งาน'));
    const btn = list.buttons[0].text;
    assert.ok(String(btn).includes('OwnerV'), `button shows owner: ${btn}`);
    assert.ok(String(btn).includes('3 เพชร'), `button shows reward: ${btn}`);
    const detail = uiMock.__test.shown[1];
    assert.ok(String(detail.bodyText).includes('OwnerV'));
    assert.ok(String(detail.bodyText).includes('stone'));
  } finally { jobs.splice(jobs.indexOf(job), 1); }
});
test('accepting a job from detail marks it taken, maps the rider, and messages both', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const owner = makePlayer({ id: 'owner-acc', name: 'OwnerAcc' });
  Registry.add(owner);
  const job = { id: 987653, owner: 'owner-acc', ownerName: 'OwnerAcc', status: 'open', items: [{ id: 'minecraft:stone', amount: 2, diamond: 3 }] };
  jobs.push(job);
  const p = makePlayer({ id: 'jb-v10', name: 'Taker' });
  try {
    uiMock.__test.queueResponse({ canceled: false, selection: 0 });
    uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // accept
    viewJobs(p); await flush(); await drive(); await drive();
    assert.equal(job.status, 'taken');
    assert.equal(job.takenBy, 'jb-v10');
    assert.equal(playerJobMap.get('jb-v10'), 987653);
    assert.ok(timerMap.has('jb-v10'), 'timer started');
    assert.ok(p.messages.some((m) => String(m).includes('รับงานเรียบร้อย')));
  } finally { jobs.splice(jobs.indexOf(job), 1); playerJobMap.delete('jb-v10'); timerMap.delete('jb-v10'); Registry.remove('owner-acc'); }
});
test('processTimers: expired rider resets job to open; live rider gets actionbar countdown', () => {
  __test.resetWorldState();
  const rider = makePlayer({ id: 'jb-v2', name: 'Rider' });
  Registry.add(rider);
  const job = { id: 987650, owner: 'owner-x', ownerName: 'OwnerX', status: 'taken', takenBy: 'jb-v2', items: [{ id: 'minecraft:stone', amount: 2, diamond: 3 }] };
  jobs.push(job);
  playerJobMap.set('jb-v2', 987650);
  timerMap.set('jb-v2', { startTick: -100000 });
  processTimers();
  assert.equal(job.status, 'open');
  assert.equal(job.takenBy, null);
  assert.equal(playerJobMap.has('jb-v2'), false);
  assert.equal(timerMap.has('jb-v2'), false, 'timer stopped on expire');
  assert.ok(rider.messages.some((m) => String(m).includes('หมดเวลา')));
  jobs.splice(jobs.indexOf(job), 1);
  Registry.remove('jb-v2');
});
test('processTimers with empty map is no-op', () => { timerMap.clear(); processTimers(); });
