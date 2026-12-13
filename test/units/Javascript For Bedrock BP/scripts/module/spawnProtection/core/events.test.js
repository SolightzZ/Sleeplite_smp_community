import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBlock, makeDimension, makePlayer } from '../../../../../mock/minecraft-server.js';
import { EventSpawnProtec } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/events.js';
import { resetConfigSpawnProtec, updateConfigSpawnProtec } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
function spawnedBlock(x = 0, z = 0) {
  const dim = makeDimension('overworld');
  return makeBlock({ typeId: 'minecraft:stone', location: { x, y: 64, z }, dimension: dim });
}
test('edit handler cancels break/place inside zone for stranger, allows admin/outside', () => {
  resetConfigSpawnProtec();
  const stranger = makePlayer({ id: 'spe1', name: 'Stranger' });
  const breakEv = EventSpawnProtec.edit('break');
  const ev1 = { block: spawnedBlock(), player: stranger, cancel: false };
  breakEv(ev1);
  assert.equal(ev1.cancel, true);
  const admin = makePlayer({ id: 'spe2', name: 'Admin', tags: ['admin'] });
  const ev2 = { block: spawnedBlock(), player: admin, cancel: false };
  breakEv(ev2);
  assert.equal(ev2.cancel, false);
  const ev3 = { block: spawnedBlock(500, 0), player: stranger, cancel: false };
  breakEv(ev3);
  assert.equal(ev3.cancel, false);
  const ev4 = { block: spawnedBlock(), player: stranger, cancel: true };
  breakEv(ev4);
  assert.equal(ev4.cancel, true);
});
test('interact cancels container inside zone; explosion cancels inside, no-source overworld cancels', () => {
  resetConfigSpawnProtec();
  const stranger = makePlayer({ id: 'spe3', name: 'Stranger' });
  const ev = { block: spawnedBlock(), player: stranger, cancel: false };
  EventSpawnProtec.interact(ev);
  assert.equal(ev.cancel, true);
  const dim = makeDimension('overworld');
  const boom = { dimension: dim, source: { location: { x: 0, y: 64, z: 0 } }, cancel: false };
  EventSpawnProtec.explosion(boom);
  assert.equal(boom.cancel, true);
  const boomOut = { dimension: dim, source: { location: { x: 500, y: 64, z: 0 } }, cancel: false };
  EventSpawnProtec.explosion(boomOut);
  assert.equal(boomOut.cancel, false);
  const boomNoSrc = { dimension: dim, source: null, cancel: false };
  EventSpawnProtec.explosion(boomNoSrc);
  assert.equal(boomNoSrc.cancel, true);
  updateConfigSpawnProtec({ flags: { explosion: true } });
  const boom2 = { dimension: dim, source: { location: { x: 0, y: 64, z: 0 } }, cancel: false };
  EventSpawnProtec.explosion(boom2);
  assert.equal(boom2.cancel, false);
  resetConfigSpawnProtec();
});
