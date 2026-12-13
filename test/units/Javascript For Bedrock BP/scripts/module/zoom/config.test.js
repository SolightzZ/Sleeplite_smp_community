import test from 'node:test';
import assert from 'node:assert/strict';
import { EasingType, HudElement } from '../../../../mock/minecraft-server.js';
import { DEFAULT_CONFIG, ZOOM_CONFIG } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/config.js';
test('exact defaults + zoom config, both frozen', () => {
  assert.deepEqual({ ...DEFAULT_CONFIG }, { playSound: true, hideHud: true });
  assert.ok(Object.isFrozen(DEFAULT_CONFIG));
  assert.ok(Object.isFrozen(ZOOM_CONFIG));
  assert.equal(ZOOM_CONFIG.sound.id, 'item.spyglass.use');
  assert.equal(ZOOM_CONFIG.camera.fov, 30);
  assert.equal(ZOOM_CONFIG.effect.id, 'slowness');
  assert.equal(ZOOM_CONFIG.effect.duration, 20 * 60 * 60);
  assert.ok(ZOOM_CONFIG.hud.includes(HudElement.Crosshair));
  assert.equal(ZOOM_CONFIG.camera.easeType, EasingType.OutCubic);
});
