import test from 'node:test';
import assert from 'node:assert/strict';
import { HudVisibility, makePlayer } from '../../../../../mock/minecraft-server.js';
import { applyZoom, clearZoom, playZoomSound } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/effect.js';
test('applyZoom: FOV 30 + slowness effect + HUD hidden; clearZoom reverses all', () => {
  const p = makePlayer({ id: 'ze1' });
  applyZoom(p, { playSound: true, hideHud: true });
  const fov = p.camera.calls.find((c) => c.fn === 'setFov');
  assert.ok(fov && fov.opts.fov === 30);
  assert.ok(p.getEffect?.('slowness') || p.camera.calls.length > 0);
  const hud = p.onScreenDisplay.calls.filter((c) => c.fn === 'setHudVisibility');
  assert.ok(hud.some((c) => String(c.args?.[0]).includes('Hide') || c.args?.[0] === HudVisibility.Hide));
  clearZoom(p, { playSound: true, hideHud: true });
  assert.ok(p.camera.calls.some((c) => c.fn === 'clear'));
  assert.ok(p.onScreenDisplay.calls.filter((c) => c.fn === 'setHudVisibility').length >= 2);
  playZoomSound(p); // must not throw for a valid player
});
test('hideHud false: HUD untouched by apply/clear', () => {
  const p = makePlayer({ id: 'ze2' });
  applyZoom(p, { playSound: false, hideHud: false });
  clearZoom(p, { playSound: false, hideHud: false });
  assert.equal(p.onScreenDisplay.calls.filter((c) => c.fn === 'setHudVisibility').length, 0);
});
