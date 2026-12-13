// Behavioral test for module/customCommands/commands/custom-commands.js. Run with: node test/unit.js custom-commands.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCommands } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/commands/custom-commands.js';
import { makePlayer, __test, CustomCommandStatus } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { captureConsole } from '../../../../support.js';

function setup(t) { captureConsole(t); __test.resetWorldState(); uiMock.__test.reset(); }
async function flush(n = 30) { for (let i = 0; i < n; i++) await Promise.resolve(); }
test('registers addon:server; valid player succeeds and menu opens next tick; console/non-player fails', async (t) => {
   setup(t);
   const cmds = [];
   registerCommands({ customCommandRegistry: { registerCommand(def, cb) { cmds.push({ def, cb }); } } });
   assert.equal(cmds.length, 1);
   assert.equal(cmds[0].def.name, 'addon:server');
   const p = makePlayer({ id: 'reg1' });
   const res = cmds[0].cb({ sourceEntity: p });
   assert.equal(res.status, CustomCommandStatus.Success);
   assert.equal(uiMock.__test.shown.length, 0, 'menu deferred one tick');
   __test.advanceTicks(1); await flush(); __test.advanceTicks(1); await flush();
   assert.equal(uiMock.__test.shown.length, 1, 'server menu opened');
   assert.ok(uiMock.__test.shown[0].buttons.length >= 7);
   const bad = cmds[0].cb({ sourceEntity: null });
   assert.equal(bad.status, CustomCommandStatus.Failure);
   const zombie = cmds[0].cb({ sourceEntity: { isValid: true, typeId: 'minecraft:zombie' } });
   assert.equal(zombie.status, CustomCommandStatus.Failure);
});
