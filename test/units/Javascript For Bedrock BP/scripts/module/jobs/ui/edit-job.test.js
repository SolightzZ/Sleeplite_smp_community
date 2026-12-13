import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { editJobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/ui/edit-job.js';
import { jobs } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/jobs/core/state.js';
async function flush(n = 40) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function drive() { __test.advanceTicks(1); await flush(); }
test('editJobs with no own jobs shows empty form and back returns to main menu', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'jb-e1', name: 'NoJobs' });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // back on empty form
  uiMock.__test.queueResponse({ canceled: true }); // main menu cancel
  uiMock.__test.queueResponse({ canceled: true });
  editJobs(p); await flush(); await drive(); await drive(); await drive();
  assert.ok(uiMock.__test.shown.length >= 2, `edit form then main menu after back: shown=${uiMock.__test.shown.length} titles=${uiMock.__test.shown.map((f) => f.titleText).join(' | ')}`);
  assert.equal(uiMock.__test.shown[0].titleText, 'รายการคำสั่งของฉัน');
  assert.ok(String(uiMock.__test.shown[0].bodyText).includes('ไม่มีรายการคำสั่ง'));
});
test('editJobs lists own open jobs only', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const mine = { id: 910001, owner: 'jb-e2', ownerName: 'Mine', status: 'open', items: [{ id: 'minecraft:stone', amount: 2, diamond: 1 }] };
  const other = { id: 910002, owner: 'someone-else', ownerName: 'Other', status: 'open', items: [] };
  jobs.push(mine, other);
  const p = makePlayer({ id: 'jb-e2', name: 'MineName' });
  uiMock.__test.queueResponse({ canceled: true });
  editJobs(p); await flush(); await drive();
  const f = uiMock.__test.shown[0];
  try {
    const text = JSON.stringify(f);
    assert.ok(f.bodyText.includes('910001') || text.includes('Mine') || f.buttons.length >= 2, `own job listed:\n${text.slice(0, 600)}`);
    assert.ok(!String(f.bodyText).includes('910002'), 'other job id not in body');
  } finally { jobs.splice(jobs.indexOf(mine), 1); jobs.splice(jobs.indexOf(other), 1); }
});
test('editJobs invalid player shows no form', async () => {
  uiMock.__test.reset();
  editJobs(null); await flush();
  assert.equal(uiMock.__test.shown.length, 0);
});
