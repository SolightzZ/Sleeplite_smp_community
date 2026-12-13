import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCommandAFK } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/commands/afk-command.js';
import { playerLeaveAfk } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/events.js';
import { handleIdlePoller } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/poller.js';
import { cinematicScheduler } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/core/scheduler.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/AFKCinematic/index.js';

test('index re-exports the AFK command, poller, leave handler and scheduler', () => {
   assert.equal(index.registerCommandAFK, registerCommandAFK);
   assert.equal(index.playerLeaveAfk, playerLeaveAfk);
   assert.equal(index.handleIdlePoller, handleIdlePoller);
   assert.equal(index.cinematicScheduler, cinematicScheduler);
});
