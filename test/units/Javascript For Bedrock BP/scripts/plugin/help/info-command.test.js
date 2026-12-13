import test from 'node:test';
import assert from 'node:assert/strict';
import { CommandPermissionLevel, CustomCommandStatus, makePlayer } from '../../../../mock/minecraft-server.js';
import { registerInfoCommand } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/plugin/help/info-command.js';

function setup() {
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

test('registers the command with the supplied name and description', () => {
   const { commands, init } = setup();
   registerInfoCommand(init, { name: 'addon:help', description: 'Show help', onPlayer() {} });

   assert.equal(commands.length, 1);
   assert.equal(commands[0].def.name, 'addon:help');
   assert.equal(commands[0].def.description, 'Show help');
   assert.equal(commands[0].def.permissionLevel, CommandPermissionLevel.Any);
   assert.equal(commands[0].def.cheatsRequired, false);
});

test('a player origin runs onPlayer and returns Success', () => {
   const { commands, init } = setup();
   const players = [];
   registerInfoCommand(init, { name: 'addon:x', description: 'd', onPlayer: (p) => players.push(p) });

   const player = makePlayer({ id: 'ic1' });
   const result = commands[0].handler({ sourceEntity: player });

   assert.deepEqual(players, [player]);
   assert.equal(result.status, CustomCommandStatus.Success);
});

test('a non-player origin fails without running onPlayer', () => {
   const { commands, init } = setup();
   let called = 0;
   registerInfoCommand(init, { name: 'addon:y', description: 'd', onPlayer: () => called++ });

   assert.equal(commands[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
   assert.equal(commands[0].handler({}).status, CustomCommandStatus.Failure);
   assert.equal(called, 0);
});
