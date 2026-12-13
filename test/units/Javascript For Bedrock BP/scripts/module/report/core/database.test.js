import test from 'node:test';
import assert from 'node:assert/strict';
import { ReportDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/core/database.js';
test('add/get/update/reply/delete lifecycle with validation and max 10', () => {
  ReportDatabase.add('Steve', '  Bug title  ', '  Body text  ');
  let rows = ReportDatabase.get('Steve');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].t, 'Bug title');
  assert.equal(rows[0].b, 'Body text');
  assert.ok(typeof rows[0].d === 'string' && rows[0].d.length > 0);
  ReportDatabase.add('Steve', '', 'x'); // invalid ignored
  ReportDatabase.add('', 't', 'b');
  assert.equal(ReportDatabase.get('Steve').length, 1);
  ReportDatabase.update('Steve', 0, 'New title', 'New body');
  rows = ReportDatabase.get('Steve');
  assert.equal(rows[0].t, 'New title');
  assert.match(rows[0].d, /edit/);
  ReportDatabase.reply('Steve', 0, '  Admin reply  ');
  assert.equal(ReportDatabase.get('Steve')[0].r, 'Admin reply');
  ReportDatabase.reply('Steve', 0, '');
  assert.equal(ReportDatabase.get('Steve')[0].r, 'Admin reply');
  for (let i = 0; i < 15; i++) ReportDatabase.add('Steve', 't' + i, 'b' + i);
  assert.equal(ReportDatabase.get('Steve').length, 10); // capped
  assert.ok(ReportDatabase.getAll()['Steve']);
  ReportDatabase.delete('Steve', 0);
  assert.equal(ReportDatabase.get('Steve').length, 9);
  while (ReportDatabase.get('Steve').length) ReportDatabase.delete('Steve', 0);
  assert.equal(ReportDatabase.get('Steve').length, 0);
  assert.equal(ReportDatabase.getAll()['Steve'], undefined);
  ReportDatabase.delete('Nobody', 0);
  ReportDatabase.update('Nobody', 0, 'x', 'y');
});
