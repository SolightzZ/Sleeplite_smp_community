import test from 'node:test';
import assert from 'node:assert/strict';
import { btnOff, btnOn, effect, headerDisabled, headerEnabled, refreshTicks, soundOn, soundOpen, tag, title } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/fullBright/config.js';
test('exact fullbright config', () => {
  assert.equal(tag, 'bright');
  assert.equal(effect, 'night_vision');
  assert.equal(refreshTicks, 6000);
  assert.ok(title.includes('FullBright'));
  assert.ok(headerEnabled.length > 0 && headerDisabled.length > 0);
  assert.equal(btnOn, 'Turn On');
  assert.equal(btnOff, 'Turn Off');
  assert.ok(soundOpen && soundOn);
});
