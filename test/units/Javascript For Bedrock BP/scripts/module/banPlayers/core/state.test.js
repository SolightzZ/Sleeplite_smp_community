import test from 'node:test';
import assert from 'node:assert/strict';
import { BanState } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/core/state.js';
import { nowUnix } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/datetime.js';
const now = nowUnix();
function entry(expiresAt, extra = {}) { return { reason: 'Scam', duration: 3600, expiresAt, bannedBy: 'Admin', at: now, ...extra }; }
test('rebuildCache keeps permanent and unexpired, drops expired', () => {
  BanState.rebuildCache({ Perm: entry(0, { duration: 0 }), Future: entry(now + 3600), Past: entry(now - 10) });
  const all = BanState.getAllBans();
  const names = all.map((b) => b.name).sort();
  assert.deepEqual(names, ['Future', 'Perm']);
  const perm = all.find((b) => b.name === 'Perm');
  assert.equal(perm.reason, 'Scam');
  assert.equal(perm.bannedBy, 'Admin');
  assert.equal(typeof perm.expiresAt, 'number');
});
test('rebuildCache with empty data clears previous cache', () => {
  BanState.rebuildCache({ A: entry(0, { duration: 0 }) });
  assert.equal(BanState.getAllBans().length, 1);
  BanState.rebuildCache({});
  assert.deepEqual(BanState.getAllBans(), []);
});
test('getAllBans returns copies: mutating result does not change cache', () => {
  BanState.rebuildCache({ CopyMe: entry(0, { duration: 0, reason: 'Orig' }) });
  const [copy] = BanState.getAllBans();
  copy.reason = 'Changed';
  assert.equal(BanState.getAllBans()[0].reason, 'Orig');
  BanState.rebuildCache({});
});
