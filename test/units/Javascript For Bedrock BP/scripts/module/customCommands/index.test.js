import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCommands } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/commands/custom-commands.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/customCommands/index.js';

test('index re-exports the custom command registration', () => {
   assert.equal(index.registerCommands, registerCommands);
});
