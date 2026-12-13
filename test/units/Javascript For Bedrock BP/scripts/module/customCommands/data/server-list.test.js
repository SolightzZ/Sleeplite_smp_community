// Behavioral test for module/customCommands/data/server-list.js. Run with: node test/unit.js server-list.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVER_LIST } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/data/server-list.js';

test('SERVER_LIST has 7 servers with unique names and valid addresses', () => {
   assert.equal(SERVER_LIST.length, 7);
   assert.equal(new Set(SERVER_LIST.map((s) => s.displayName)).size, 7);
   for (const s of SERVER_LIST) {
      assert.ok(s.displayName.length > 0);
      assert.ok(s.ipAddress.includes('.'), s.ipAddress);
      assert.ok(Number.isInteger(s.portNumber) && s.portNumber > 0);
      assert.ok(s.iconTexture.startsWith('textures/'));
   }
   assert.equal(SERVER_LIST[0].displayName, 'The Hive');
   assert.ok(SERVER_LIST.some((s) => s.ipAddress === 'play.lbsg.net'));
});
