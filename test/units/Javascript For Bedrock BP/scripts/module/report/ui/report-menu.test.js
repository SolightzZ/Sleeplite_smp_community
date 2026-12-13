import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { inbox, reportmenu } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/report-menu.js';
import { ReportDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/core/database.js';
async function flush(n = 60) { for (let i = 0; i < n; i++) await Promise.resolve(); }
test('reportmenu form exists; cancel writes nothing to database', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'rr1', name: 'Reporter' });
  uiMock.__test.queueResponse({ canceled: true });
  uiMock.__test.queueResponse({ canceled: true });
  reportmenu(p); await flush();
  assert.ok(uiMock.__test.shown.length >= 1);
  assert.equal((ReportDatabase.get('Reporter') || []).length, 0, 'cancel creates no report');
});
test('inbox with no replies shows the empty inbox form', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  const p = makePlayer({ id: 'rr2', name: 'InboxUser' });
  uiMock.__test.queueResponse({ canceled: true });
  inbox(p); await flush();
  assert.ok(uiMock.__test.shown.length >= 1, 'inbox form shown');
  assert.equal(uiMock.__test.shown[0].titleText, 'กล่องจดหมาย (Inbox)');
  assert.ok(String(uiMock.__test.shown[0].bodyText).includes('ยังไม่มีการตอบกลับ'));
});
test('inbox lists only the player own replied reports, not unreplied or other users', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  ReportDatabase.add('InboxUser', 'MyReplied', 'Body');
  ReportDatabase.reply('InboxUser', 0, 'AdminAnswer');
  ReportDatabase.add('InboxUser', 'MyPending', 'Body2');
  ReportDatabase.add('OtherUser', 'OtherTitle', 'Body3');
  ReportDatabase.reply('OtherUser', 0, 'OtherAnswer');
  const p = makePlayer({ id: 'rr3', name: 'InboxUser' });
  uiMock.__test.queueResponse({ canceled: true });
  inbox(p); await flush();
  const text = JSON.stringify(uiMock.__test.shown);
  assert.ok(uiMock.__test.shown.length >= 1, 'inbox form shown');
  assert.ok(text.includes('MyReplied'), 'own replied report listed');
  assert.ok(!text.includes('MyPending'), 'unreplied report of same user is filtered out by source (r !== "")');
  assert.ok(!text.includes('OtherTitle'), 'other user report not listed');
  ReportDatabase.delete('InboxUser', 0); ReportDatabase.delete('InboxUser', 0); ReportDatabase.delete('OtherUser', 0);
});
