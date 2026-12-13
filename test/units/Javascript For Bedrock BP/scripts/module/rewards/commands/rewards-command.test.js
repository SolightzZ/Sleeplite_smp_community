import test from 'node:test';
import assert from 'node:assert/strict';
import { CommandPermissionLevel, CustomCommandStatus, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { __test } from '../../../../../mock/minecraft-server.js';
import { RegisterRewards } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/commands/rewards-command.js';

function capture() {
   const commands = [];
   const init = {
      customCommandRegistry: {
         registerCommand(def, handler) {
            commands.push({ def, handler });
         },
      },
   };
   return { commands, init };
}

test('registers addon:rw for everyone with cheats off', () => {
   const { commands, init } = capture();
   RegisterRewards(init);

   assert.equal(commands.length, 1);
   assert.equal(commands[0].def.name, 'addon:rw');
   assert.equal(commands[0].def.permissionLevel, CommandPermissionLevel.Any);
   assert.equal(commands[0].def.cheatsRequired, false);
});

test('a player origin schedules the reward menu and returns Success', async (_t) => {
   uiMock.__test.reset();
   uiMock.__test.queueResponse({ canceled: true });
   const { commands, init } = capture();
   RegisterRewards(init);
   const player = makePlayer({ id: 'rw1' });

   const result = commands[0].handler({ sourceEntity: player });
   assert.equal(result.status, CustomCommandStatus.Success);

   for (let i = 0; i < 3; i++) { __test.advanceTicks(1); for (let j = 0; j < 30; j++) await Promise.resolve(); }

   assert.equal(uiMock.__test.shown.length, 1);
});

test('a non-player origin fails', () => {
   const { commands, init } = capture();
   RegisterRewards(init);

   assert.equal(commands[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
   assert.equal(commands[0].handler({}).status, CustomCommandStatus.Failure);
});

test('a registry that throws is caught', () => {
   const init = {
      customCommandRegistry: {
         registerCommand() {
            throw new Error('no commands');
         },
      },
   };

   assert.doesNotThrow(() => RegisterRewards(init));
});
