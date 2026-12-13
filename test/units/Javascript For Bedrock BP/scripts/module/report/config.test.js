import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, LIMITS } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/report/config.js';
test('exact limits', () => {
  assert.deepEqual(CONFIG, { maxReports: 10, dbKey: 'server_reports_data' });
  assert.deepEqual(LIMITS, { title: 100, body: 2000, reply: 500 });
});
