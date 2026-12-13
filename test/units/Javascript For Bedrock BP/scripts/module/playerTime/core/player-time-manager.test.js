import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlayer } from '../../../../../mock/minecraft-server.js';
import { PlayerTimeStorage } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/core/database.js';
import { playerTimeManager } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/core/player-time-manager.js';
import { PROPERTY } from '../../../../../../../behavior_packs/Javascript For Bedrock BP/scripts/module/playerTime/config.js';
test('onJoin stamps firstJoin once + lastJoin/lastSeen; onLeave accumulates playtime', () => {
  const p = makePlayer({ id: 'pt-m1' });
  playerTimeManager.onJoin(p);
  const fj = PlayerTimeStorage.getFirstJoin(p);
  assert.ok(fj > 0);
  assert.equal(PlayerTimeStorage.getLastJoin(p) > 0, true);
  assert.ok(p.getDynamicProperty(PROPERTY.LAST_SEEN) > 0);
  // backdate last join so leave adds playtime
  PlayerTimeStorage.setLastJoin(p, Date.now() - 10000);
  const before = PlayerTimeStorage.getPlayTime(p);
  playerTimeManager.onLeave(p);
  assert.ok(PlayerTimeStorage.getPlayTime(p) >= before + 9000);
  assert.ok(p.getDynamicProperty(PROPERTY.LAST_SEEN) >= fj);
  // second join does notoverwrite firstJoin
  playerTimeManager.onJoin(p);
  assert.equal(PlayerTimeStorage.getFirstJoin(p), fj);
});
test('initOnline joins all cached players without throwing', () => {
  playerTimeManager.initOnline();
});
