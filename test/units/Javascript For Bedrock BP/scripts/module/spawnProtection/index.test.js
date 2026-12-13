import test from 'node:test';
import assert from 'node:assert/strict';
import { RegisterSpawnProtection } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/commands/spawn-protection-command.js';
import { loadSpawnProtec } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/database.js';
import { EventSpawnProtec } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/index.js';

test('index re-exports the spawn protection API', () => {
   assert.equal(index.RegisterSpawnProtection, RegisterSpawnProtection);
   assert.equal(index.loadSpawnProtec, loadSpawnProtec);
   assert.equal(index.EventSpawnProtec, EventSpawnProtec);
});
