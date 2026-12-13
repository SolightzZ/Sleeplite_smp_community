import test from 'node:test';
import assert from 'node:assert/strict';
import { setting } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/emotes/core/state.js';

test('emote UI setting holds the stop command, icons and sounds', () => {
   assert.equal(setting.stopCmd, 'creaking.sway');
   assert.equal(setting.iconDefault, 'textures/ui/sidebar_icons/character_creator');
   assert.equal(setting.soundOpen, 'note.hat');
   assert.equal(setting.soundClick, 'random.pop');
});
