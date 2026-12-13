import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../../../mock/minecraft-server.js';

import { formatThaiDateTime, nowUnix, pad2 } from '../../../../../behavior_packs/Economy-Addon/scripts/shared/datetime.js';
test('pad2, nowUnix close to Date.now, Thai UTC+7 formatting', () => {
  assert.equal(pad2(3), '03');
  assert.equal(pad2(12), '12');
  assert.ok(Math.abs(nowUnix() - Math.floor(Date.now() / 1000)) <= 1);
  // 2024-01-01T00:00:00Z + 7h = 07:00 same day
  assert.equal(formatThaiDateTime(1704067200), '01/01/2024 07:00');
  assert.match(formatThaiDateTime(), /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
});
