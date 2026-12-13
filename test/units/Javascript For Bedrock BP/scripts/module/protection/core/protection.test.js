import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeItem, makePlayer } from '../../../../../mock/minecraft-server.js';
import { applyMemberChange, commitAdminDeleteZone, commitAdminTeleport, commitCreateZone, commitDeleteZone, getMemberChangeOptions, getZoneFlags, prepareAdminZoneList, prepareCreateZone, prepareDeleteZone, setZoneFlags } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/protection.js';
import { Config } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/config.js';
import { zoneDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
async function flush(n = 80) { for (let i = 0; i < n; i++) await Promise.resolve(); }
function seedZone(owner = 'Owner') {
  zoneDatabase.zones[owner] = { id: 'z-' + owner, dimension: 'minecraft:overworld', location: { x: 0, y: 64, z: 0 }, start: { x: -15, y: 49, z: -15 }, end: { x: 15, y: 79, z: 15 }, owner, members: [], flags: { ...Config.DefaultFlags } };
  return zoneDatabase.zones[owner];
}
function diamondBlocks(p) {
  let n = 0;
  for (let i = 0; i < 36; i++) { const it = p._inventory.getItem(i); if (it?.typeId === 'minecraft:diamond_block') n += it.amount ?? 0; }
  return n;
}
test('prepare+commit create without diamond block warns, creates nothing, keeps inventory', async () => {
  __test.resetWorldState();
  const poor = makePlayer({ id: 'pr1', name: 'Poor', location: { x: 0, y: 63, z: 0 } });
  const zone = prepareCreateZone(poor);
  assert.ok(zone, 'prepare passes validation');
  commitCreateZone(poor, zone); await flush(); __test.advanceTicks(2); await flush();
  assert.equal(zoneDatabase.zones['Poor'], undefined);
  assert.ok(poor.messages.length >= 1);
});
test('prepare+commit create with diamond block creates the zone exactly once and consumes one block', async () => {
  __test.resetWorldState(); delete zoneDatabase.zones['Rich'];
  const rich = makePlayer({ id: 'pr2', name: 'Rich', location: { x: 0, y: 63, z: 0 } });
  rich._inventory.setItem(0, makeItem('minecraft:diamond_block', { amount: 2 }));
  const zone = prepareCreateZone(rich);
  assert.ok(zone);
  commitCreateZone(rich, zone); await flush(); __test.advanceTicks(2); await flush();
  const created = zoneDatabase.zones['Rich'];
  assert.ok(created, `zone created, messages: ${rich.messages.join(' | ')}`);
  assert.equal(created.owner, 'Rich');
  assert.equal(created.dimension, 'minecraft:overworld');
  assert.ok(created.start && created.end, 'zone has bounds');
  assert.equal(diamondBlocks(rich), 1, 'exactly one diamond block consumed');
  delete zoneDatabase.zones['Rich'];
});
test('delete prepare/commit; member options and flags getter/setter; admin prepare/commit', async () => {
  __test.resetWorldState();
  seedZone('Owner');
  const owner = makePlayer({ id: 'pr3', name: 'Owner', location: { x: 0, y: 63, z: 0 } });
  assert.equal(prepareDeleteZone(owner), true);
  commitDeleteZone(owner); await flush(); __test.advanceTicks(2); await flush();
  assert.equal(zoneDatabase.zones['Owner'], undefined, 'zone deleted after commit');
  seedZone('Owner');
  assert.deepEqual(getMemberChangeOptions(owner), [], 'no other players registered');
  const flags = getZoneFlags(owner);
  assert.equal(flags.break, true);
  setZoneFlags(owner, [false, true, true, true, true]);
  assert.equal(zoneDatabase.zones['Owner'].flags.break, false);
  assert.equal(zoneDatabase.zones['Owner'].flags.damage, true);
  const admin = makePlayer({ id: 'pr4', name: 'AdminZ', tags: ['admin'] });
  assert.deepEqual(prepareAdminZoneList(admin), ['Owner']);
  assert.equal(prepareAdminZoneList(owner), null, 'non-admin rejected');
  commitAdminTeleport(admin, 'Owner'); await flush();
  commitAdminDeleteZone(admin, 'Owner'); await flush();
  assert.equal(zoneDatabase.zones['Owner'], undefined, 'admin delete removed the zone');
  delete zoneDatabase.zones['Owner'];
});
test('prepareCreateZone overlapping another zone in same dimension creates nothing and keeps diamond block', async () => {
  __test.resetWorldState();
  seedZone('Other');
  const p = makePlayer({ id: 'pr5', name: 'Overlap', location: { x: 0, y: 63, z: 0 } });
  p._inventory.setItem(0, makeItem('minecraft:diamond_block', { amount: 1 }));
  assert.equal(prepareCreateZone(p), null); await flush();
  assert.equal(zoneDatabase.zones['Overlap'], undefined);
  assert.equal(diamondBlocks(p), 1, 'diamond block not consumed on overlap');
  assert.ok(p.messages.some((m) => String(m).includes('ซ้อนทับ')), p.messages.join(' | '));
  delete zoneDatabase.zones['Other'];
});
test('prepare+commit create near another zone but different dimension is allowed', async () => {
  __test.resetWorldState();
  seedZone('OtherN');
  const p = makePlayer({ id: 'pr6', name: 'NetherGuy', location: { x: 0, y: 63, z: 0 } });
  p.dimension = { id: 'minecraft:nether' };
  p._inventory.setItem(0, makeItem('minecraft:diamond_block', { amount: 1 }));
  const zone = prepareCreateZone(p);
  assert.ok(zone);
  commitCreateZone(p, zone); await flush(); __test.advanceTicks(2); await flush();
  const created = zoneDatabase.zones['NetherGuy'];
  assert.ok(created, 'zone created in nether, messages: ' + p.messages.join(' | '));
  assert.equal(created.dimension, 'minecraft:nether');
  delete zoneDatabase.zones['OtherN']; delete zoneDatabase.zones['NetherGuy'];
});
test('applyMemberChange adds then rejects duplicate; add beyond MaxFriends rejected', () => {
  __test.resetWorldState();
  const zone = seedZone('Owner2');
  const owner = makePlayer({ id: 'pr7', name: 'Owner2', location: { x: 0, y: 63, z: 0 } });
  applyMemberChange(owner, 0, 'Alice');
  assert.deepEqual(zone.members, ['Alice']);
  applyMemberChange(owner, 0, 'Alice');
  assert.equal(zone.members.filter((m) => m === 'Alice').length, 1, 'duplicate member not added');
  assert.ok(owner.messages.some((m) => String(m).includes('เป็นสมาชิกอยู่แล้ว')));
  zone.members = ['A', 'B', 'C', 'D']; // MaxFriends = 4
  applyMemberChange(owner, 0, 'Alice');
  assert.equal(zone.members.length, 4, 'full member list unchanged');
  assert.ok(owner.messages.some((m) => String(m).includes('สมาชิกเต็ม')));
  delete zoneDatabase.zones['Owner2'];
});
test('applyMemberChange removes non-member rejected, member removed on delete action', () => {
  __test.resetWorldState();
  const zone = seedZone('Owner3');
  zone.members = ['Bob'];
  const owner = makePlayer({ id: 'pr9', name: 'Owner3', location: { x: 0, y: 63, z: 0 } });
  applyMemberChange(owner, 1, 'Carol');
  assert.deepEqual(zone.members, ['Bob']);
  assert.ok(owner.messages.some((m) => String(m).includes('ไม่ได้เป็นสมาชิก')));
  applyMemberChange(owner, 1, 'Bob');
  assert.deepEqual(zone.members, []);
  delete zoneDatabase.zones['Owner3'];
});
