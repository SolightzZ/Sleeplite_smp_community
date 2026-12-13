import test from 'node:test';
import assert from 'node:assert/strict';
import { registerSortCommands } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/commands/sort-command.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/inventorySorter/index.js';

test('index re-exports the sort command registration', () => {
   assert.equal(index.registerSortCommands, registerSortCommands);
});
