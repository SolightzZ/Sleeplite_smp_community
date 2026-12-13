import test from 'node:test';
import assert from 'node:assert/strict';
import { ZoomCommand } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/commands/zoom-command.js';
import { zoomEntityDie, zoomPlayerLeave } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/core/events.js';
import * as index from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/index.js';

test('index re-exports the zoom command and event handlers', () => {
   assert.equal(index.ZoomCommand, ZoomCommand);
   assert.equal(index.zoomPlayerLeave, zoomPlayerLeave);
   assert.equal(index.zoomEntityDie, zoomEntityDie);
});
