import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeItem, makeBlock, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerInteractWithBlock.js';

import { zoneDatabase } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/protection/core/database.js';

function seedZone(owner = 'ZoneOwner', flags = {}) {
   zoneDatabase.zones[owner] = {
      id: 'minecraft:overworld:5,64,5', dimension: 'minecraft:overworld',
      location: { x: 5, y: 64, z: 5 },
      start: { x: 0, y: 60, z: 0 }, end: { x: 10, y: 70, z: 10 },
      owner, members: [],
      flags: { break: true, place: true, interact: true, container: true, damage: false, ...flags },
   };
}

test('interact with chest in zone cancels for stranger, passes for admin; outside passes', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const chest = makeBlock({ typeId: 'minecraft:chest', location: { x: 5, y: 64, z: 5 } });
  const stranger = makePlayer({ id: 'rs-ib-s', name: 'Stranger' });
  const ev = { player: stranger, block: chest, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithBlock', ev);
  assert.equal(ev.cancel, true, 'container flag: stranger blocked (spawn-protection or zone)');

  const admin = makePlayer({ id: 'rs-ib-a', name: 'AdminP', tags: ['admin'] });
  const ev2 = { player: admin, block: chest, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithBlock', ev2);
  assert.equal(ev2.cancel, false);

  const farChest = makeBlock({ typeId: 'minecraft:chest', location: { x: 500, y: 64, z: 500 } });
  const ev3 = { player: stranger, block: farChest, cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithBlock', ev3);
  assert.equal(ev3.cancel, false, 'outside spawn and zone: passes');
});

test('anvil repair cancels, then next tick fixes damage, consumes iron, plays sound', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-anvil', name: 'Smith' });
  p._inventory.setItem(0, makeItem('minecraft:iron_ingot', { amount: 2 }));
  const anvil = makeBlock({ typeId: 'minecraft:damaged_anvil', location: { x: 500, y: 64, z: 9 }, states: { damage: 'slightly_damaged' } });
  const ev = { player: p, block: anvil, itemStack: makeItem('minecraft:iron_ingot', { amount: 2 }), cancel: false };
  __test.emit('beforeEvents', 'playerInteractWithBlock', ev);
  assert.equal(ev.cancel, true, 'anvil repair cancels vanilla interact');
  assert.equal(anvil.permutation.getState('damage'), 'slightly_damaged', 'repair deferred via system.run');
  __test.advanceTicks(1);
  assert.equal(anvil.permutation.getState('damage'), 'undamaged');
  assert.equal(p._inventory.getItem(0)?.amount, 1, 'one iron consumed');
  assert.ok(p.dimension.sounds.some((s) => s.sound === 'random.anvil_use'), 'anvil sound played');
});

test('after interact: door syncs matching neighbour open_bit', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-door', name: 'DoorP' });
  const stone = () => makeBlock({ typeId: 'minecraft:stone', location: { x: 9, y: 64, z: 9 } });
  const neighbour = makeBlock({ typeId: 'minecraft:oak_door', location: { x: 3, y: 64, z: 2 }, states: { 'minecraft:cardinal_direction': 'west', open_bit: false } });
  const door = makeBlock({ typeId: 'minecraft:oak_door', location: { x: 2, y: 64, z: 2 }, states: { 'minecraft:cardinal_direction': 'west', open_bit: true } });
  door.east = () => neighbour; door.west = stone; door.north = stone; door.south = stone;
  __test.emit('afterEvents', 'playerInteractWithBlock', { player: p, block: door });
  assert.equal(neighbour.permutation.getState('open_bit'), true, 'adjacent door synced to open');
});
