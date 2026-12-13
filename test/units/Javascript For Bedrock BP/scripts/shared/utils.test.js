// Behavioral test for shared/utils.js. Run with: node test/unit.js utils.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { addSound } from '../../../../../behavior_packs/Javascript For Bedrock BP/scripts/shared/utils.js';
import { makePlayer } from '../../../../../test/units/mock/minecraft-server.js';

test('addSound plays the sound in front of the player', () => {
   const p = makePlayer({ id: 'snd1', location: { x: 10, y: 64, z: 10 }, viewDirection: { x: 1, y: 0, z: 0 } });
   addSound(p, 'random.levelup', { volume: 0.5 });
   assert.equal(p.dimension.sounds.length, 1);
   assert.equal(p.dimension.sounds[0].sound, 'random.levelup');
   assert.deepEqual(p.dimension.sounds[0].location, { x: 11, y: 64, z: 10 });
});

test('addSound does not throw for a missing or departed player', () => {
   assert.doesNotThrow(() => addSound(null, 'random.levelup'));
   const p = makePlayer({ id: 'snd2', isValid: false, location: { x: 0, y: 64, z: 0 }, viewDirection: { x: 1, y: 0, z: 0 } });
   assert.doesNotThrow(() => addSound(p, 'random.levelup'));
   assert.equal(p.dimension.sounds.length, 0);
});
