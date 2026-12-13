import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { zoomEntityDie, zoomPlayerLeave } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/events.js';
import { activeZoomPlayers } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/state.js';

test('zoomPlayerLeave removes the id from the active set', () => {
   activeZoomPlayers.add('ze1');
   zoomPlayerLeave('ze1');
   assert.equal(activeZoomPlayers.has('ze1'), false);
   assert.doesNotThrow(() => zoomPlayerLeave('not-there'));
});

test('a dying player leaves zoom mode and the camera is cleared', () => {
   const player = makePlayer({ id: 'ze2' });
   activeZoomPlayers.add('ze2');

   zoomEntityDie({ deadEntity: player });

   assert.equal(activeZoomPlayers.has('ze2'), false);
   assert.ok(player.camera.calls.some((c) => c.fn === 'clear'));
});

test('a dying non-player entity is ignored', () => {
   activeZoomPlayers.add('ze3');
   zoomEntityDie({ deadEntity: { typeId: 'minecraft:zombie', isValid: true } });
   assert.equal(activeZoomPlayers.has('ze3'), true);
   activeZoomPlayers.delete('ze3');
});
