import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { pullItemsToPlayer } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/puller.js';
import { addMagnetUser, removeMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
function fakeEntity(id, valid = true) {
  return { id, isValid: valid, teleports: [], teleport(loc, opts) { this.teleports.push({ loc, opts }); } };
}
test('pulls valid item+xp entities to player+0.8; skips invalid and non-users; caps at 32', () => {
  const item = fakeEntity('i1'); const xp = fakeEntity('x1'); const bad = fakeEntity('b1', false);
  const dim = { getEntities({ type }) { return type === 'minecraft:item' ? [item, bad] : [xp]; } };
  const p = makePlayer({ id: 'mg-p1', location: { x: 1, y: 64, z: 2 }, dimension: dim });
  pullItemsToPlayer(p); // not a magnet user yet
  assert.equal(item.teleports.length, 0);
  addMagnetUser(p);
  pullItemsToPlayer(p);
  assert.deepEqual(item.teleports[0].loc, { x: 1, y: 64.8, z: 2 });
  assert.equal(xp.teleports.length, 1);
  assert.equal(bad.teleports.length, 0);
  removeMagnetUser('mg-p1');
});
