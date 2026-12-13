// Unit test for the shared date helpers of the main pack.
// Run with: node test/unit.js datetime

import test from 'node:test';
import assert from 'node:assert/strict';

import {
   formatThaiDate,
   formatThaiDateTime,
   parseThaiDateKey,
   thaiDateKey,
} from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/datetime.js';

// 2026-12-11 20:00 UTC is 2026-12-12 03:00 in Thailand (UTC+7).
const LATE_UTC = new Date('2026-12-11T20:00:00Z');

test('formatThaiDate uses the Thailand day', () => {
   assert.equal(formatThaiDate('yyyy-mm-dd', LATE_UTC), '2026-12-12');
   assert.equal(formatThaiDate('dd/mm/yyyy HH:nn', LATE_UTC), '12/12/2026 03:00');
});

test('thaiDateKey gives a dd/mm/yyyy key', () => {
   assert.equal(thaiDateKey(LATE_UTC), '12/12/2026');
});

test('parseThaiDateKey reads the key back as UTC midnight', () => {
   assert.equal(parseThaiDateKey('12/12/2026'), Date.UTC(2026, 11, 12));
});

test('formatThaiDateTime prints dd/mm/yyyy HH:nn', () => {
   assert.equal(formatThaiDateTime(Date.UTC(2026, 11, 12) / 1000), '12/12/2026 07:00');
});
