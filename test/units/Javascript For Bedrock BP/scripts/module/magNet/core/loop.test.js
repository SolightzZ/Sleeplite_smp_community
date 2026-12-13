import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makeEntity, makePlayer } from '../../../../../mock/minecraft-server.js';
import { magnetTick } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/loop.js';
import { Registry } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/events/registry.js';
import { addMagnetUser, hasMagnetUser, removeMagnetUser } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/state.js';
function dimWith(items) {
  return {
    getEntities(opts) {
      if (!opts?.type) return [];
      return items.filter((i) => i.typeId === opts.type);
    },
  };
}
test('magnetTick teleports nearby item entity onto the registered user', () => {
  __test.resetWorldState();
  const itemEnt = makeEntity({ id: 'mg-item1', typeId: 'minecraft:item', location: { x: 3, y: 64, z: 0 } });
  itemEnt.teleports = [];
  const origTeleport = itemEnt.teleport.bind(itemEnt);
  itemEnt.teleport = (loc, opts) => { itemEnt.teleports.push(loc); return origTeleport(loc, opts); };
  const dim = dimWith([itemEnt]);
  const p = makePlayer({ id: 'mg-l1', name: 'Mag', location: { x: 0, y: 64, z: 0 }, dimension: dim });
  Registry.add(p); addMagnetUser(p);
  magnetTick();
  assert.equal(hasMagnetUser('mg-l1'), true, 'valid user stays registered');
  assert.ok(itemEnt.teleports.length >= 1, 'puller teleported the item');
  assert.equal(itemEnt.teleports[0].y, 64 + 0.8);
  assert.equal(itemEnt.teleports[0].x, 0);
  Registry.remove('mg-l1'); removeMagnetUser('mg-l1');
});
test('magnetTick removes stale user whose player is invalid, keeps processing others', () => {
  __test.resetWorldState();
  const ghost = makePlayer({ id: 'mg-l2', name: 'Ghost' });
  Registry.add(ghost); addMagnetUser(ghost);
  ghost.isValid = false;
  magnetTick();
  assert.equal(hasMagnetUser('mg-l2'), false);
  Registry.remove('mg-l2');
});
test('magnetTick with no users changes nothing', () => {
  __test.resetWorldState();
  magnetTick();
  assert.equal(hasMagnetUser('mg-none'), false);
});
test('magnetTick ignores users missing from Registry (entry undefined = not removed)', () => {
  __test.resetWorldState();
  const orphan = makePlayer({ id: 'mg-l3', name: 'Orphan' });
  addMagnetUser(orphan); // not in Registry
  magnetTick();
  assert.equal(hasMagnetUser('mg-l3'), true, 'source only removes when entry exists but player invalid');
  removeMagnetUser('mg-l3');
});
