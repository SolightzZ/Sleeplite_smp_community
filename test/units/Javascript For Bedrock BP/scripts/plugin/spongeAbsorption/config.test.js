import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DISTANCE, SPONGE, WATER } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/spongeAbsorption/config.js';

test('sponge plugin ids and reach are stable', () => {
   assert.equal(SPONGE, 'minecraft:sponge');
   assert.equal(WATER, 'minecraft:water');
   assert.equal(MAX_DISTANCE, 6);
});
