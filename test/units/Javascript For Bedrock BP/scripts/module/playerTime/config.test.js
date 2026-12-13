import test from 'node:test';
import assert from 'node:assert/strict';
import { PROPERTY } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/config.js';
test('exact property keys', () => {
  assert.deepEqual(PROPERTY, { PLAY_TIME: 'sl:play_time', LAST_JOIN: 'sl:last_join', FIRST_JOIN: 'sl:first_join', LAST_SEEN: 'sl:last_seen' });
});
