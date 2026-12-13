// Behavioral test for module/AFKCinematic/config.js. Run with: node test/unit.js config.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, PASS_THROUGH_BLOCKS } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/config.js';
import { SHOT_LIBRARY } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/shots.js';

test('CONFIG holds the exact tuning values the cinematic uses', () => {
   assert.equal(CONFIG.defaultIdleSeconds, 300);
   assert.equal(CONFIG.warningSeconds, 5);
   assert.equal(CONFIG.movementTolerance, 0.15);
   assert.equal(CONFIG.rotationTolerance, 3.0);
   assert.equal(CONFIG.cinematicFov, 30);
   assert.equal(CONFIG.schedulerBudget, 2);
   assert.equal(CONFIG.blockCacheTTL, 400);
});

test('PASS_THROUGH_BLOCKS lists air/fluids/plants and is a Set', () => {
   assert.ok(PASS_THROUGH_BLOCKS instanceof Set);
   for (const id of ['minecraft:air','minecraft:water','minecraft:lava','minecraft:tall_grass','minecraft:snow_layer']) {
      assert.ok(PASS_THROUGH_BLOCKS.has(id), id);
   }
   assert.equal(PASS_THROUGH_BLOCKS.has('minecraft:stone'), false);
});

test('SHOT_LIBRARY ids are unique and numeric fields are sane', () => {
   const ids = SHOT_LIBRARY.map((s) => s.id);
   assert.equal(new Set(ids).size, ids.length, 'duplicate shot id: ' + ids.filter((id, i) => ids.indexOf(id) !== i).join(','));
   for (const s of SHOT_LIBRARY) {
      assert.ok(Number.isFinite(s.distance) && s.distance >= 0, s.id + ' distance');
      assert.ok(Number.isFinite(s.height) && s.height > 0, s.id + ' height');
      assert.ok(Number.isFinite(s.duration) && s.duration > 0, s.id + ' duration');
      assert.ok(Number.isFinite(s.testUp ?? s.targetUp), s.id + ' targetUp');
   }
});

test('SHOT_LIBRARY shots have the fields the camera frame needs', () => {
   assert.ok(Array.isArray(SHOT_LIBRARY) && SHOT_LIBRARY.length > 10);
   for (const s of SHOT_LIBRARY) {
      assert.equal(typeof s.id, 'string');
      assert.equal(typeof s.duration, 'number');
      assert.ok(s.duration > 0);
      assert.equal(typeof s.distance, 'number');
   }
});
