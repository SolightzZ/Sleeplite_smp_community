import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { toggleZoom } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/zoom.js';
import { zoomEntityDie, zoomPlayerLeave } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/events.js';
test('toggle on sets zoom (FOV call); toggle off clears camera; leave/death clean up', () => {
  const p = makePlayer({ id: 'zc-' + Math.random() });
  toggleZoom(p);
  assert.ok(p.camera.calls.some((c) => c.fn === 'setFov'));
  const afterOn = p.camera.calls.length;
  toggleZoom(p);
  assert.ok(p.camera.calls.length > afterOn);
  assert.ok(p.camera.calls.some((c) => c.fn === 'clear'));
  toggleZoom(p);
  zoomPlayerLeave(p.id);
  toggleZoom(p);
  assert.ok(p.camera.calls.some((c) => c.fn === 'setFov'));
  zoomEntityDie({ deadEntity: { typeId: 'minecraft:zombie', id: 'zz' } });
  const p2 = makePlayer({ id: 'zc2-' + Math.random() });
  toggleZoom(p2);
  const before = p2.camera.calls.length;
  zoomEntityDie({ deadEntity: p2 });
  assert.ok(p2.camera.calls.length > before);
  assert.throws(() => toggleZoom(null)); // source reads player.id before pcheck
});
