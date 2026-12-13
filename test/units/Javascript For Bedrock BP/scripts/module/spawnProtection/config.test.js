import test from 'node:test';
import assert from 'node:assert/strict';
import { Config } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/config.js';
test('exact defaults', () => {
  assert.equal(Config.Radius, 200);
  assert.equal(Config.PlayerTag, 'player');
  assert.deepEqual(Config.DefaultFlags, { break: false, place: false, container: false, explosion: false });
});
