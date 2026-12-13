import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG, buildSubtitle } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/welcome/config.js';
test('exact CFG + subtitle format', () => {
  assert.equal(CFG.deathObjective, 'Deaths');
  assert.equal(CFG.queueDelayTicks, 150);
  assert.equal(CFG.dayStorageKey, 'welcome:firstJoin');
  assert.deepEqual(CFG.welcomeSound, { name: 'random.toast', pitch: 1, volume: 1.0 });
  assert.equal(buildSubtitle(3), `${String.fromCharCode(61360)} 3`);
});
