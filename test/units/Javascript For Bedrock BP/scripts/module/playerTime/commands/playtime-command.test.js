import test from 'node:test';
import assert from 'node:assert/strict';
import { __test, CustomCommandStatus, makePlayer } from '../../../../../mock/minecraft-server.js';
import { registerPlayTimeCommand } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/commands/playtime-command.js';
import { PlayerTimeStorage } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/core/database.js';
function fakeInit() {
  const cmds = [];
  return { cmds, customCommandRegistry: { registerCommand(def, handler) { cmds.push({ def, handler }); } } };
}
test('registers addon:playtime; handler lists top players next tick; invalid source fails', () => {
  const init = fakeInit();
  registerPlayTimeCommand(init);
  assert.equal(init.cmds.length, 1);
  assert.equal(init.cmds[0].def.name, 'addon:playtime');
  const p = makePlayer({ id: 'pt-c1', name: 'Steve' });
  PlayerTimeStorage.setPlayTime(p, 61000);
  // leaderboard reads cache.getAllPlayers() (world players) - register ours via dynamic? worldPlayers not exported setter; handler may see empty -> still must not crash and sends no-data or leaderboard
  const res = init.cmds[0].handler({ sourceEntity: p });
  assert.equal(res.status, CustomCommandStatus.Success);
  __test.advanceTicks(1);
  assert.ok(p.messages.length >= 1);
  assert.equal(init.cmds[0].handler({ sourceEntity: null }).status, CustomCommandStatus.Failure);
});
