// Behavioral test for module/banPlayers/utils/format.js. Run with: node test/unit.js format.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, formatRemaining, formatDate } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/utils/format.js';

test('formatDuration composes day/hour/minute/second parts', () => {
   assert.equal(formatDuration(0), 'ถาวร');
   assert.equal(formatDuration(-5), 'ถาวร');
   assert.equal(formatDuration(7), '7 วินาที');
   assert.equal(formatDuration(90), '1 นาที 30 วินาที');
   assert.equal(formatDuration(3661), '1 ชั่วโมง 1 นาที 1 วินาที');
   assert.equal(formatDuration(86400 + 3600), '1 วัน 1 ชั่วโมง');
   assert.equal(formatDuration(60), '1 นาที');
});
test('formatRemaining says expired in the past and formats the future', () => {
   const now = Math.floor(Date.now() / 1000);
   assert.equal(formatRemaining(now - 10), 'หมดอายุ');
   assert.equal(formatRemaining(now + 120).includes('2 นาที'), true);
});
test('formatDate renders dd/mm/yyyy HH:mm in Thai time', () => {
   const ts = Math.floor(Date.UTC(2026, 0, 2, 0, 0) / 1000); // 00:00 UTC = 07:00 TH
   assert.equal(formatDate(ts), '02/01/2026 07:00');
});
