import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPlayTime } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/utils/play-time.js';
test('formats d/h/m/s with floor', () => {
  assert.equal(formatPlayTime(0), '0d 0h 0m 0s');
  assert.equal(formatPlayTime(1500), '0d 0h 0m 1s');
  assert.equal(formatPlayTime(60000), '0d 0h 1m 0s');
  assert.equal(formatPlayTime(3661000), '0d 1h 1m 1s');
  assert.equal(formatPlayTime(90061000), '1d 1h 1m 1s');
});
