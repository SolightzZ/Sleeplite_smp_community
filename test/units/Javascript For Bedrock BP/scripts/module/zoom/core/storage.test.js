import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { getPlayerConfig } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/storage.js';
test('always returns defaults as a fresh copy; stored values ignored (no writer)', () => {
  const p = makePlayer({ id: 'zs-1-' + Math.random(), dynamicProperties: { zoom: JSON.stringify({ playSound: false, hideHud: false }) } });
  const cfg = getPlayerConfig(p);
  assert.deepEqual({ ...cfg }, { playSound: true, hideHud: true });
  assert.notEqual(getPlayerConfig(p), cfg); // fresh object each call
});
