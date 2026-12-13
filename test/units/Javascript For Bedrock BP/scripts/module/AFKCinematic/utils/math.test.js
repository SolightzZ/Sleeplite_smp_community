// Behavioral test for module/AFKCinematic/utils/math.js. Run with: node test/unit.js math.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { cloneVec3, cloneVec2, normalizeYaw, angleDiff, dist3, lerp3Into, rotateRelInto, hashString, faceTargetInto } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/utils/math.js';

test('cloneVec copies only x/y/z (Vec3) and x/y (Vec2)', () => {
   assert.deepEqual(cloneVec3({x:1,y:2,z:3,w:9}), {x:1,y:2,z:3});
   assert.deepEqual(cloneVec2({x:1,y:2,z:3}), {x:1,y:2});
});

test('normalizeYaw wraps into [-180,180)', () => {
   assert.equal(normalizeYaw(0), 0);
   assert.equal(normalizeYaw(180), -180);
   assert.equal(normalizeYaw(190), -170);
   assert.equal(normalizeYaw(-190), 170);
   assert.equal(normalizeYaw(360), 0);
});

test('angleDiff is the absolute wrapped difference', () => {
   assert.equal(angleDiff(10, 10), 0);
   assert.equal(angleDiff(350, 10), 20);
   assert.equal(angleDiff(-90, 90), 180);
});

test('dist3 is the 3D distance', () => {
   assert.equal(dist3({x:0,y:0,z:0},{x:3,y:4,z:0}), 5);
   assert.equal(dist3({x:1,y:2,z:3},{x:1,y:2,z:3}), 0);
});

test('lerp3Into writes into out and returns it', () => {
   const out = {x:0,y:0,z:0};
   const ret = lerp3Into(out, {x:0,y:0,z:0}, {x:10,y:20,z:30}, 0.5);
   assert.equal(ret, out);
   assert.deepEqual(out, {x:5,y:10,z:15});
});

test('rotateRelInto rotates forward/right by yaw', () => {
   const out = {x:0,y:0,z:0};
   rotateRelInto(out, 0, 2, 0, 3);
   assert.deepEqual(out, {x:0,y:3,z:2});
});

test('hashString is stable and unsigned', () => {
   assert.equal(hashString(''), 0);
   assert.equal(hashString('abc'), hashString('abc'));
   assert.notEqual(hashString('abc'), hashString('abd'));
   assert.ok(hashString('longer text here') >= 0);
});

test('faceTargetInto aims rotation at the target', () => {
   const rot = {pitch:0,yaw:0};
   const ret = faceTargetInto(rot, {x:0,y:64,z:0}, {x:0,y:74,z:10});
   assert.equal(ret, rot);
   assert.ok(rot.pitch < 0, 'looking up gives negative pitch, got ' + rot.pitch);
   assert.ok(Math.abs(rot.yaw) < 1e-9, 'straight +z target gives yaw 0, got ' + rot.yaw);
   faceTargetInto(rot, {x:0,y:64,z:0}, {x:10,y:64,z:0});
   assert.ok(Math.abs(Math.abs(rot.yaw) - 90) < 1e-9, '+x target gives |yaw| 90, got ' + rot.yaw);
});
