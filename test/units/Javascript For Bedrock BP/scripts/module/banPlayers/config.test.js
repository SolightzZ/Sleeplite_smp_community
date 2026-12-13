// Behavioral test for module/banPlayers/config.js. Run with: node test/unit.js config.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { Config, banReasons, kickReasons } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/banPlayers/config.js';

test('Config key/duration are exact', () => {
   assert.equal(Config.dbKey, 'BAN_DATA');
   assert.equal(Config.defaultDuration, 3 * 3600);
});
test('reason presets are non-empty distinct lists', () => {
   assert.ok(banReasons.length >= 5);
   assert.equal(new Set(banReasons).size, banReasons.length);
   assert.ok(kickReasons.includes('Other'));
   assert.ok(banReasons.includes('Other'));
});
