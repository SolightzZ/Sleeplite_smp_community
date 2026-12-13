// Behavioral test for module/nametag/utils/player.js. Run with: node test/unit.js player.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidPlayer } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/nametag/utils/player.js';
import { makePlayer } from '../../../../../../../test/units/mock/minecraft-server.js';

test('isValidPlayer re-exports pisPlayer: needs player type + valid', () => {
   assert.equal(isValidPlayer(makePlayer({ id: 'up1' })), true);
   const z = makePlayer({ id: 'up2' }); z.typeId = 'minecraft:zombie';
   assert.equal(isValidPlayer(z), false);
   const dead = makePlayer({ id: 'up3' }); dead.isValid = false;
   assert.equal(isValidPlayer(dead), false);
   assert.equal(isValidPlayer(null), false);
});
