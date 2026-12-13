import test from 'node:test';
import assert from 'node:assert/strict';
import { RegisterRewards } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/commands/rewards-command.js';
import { RewardPlayerLeave, RewardchatSend, RewarditemUse } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/rewards/index.js';

test('index re-exports the reward command and event handlers', () => {
   assert.equal(index.RegisterRewards, RegisterRewards);
   assert.equal(index.RewardPlayerLeave, RewardPlayerLeave);
   assert.equal(index.RewardchatSend, RewardchatSend);
   assert.equal(index.RewarditemUse, RewarditemUse);
});
