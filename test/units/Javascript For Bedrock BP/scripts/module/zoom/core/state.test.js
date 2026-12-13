import test from 'node:test';
import assert from 'node:assert/strict';
import { activeZoomPlayers } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/state.js';

test('activeZoomPlayers is a Set that tracks player ids', () => {
   assert.ok(activeZoomPlayers instanceof Set);
   activeZoomPlayers.add('zoom-state-1');
   assert.equal(activeZoomPlayers.has('zoom-state-1'), true);
   activeZoomPlayers.delete('zoom-state-1');
   assert.equal(activeZoomPlayers.has('zoom-state-1'), false);
});
