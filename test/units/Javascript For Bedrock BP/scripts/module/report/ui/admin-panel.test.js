import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { adminpanel } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/ui/admin-panel.js';
import { ReportDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/core/database.js';
async function flush(n = 60) { for (let i = 0; i < n; i++) await Promise.resolve(); }
async function driveToggle() { __test.advanceTicks(1); await flush(); }
test('admin panel lists reporter counts; selecting a reporter opens their message list', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  ReportDatabase.add('ReporterA', 'Bug1', 'Body1');
  ReportDatabase.add('ReporterB', 'Bug2', 'Body2');
  ReportDatabase.add('ReporterB', 'Bug3', 'Body3');
  const p = makePlayer({ id: 'ra1', name: 'Boss', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 2 }); // ReporterB (index: 0=Dump,1=A,2=B)
  uiMock.__test.queueResponse({ canceled: true }); // message list cancel
  adminpanel(p); await flush(); await driveToggle();
  assert.equal(uiMock.__test.shown.length, 2);
  const panel = uiMock.__test.shown[0];
  assert.equal(panel.titleText, 'แผงควบคุมผู้ดูแล (Admin Panel)');
  assert.ok(String(panel.bodyText).includes('2 คน'));
  assert.equal(panel.buttons[0].text, 'Dump (Console)');
  assert.ok(panel.buttons.some((b) => String(b.text).includes('ReporterA (1)')));
  assert.ok(panel.buttons.some((b) => String(b.text).includes('ReporterB (2)')));
  const list = uiMock.__test.shown[1];
  assert.equal(list.titleText, 'ข้อความจาก ReporterB');
  assert.equal(list.buttons.length, 3); // 2 reports + back
  assert.ok(String(list.buttons[0].text).includes('[รอ]'));
  assert.ok(String(list.buttons[0].text).includes('Bug2'));
  ReportDatabase.delete('ReporterA', 0); ReportDatabase.delete('ReporterB', 0); ReportDatabase.delete('ReporterB', 0);
});
test('message -> detail shows sender/time/title/body; reply writes back to database', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  ReportDatabase.add('ReporterC', 'SpamTitle', 'SpamBody');
  const p = makePlayer({ id: 'ra2', name: 'Boss2', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // panel -> ReporterC
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // list -> first message (adminact)
  uiMock.__test.queueResponse({ canceled: false, selection: 1 }); // adminact -> reply form
  uiMock.__test.queueResponse({ canceled: false, formValues: ['ขอบคุณที่แจ้ง'] }); // reply submit
  uiMock.__test.queueResponse({ canceled: true }); // adminact again cancel
  adminpanel(p); await flush(); await driveToggle(); await driveToggle(); await driveToggle(); await driveToggle();
  const all = ReportDatabase.get('ReporterC') || [];
  assert.equal(all.length, 1);
  assert.equal(all[0].r, 'ขอบคุณที่แจ้ง');
  assert.ok(p.messages.some((m) => String(m).includes('บันทึกการตอบกลับสำเร็จ')));
  ReportDatabase.delete('ReporterC', 0);
});
test('empty reply text is rejected and nothing is written', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  ReportDatabase.add('ReporterD', 'T', 'B');
  const p = makePlayer({ id: 'ra3', name: 'Boss3', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  uiMock.__test.queueResponse({ canceled: false, formValues: ['   '] });
  uiMock.__test.queueResponse({ canceled: true });
  adminpanel(p); await flush(); await driveToggle(); await driveToggle(); await driveToggle(); await driveToggle();
  assert.equal(ReportDatabase.get('ReporterD')[0].r, '', 'empty reply rejected: r stays empty string from add()');
  assert.ok(p.messages.some((m) => String(m).includes('กรุณากรอกข้อความตอบกลับ')));
  ReportDatabase.delete('ReporterD', 0);
});
test('delete flow: confirm removes the report and warns success', async () => {
  __test.resetWorldState(); uiMock.__test.reset();
  ReportDatabase.add('ReporterE', 'ToDelete', 'Body');
  const p = makePlayer({ id: 'ra4', name: 'Boss4', tags: ['admin'] });
  uiMock.__test.queueResponse({ canceled: false, selection: 1 });
  uiMock.__test.queueResponse({ canceled: false, selection: 0 });
  uiMock.__test.queueResponse({ canceled: false, selection: 3 }); // delete
  uiMock.__test.queueResponse({ canceled: false, selection: 0 }); // sure: confirm
  uiMock.__test.queueResponse({ canceled: true });
  adminpanel(p); await flush(); await driveToggle(); await driveToggle(); await driveToggle(); await driveToggle();
  assert.equal(ReportDatabase.get('ReporterE').length, 0);
  assert.ok(p.messages.some((m) => String(m).includes('ลบข้อมูลสำเร็จ')));
});
