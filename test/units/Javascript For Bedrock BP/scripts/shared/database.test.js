// Behavioral test for shared/database.js. Run with: node test/unit.js database.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { Database } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/database.js';
import { __test, makePlayer, world } from '../../../../../test/units/mock/minecraft-server.js';

test('saveGlobal then loadGlobal round-trips JSON', () => {
   __test.reset();
   Database.saveGlobal('k1', { a: 1, b: [2, 3] });
   assert.equal(world.getDynamicProperty('k1'), JSON.stringify({ a: 1, b: [2, 3] }));
   __test.advanceTicks(1);
   assert.deepEqual(Database.loadGlobal('k1'), { a: 1, b: [2, 3] });
});

test('loadGlobal returns fallback for missing and for corrupt JSON', () => {
   __test.reset();
   assert.deepEqual(Database.loadGlobal('nope', { d: 1 }), { d: 1 });
   world.setDynamicProperty('bad', '{not json');
   assert.deepEqual(Database.loadGlobal('bad', { d: 2 }), { d: 2 });
});

test('loadGlobal returns fallback when stored JSON has the wrong shape', () => {
   __test.reset();
   world.setDynamicProperty('arr-under-object', '[1,2]');
   assert.deepEqual(Database.loadGlobal('arr-under-object', { d: 3 }), { d: 3 });
   world.setDynamicProperty('obj-under-array', '{"a":1}');
   assert.deepEqual(Database.loadGlobal('obj-under-array', []), []);
   world.setDynamicProperty('num-under-object', '42');
   assert.deepEqual(Database.loadGlobal('num-under-object', { d: 4 }), { d: 4 });
});

test('loadGlobal defaults fallback to {}', () => {
   __test.reset();
   assert.deepEqual(Database.loadGlobal('missing'), {});
});

test('loadPlayer reads the player dynamic property', () => {
   __test.reset();
   const p = makePlayer({ id: 'db-p1' });
   p.setDynamicProperty('inv', JSON.stringify({ sword: 1 }));
   __test.advanceTicks(1);
   assert.deepEqual(Database.loadPlayer(p, 'inv'), { sword: 1 });
   __test.advanceTicks(1);
   assert.deepEqual(Database.loadPlayer(p, 'absent', { z: 9 }), { z: 9 });
});
