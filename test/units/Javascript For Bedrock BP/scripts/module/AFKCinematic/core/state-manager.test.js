// Behavioral test for module/AFKCinematic/core/state-manager.js. Run with: node test/unit.js state-manager.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureState, refreshBaseline, hasMoved, buildSequence } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state-manager.js';
import { playerStates, blockCache } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/state.js';
import { SHOT_LIBRARY } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/shots.js';
import { makePlayer } from '../../../../../mock/minecraft-server.js';

test('ensureState creates one state per player and reuses it', () => {
   playerStates.clear();
   const p = makePlayer({ id: 'sm1', location: {x:1,y:64,z:2}, rotation: {x:10,y:45} });
   const s = ensureState(p);
   assert.equal(s.isAfk, false);
   assert.equal(s.idleSeconds, 300);
   assert.deepEqual(s.lastPosition, {x:1,y:64,z:2});
   assert.equal(s.baseYaw, 45);
   assert.equal(ensureState(p), s);
   playerStates.delete(p.id);
});

test('hasMoved detects position, rotation and dimension changes', () => {
   playerStates.clear();
   const p = makePlayer({ id: 'sm2', location: {x:0,y:64,z:0}, rotation: {x:0,y:0} });
   const s = ensureState(p);
   assert.equal(hasMoved(p, s), false);
   p.location = {x:5,y:64,z:0};
   assert.equal(hasMoved(p, s), true);
   p.location = {x:0,y:64,z:0};
   p.getRotation = () => ({x:0,y:10});
   assert.equal(hasMoved(p, s), true);
   p.getRotation = () => ({x:0,y:0});
   p.dimension = { id: 'minecraft:nether' };
   assert.equal(hasMoved(p, s), true);
   playerStates.delete('sm2');
});

test('refreshBaseline updates position/rotation and clears old-dimension block cache', () => {
   playerStates.clear(); blockCache.clear();
   const p = makePlayer({ id: 'sm3', location: {x:0,y:64,z:0}, rotation:{x:0,y:0} });
   const s = ensureState(p);
   blockCache.set('minecraft:overworld:1,2,3', 'minecraft:stone');
   blockCache.set('minecraft:nether:1,2,3', 'minecraft:stone');
   p.location = {x:9,y:64,z:9};
   p.dimension = { id: 'minecraft:nether' };
   refreshBaseline(p, s);
   assert.deepEqual(s.lastPosition, {x:9,y:64,z:9});
   assert.equal(s.dimensionId, 'minecraft:nether');
   assert.equal(blockCache.has('minecraft:overworld:1,2,3'), false);
   assert.equal(blockCache.has('minecraft:nether:1,2,3'), true);
   playerStates.delete('sm3');
});

test('buildSequence mirrors shots by seed and wraps yaw', () => {
   const seq = buildSequence(0, 0, SHOT_LIBRARY);
   assert.equal(seq.length, SHOT_LIBRARY.length);
   assert.equal(seq[0].yaw, SHOT_LIBRARY[0].yawOffset || 0);
   const mirrored = buildSequence(0, 1, SHOT_LIBRARY);
   assert.equal(mirrored[0].targetRight, -(SHOT_LIBRARY[0].targetRight ?? 0));
});
