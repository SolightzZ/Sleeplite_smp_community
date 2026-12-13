import test from 'node:test';
import assert from 'node:assert/strict';
import { packOffset } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/connectedScan/offset.js';

test('origin packs to the middle key', () => {
   assert.equal(packOffset(0, 0, 0, 10, 20), ((10 * 20) + 10) * 20 + 10);
});

test('relative offsets inside the range pack to different keys', () => {
   const half = 10;
   const stride = 20;
   const keys = new Set();

   for (let x = -2; x <= 2; x++) {
      for (let y = -2; y <= 2; y++) {
         for (let z = -2; z <= 2; z++) keys.add(packOffset(x, y, z, half, stride));
      }
   }

   assert.equal(keys.size, 5 * 5 * 5);
});

test('one step on each axis changes the key', () => {
   const base = packOffset(0, 0, 0, 10, 20);
   assert.notEqual(packOffset(1, 0, 0, 10, 20), base);
   assert.notEqual(packOffset(0, 1, 0, 10, 20), base);
   assert.notEqual(packOffset(0, 0, 1, 10, 20), base);
});
