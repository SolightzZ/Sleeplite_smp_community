import test from 'node:test';
import assert from 'node:assert/strict';
import { MagnetConfig, MagnetIcons, MagnetText } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/magNet/config.js';
test('exact config/text/icons', () => {
  assert.deepEqual(MagnetConfig, { RANGE: 8, MAX_USERS: 8, MAX_ITEMS: 32, TICK_SPEED: 30, PULLABLE_TYPES: ['minecraft:item', 'minecraft:xp_orb'] });
  assert.equal(MagnetText.ON, 'Magnet : ON');
  assert.equal(MagnetText.FULL, 'Full System');
  assert.equal(MagnetIcons.OFF, 'textures/ui/icon_none');
});
