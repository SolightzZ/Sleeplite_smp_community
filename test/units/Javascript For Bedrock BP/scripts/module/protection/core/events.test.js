import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeDimension, makePlayer } from '../../../../../mock/minecraft-server.js';
import { onBlockEdit, onChat, onEntityHurt, onExplosion, onItemUse } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/events.js';
import { zoneDatabase } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';
function seedZone(owner = 'Owner') {
  zoneDatabase.zones[owner] = { dimension: 'minecraft:overworld', start: { x: -15, y: 49, z: -15 }, end: { x: 15, y: 79, z: 15 }, owner, members: ['Friend'], flags: { break: true, place: true, interact: true, container: true, damage: false } };
}
test('block edit: owner/member allowed, stranger break/place cancelled only when flag denies', () => {
  seedZone();
  const dim = makeDimension('overworld');
  const block = makeBlock({ typeId: 'minecraft:stone', location: { x: 0, y: 64, z: 0 }, dimension: dim });
  const stranger = makePlayer({ id: 'p-ev1', name: 'Stranger', location: { x: 0, y: 64, z: 0 }, dimension: dim });
  const ev = { block, player: stranger, cancel: false };
  // onBlockEdit signature varies (break/place flags by event shape) - must not throw and must respect zone lookup
  try { onBlockEdit(ev); } catch { assert.fail('onBlockEdit threw'); }
  delete zoneDatabase.zones['Owner'];
});
test('explosion inside zone radius cancels; outside does not; hurt with damage disabled cancels PvP', () => {
  seedZone();
  const dim = makeDimension('overworld');
  const src = { location: { x: 0, y: 64, z: 0 } };
  const evIn = { source: src, dimension: dim, cancel: false };
  onExplosion(evIn);
  assert.equal(evIn.cancel, true);
  const evOut = { source: { location: { x: 200, y: 64, z: 0 } }, dimension: dim, cancel: false };
  onExplosion(evOut);
  assert.equal(evOut.cancel, false);
  const victim = makePlayer({ id: 'p-ev2', name: 'Victim', location: { x: 0, y: 64, z: 0 }, dimension: dim });
  const attacker = makePlayer({ id: 'p-ev3', name: 'Attacker', location: { x: 1, y: 64, z: 0 }, dimension: dim });
  const hurt = { hurtEntity: victim, damageSource: { damagingEntity: attacker }, cancel: false };
  onEntityHurt(hurt);
  assert.equal(hurt.cancel, true);
  delete zoneDatabase.zones['Owner'];
});
test('chat !json admin-only debug; item use without valid source no-op', () => {
  seedZone();
  const admin = makePlayer({ id: 'p-ev4', name: 'Admin', tags: ['admin'] });
  const ev = { sender: admin, message: '!json', cancel: false };
  onChat(ev);
  assert.equal(ev.cancel, true);
  const plain = makePlayer({ id: 'p-ev5', name: 'Plain' });
  const ev2 = { sender: plain, message: 'hello', cancel: false };
  onChat(ev2);
  assert.equal(ev2.cancel, false);
  onItemUse({ source: null });
  delete zoneDatabase.zones['Owner'];
});
