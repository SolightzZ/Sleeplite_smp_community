import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../mock/minecraft-server.js';
import { playerTimeJoin, playerTimeLeave } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/index.js';
import { PlayerTimeStorage } from '../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/core/database.js';
test('join/leave delegates stamp dynamic properties', () => {
  const p = makePlayer({ id: 'pt-i1' });
  playerTimeJoin({ player: p });
  assert.ok(PlayerTimeStorage.getLastJoin(p) > 0);
  PlayerTimeStorage.setLastJoin(p, Date.now() - 5000);
  playerTimeLeave({ player: p });
  assert.ok(PlayerTimeStorage.getPlayTime(p) >= 4000);
});
