// Behavioral test for module/banPlayers/utils/validation.js. Run with: node test/unit.js validation.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin, requireAdmin, cmdResult, validateDuration, validatePlayerName, validateCommandTargets, getOrValidateDuration } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/utils/validation.js';
import { makePlayer, CustomCommandStatus } from '../../../../../../../test/units/mock/minecraft-server.js';

test('isAdmin reads the admin tag only', () => {
   assert.equal(isAdmin({ hasTag: (t) => t === 'admin' }), true);
   assert.equal(isAdmin({ hasTag: () => false }), false);
   assert.equal(isAdmin(null), false);
   assert.equal(isAdmin({}), false);
});
test('requireAdmin needs a valid player with the tag', () => {
   const admin = makePlayer({ tags: ['admin'] });
   const user = makePlayer({ tags: [] });
   assert.equal(requireAdmin({ sourceEntity: admin }), admin);
   assert.equal(requireAdmin({ sourceEntity: user }), null);
   assert.equal(requireAdmin({ sourceEntity: null }), null);
   assert.equal(requireAdmin(null), null);
});
test('cmdResult carries the right statuses', () => {
   assert.equal(cmdResult.success.status, CustomCommandStatus.Success);
   const f = cmdResult.failure('nope');
   assert.equal(f.status, CustomCommandStatus.Failure);
   assert.equal(f.message, 'nope');
});
test('validateDuration parses every unit and perm aliases', () => {
   assert.deepEqual(validateDuration('perm'), { ok: true, seconds: 0 });
   assert.deepEqual(validateDuration('PERMANENT'), { ok: true, seconds: 0 });
   assert.deepEqual(validateDuration('0'), { ok: true, seconds: 0 });
   assert.deepEqual(validateDuration('30'), { ok: true, seconds: 30 });
   assert.deepEqual(validateDuration('30s'), { ok: true, seconds: 30 });
   assert.deepEqual(validateDuration('10m'), { ok: true, seconds: 600 });
   assert.deepEqual(validateDuration('7h'), { ok: true, seconds: 7 * 3600 });
   assert.deepEqual(validateDuration('7d'), { ok: true, seconds: 7 * 86400 });
   assert.deepEqual(validateDuration('2w'), { ok: true, seconds: 2 * 604800 });
   assert.deepEqual(validateDuration('3mo'), { ok: true, seconds: 3 * 2592000 });
   assert.deepEqual(validateDuration('1y'), { ok: true, seconds: 31536000 });
   assert.deepEqual(validateDuration(' 5 M '), { ok: true, seconds: 300 });
});
test('validateDuration rejects bad input', () => {
   for (const bad of ['', 'abc', '-5m', '0m', '1.5h', 'm', null, 42, undefined]) {
      assert.equal(validateDuration(bad).ok, false, String(bad));
   }
});
test('validatePlayerName enforces 3-16 chars and charset', () => {
   assert.equal(validatePlayerName('Steve_1'), true);
   assert.equal(validatePlayerName('AB'), false);
   assert.equal(validatePlayerName('a'.repeat(16)), true);
   assert.equal(validatePlayerName('a'.repeat(17)), false);
   assert.equal(validatePlayerName('bad-name!'), false);
   assert.equal(validatePlayerName(''), false);
   assert.equal(validatePlayerName(null), false);
   assert.equal(validatePlayerName(123), false);
});
test('validateCommandTargets excludes empties/invalid and rejects admin targets', () => {
   const u = makePlayer({ id: 'v1' });
   const admin = makePlayer({ id: 'v2', tags: ['admin'] });
   assert.equal(validateCommandTargets([], 'แบน').ok, false);
   assert.equal(validateCommandTargets(null, 'แบน').ok, false);
   assert.equal(validateCommandTargets('nope', 'แบน').ok, false);
   const good = validateCommandTargets([u], 'แบน');
   assert.equal(good.ok, true);
   assert.deepEqual(good.targets, [u]);
   const blocked = validateCommandTargets([u, admin], 'เตะ');
   assert.equal(blocked.ok, false);
   assert.match(blocked.error, /เตะ/);
});
test('getOrValidateDuration falls back to default only for empty input', () => {
   assert.deepEqual(getOrValidateDuration(undefined, 99), { ok: true, seconds: 99 });
   assert.deepEqual(getOrValidateDuration('  ', 99), { ok: true, seconds: 99 });
   assert.deepEqual(getOrValidateDuration('2h', 99), { ok: true, seconds: 7200 });
   assert.equal(getOrValidateDuration('junk', 99).ok, false);
});
