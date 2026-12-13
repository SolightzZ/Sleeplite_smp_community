import test from 'node:test';
import assert from 'node:assert/strict';
import { MagnetConfig } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/config.js';
import { onMagnetPlayerDie, onMagnetPlayerLeave, onMagnetUse } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/events.js';
import { magnetTick } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/core/loop.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/index.js';

test('index re-exports the magnet config, events and tick loop', () => {
   assert.equal(index.MagnetConfig, MagnetConfig);
   assert.equal(index.onMagnetUse, onMagnetUse);
   assert.equal(index.onMagnetPlayerDie, onMagnetPlayerDie);
   assert.equal(index.onMagnetPlayerLeave, onMagnetPlayerLeave);
   assert.equal(index.magnetTick, magnetTick);
});
