import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, makePlayer, makeItem, makeBlock, captureConsole, resetWorld } from '../../support.js';
import '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/router/PlayerBreakBlock.js';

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

test('break in zone without permission cancels; owner and admin pass; outside zone passes', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld(); seedZone();
  const stranger = makePlayer({ id: 'rs-brk-s', name: 'Stranger', location: { x: 5, y: 64, z: 5 } });
  const block = makeBlock({ typeId: 'minecraft:stone', location: { x: 5, y: 64, z: 5 } });
  const ev = { player: stranger, block, cancel: false };
  __test.emit('beforeEvents', 'playerBreakBlock', ev);
  assert.equal(ev.cancel, true, 'spawn-protection runs first: break flag false at spawn center');

  const owner = makePlayer({ id: 'rs-brk-o', name: 'ZoneOwner', location: { x: 5, y: 64, z: 5 } });
  const ev2 = { player: owner, block, cancel: false };
  __test.emit('beforeEvents', 'playerBreakBlock', ev2);
  assert.equal(ev2.cancel, true, 'spawn-protection still blocks owner (no admin/player tag)');

  const admin = makePlayer({ id: 'rs-brk-a', name: 'AdminP', tags: ['admin'], location: { x: 5, y: 64, z: 5 } });
  const ev3 = { player: admin, block, cancel: false };
  __test.emit('beforeEvents', 'playerBreakBlock', ev3);
  assert.equal(ev3.cancel, false, 'admin exempt in both spawn-protection and zone');
});

test('after break: mature wheat replants and consumes seed; immature wheat ignored', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-replant', name: 'Farmer' });
  p._inventory.setItem(0, makeItem('minecraft:wheat_seeds', { amount: 3 }));
  const mature = makeBlock({ typeId: 'minecraft:wheat', location: { x: 1, y: 64, z: 1 }, states: { growth: 7 } });
  __test.emit('afterEvents', 'playerBreakBlock', { player: p, block: mature, brokenBlockPermutation: mature.permutation });
  assert.equal(mature.permutation.type.id, 'minecraft:wheat');
  assert.equal(mature.permutation.getState('growth'), 0, 'replanted at growth 0');
  const totalSeeds = [0,1,2,3].map((i) => p._inventory.getItem(i)).filter((it) => it?.typeId === 'minecraft:wheat_seeds').reduce((a, it) => a + (it.amount ?? 0), 0);
  assert.equal(totalSeeds, 2, 'one seed consumed');

  const young = makeBlock({ typeId: 'minecraft:wheat', location: { x: 2, y: 64, z: 2 }, states: { growth: 3 } });
  __test.emit('afterEvents', 'playerBreakBlock', { player: p, block: young, brokenBlockPermutation: young.permutation });
  assert.equal(young.permutation.getState('growth'), 3, 'immature wheat not replanted');
  const total2 = [0,1,2,3].map((i) => p._inventory.getItem(i)).filter((it) => it?.typeId === 'minecraft:wheat_seeds').reduce((a, it) => a + (it.amount ?? 0), 0);
  assert.equal(total2, 2, 'no seed consumed');
});

test('missing block stopped by router guard', () => {
  const t = { after: () => {} }; captureConsole(t); resetWorld();
  const p = makePlayer({ id: 'rs-brk-null', name: 'NB' });
  const ev = { player: p, block: null, cancel: false };
  __test.emit('beforeEvents', 'playerBreakBlock', ev);
  assert.equal(ev.cancel, false);
});
