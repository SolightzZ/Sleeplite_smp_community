import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makePlayer } from '../../../../../mock/minecraft-server.js';
import * as uiMock from '../../../../../mock/minecraft-server-ui.js';
import { RegisterSpawnProtection } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/spawnProtection/commands/spawn-protection-command.js';
async function flush(n=30){ for(let i=0;i<n;i++) await Promise.resolve(); }
test('registers addon:spawnprotec; player gets menu next tick; non-player fails', async () => {
  const cmds = [];
  RegisterSpawnProtection({ customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } });
  assert.equal(cmds[0].def.name, 'addon:spawnprotec');
  const p = makePlayer({ id: 'spc1', tags: ['admin'] });
  uiMock.__test.reset();
  uiMock.__test.queueResponse({ canceled: true });
  assert.equal(cmds[0].handler({ sourceEntity: p }).status, CustomCommandStatus.Success);
  // tick 1: dynamic-import menu; tick 2: openMenuSpawnProtec; tick 3: form shows
  for (let i = 0; i < 3; i++) { __test.advanceTicks(1); await flush(); }
  assert.ok(uiMock.__test.shown.length >= 1);
  assert.equal(cmds[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
  assert.equal(cmds[0].handler({}).status, CustomCommandStatus.Failure);
});
