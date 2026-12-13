import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makePlayer } from '../../../../../mock/minecraft-server.js';
import { ZoomCommand } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/zoom/commands/zoom-command.js';
test('registers addon:zoom; player toggles next tick; non-player fails', async () => {
  const cmds = [];
  ZoomCommand({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].def.name, 'addon:zoom');
  const p = makePlayer({ id: 'zcmd1' });
  assert.equal(cmds[0].handler({ sourceEntity: p }).status, CustomCommandStatus.Success);
  __test.advanceTicks(1);
  assert.ok(p.camera.calls.some((c) => c.fn === 'setFov'));
  assert.equal(cmds[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
  assert.equal(cmds[0].handler({}).status, CustomCommandStatus.Failure);
});
